/**
 * «Notas de cada app»: un bloc de notas por app. Cada nota puede quedar ligada a algo que se ve en Puzel: una pieza del
 * mapa, una pieza del mapa de tu app, un archivo (y sus renglones) o una página de la app.
 *
 * Se guardan fuera de la carpeta de la app, en <raiz>/.puzel/notas/<id>.json: así la IA no las cambia sola, y sirven
 * igual para las carpetas tuyas abiertas en Puzel. Todo lo que llega se revisa (largo, tipos y rutas de archivo).
 */
import { randomBytes } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import { leer as leerArchivo } from './archivos'
import { t as tr } from './idioma'
import type { Taller } from './taller'

export type Ligada =
  | { tipo: 'app' }
  /** una pieza del «Mapa» (las piezas no tienen otro nombre que el que se ve) */
  | { tipo: 'pieza'; nombre: string }
  /** una pieza del «Mapa de tu app» */
  | { tipo: 'infra'; id: string; nombre: string }
  /** un archivo; con renglones, se guarda también el texto que tenían para encontrarlos si el archivo cambia */
  | { tipo: 'archivo'; ruta: string; desde?: number; hasta?: number; texto?: string }
  /** una página de la app, por su dirección («/carrito») */
  | { tipo: 'pagina'; ruta: string }
export type EstadoNota = 'pendiente' | 'hecha'
/** El color del papel de la nota (las notas guardadas antes de que hubiera colores son amarillas). */
export const COLORES_NOTA = ['amarillo', 'rosado', 'celeste', 'verde', 'naranjo'] as const
export type ColorNota = (typeof COLORES_NOTA)[number]
export const COLOR_NOTA_POR_DEFECTO: ColorNota = 'amarillo'
const esColor = (x: unknown): x is ColorNota => typeof x === 'string' && (COLORES_NOTA as readonly string[]).includes(x)
export interface Nota { id: string; texto: string; ligada: Ligada; estado: EstadoNota; color: ColorNota; creada: string; cambiada: string }
/** Dónde quedó lo ligado a un archivo hoy. */
export type Donde = { esta: true; desde: number; hasta: number; movida: boolean } | { esta: false; por: 'sin-archivo' | 'sin-renglones' }

/** Un error que se le puede mostrar a la persona tal cual. */
export class NotaMal extends Error {}

const ID_APP = /^[a-z0-9][a-z0-9-]{0,60}$/
const ID_NOTA = /^n[a-f0-9]{12}$/
export const TOPES = { texto: 2000, nombre: 120, ruta: 400, pagina: 300, renglones: 400, guardado: 4000, notas: 500 }
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/

const archivoDe = (raiz: string, app: string) => {
  if (!ID_APP.test(app)) throw new NotaMal(tr('git-cambios.notas.app_no_existe'))
  return join(raiz, '.puzel', 'notas', `${app}.json`)
}

/** Lo que vale de lo guardado: si alguien tocó el archivo a mano, lo raro se descarta. */
function sana(x: unknown): Nota | null {
  if (!x || typeof x !== 'object') return null
  const n = x as Record<string, unknown>
  if (typeof n.id !== 'string' || !ID_NOTA.test(n.id) || typeof n.texto !== 'string' || (n.estado !== 'pendiente' && n.estado !== 'hecha')) return null
  try {
    return { id: n.id, texto: n.texto.slice(0, TOPES.texto), ligada: ligadaSana(n.ligada, true), estado: n.estado, color: esColor(n.color) ? n.color : COLOR_NOTA_POR_DEFECTO, creada: String(n.creada ?? ''), cambiada: String(n.cambiada ?? n.creada ?? '') }
  } catch {
    return null
  }
}

export function notasDe(raiz: string, app: string): Nota[] {
  const f = archivoDe(raiz, app)
  if (!existsSync(f) || lstatSync(f).isSymbolicLink()) return []
  try {
    const x = JSON.parse(readFileSync(f, 'utf8')) as { notas?: unknown }
    return Array.isArray(x.notas) ? x.notas.map(sana).filter((n): n is Nota => !!n) : []
  } catch {
    return []
  }
}
function guardar(raiz: string, app: string, notas: Nota[]) {
  const f = archivoDe(raiz, app)
  const dir = join(raiz, '.puzel', 'notas')
  mkdirSync(dir, { recursive: true })
  if (lstatSync(dir).isSymbolicLink() || (existsSync(f) && lstatSync(f).isSymbolicLink())) throw new NotaMal(tr('git-cambios.notas.no_guardar'))
  const tmp = `${f}.${process.pid}.tmp`
  writeFileSync(tmp, JSON.stringify({ notas }, null, 1))
  renameSync(tmp, f)
}

const textoSano = (x: unknown, tope: number, que: string): string => {
  if (typeof x !== 'string') throw new NotaMal(tr('git-cambios.notas.falta', { que }))
  const t = x.replace(/\r\n?/g, '\n').trim()
  if (!t) throw new NotaMal(tr('git-cambios.notas.falta', { que }))
  if (t.length > tope) throw new NotaMal(tr('git-cambios.notas.demasiado_largo', { que: `${que[0]!.toUpperCase()}${que.slice(1)}` }))
  return t
}
const corto = (x: unknown, tope: number, que: string) => {
  const t = textoSano(x, tope, que)
  if (CONTROL.test(t) || t.includes('\n')) throw new NotaMal(tr('git-cambios.notas.no_entiende', { que: `${que[0]!.toUpperCase()}${que.slice(1)}` }))
  return t
}
const colorSano = (x: unknown): ColorNota => {
  if (x === undefined || x === null) return COLOR_NOTA_POR_DEFECTO
  if (!esColor(x)) throw new NotaMal(tr('git-cambios.notas.no_entiende_color'))
  return x
}
const entero = (x: unknown) => (typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= 1_000_000 ? x : null)

/** Revisa a qué se liga. `guardada`: viene del archivo propio (no se vuelve a mirar el archivo de la app). */
function ligadaSana(x: unknown, guardada = false): Ligada {
  if (x == null) return { tipo: 'app' }
  if (typeof x !== 'object' || Array.isArray(x)) throw new NotaMal(tr('git-cambios.notas.no_entiende_ligada'))
  const l = x as Record<string, unknown>
  switch (l.tipo) {
    case 'app':
      return { tipo: 'app' }
    case 'pieza':
      return { tipo: 'pieza', nombre: corto(l.nombre, TOPES.nombre, tr('git-cambios.notas.que_nombre_pieza')) }
    case 'infra': {
      const id = corto(l.id, 80, tr('git-cambios.notas.que_pieza'))
      if (!/^[\w:.-]+$/.test(id)) throw new NotaMal(tr('git-cambios.notas.no_entiende_pieza'))
      return { tipo: 'infra', id, nombre: corto(l.nombre, TOPES.nombre, tr('git-cambios.notas.que_nombre_pieza')) }
    }
    case 'pagina': {
      const ruta = corto(l.ruta, TOPES.pagina, tr('git-cambios.notas.que_direccion_pagina'))
      if (!ruta.startsWith('/') || ruta.startsWith('//') || /\s|\\/.test(ruta)) throw new NotaMal(tr('git-cambios.notas.direccion_pagina'))
      return { tipo: 'pagina', ruta }
    }
    case 'archivo': {
      const ruta = corto(l.ruta, TOPES.ruta, tr('git-cambios.notas.que_archivo'))
      if (ruta.includes('\0') || ruta.startsWith('/') || ruta.split('/').includes('..')) throw new NotaMal(tr('git-cambios.notas.archivo_no_anotable'))
      const [desde, hasta] = [entero(l.desde), entero(l.hasta)]
      if (desde === null) return { tipo: 'archivo', ruta }
      const h = hasta !== null && hasta >= desde ? hasta : desde
      if (h - desde + 1 > TOPES.renglones) throw new NotaMal(tr('git-cambios.notas.menos_renglones', { n: TOPES.renglones }))
      const texto = guardada && typeof l.texto === 'string' ? l.texto.slice(0, TOPES.guardado) : undefined
      return { tipo: 'archivo', ruta, desde, hasta: h, ...(texto !== undefined ? { texto } : {}) }
    }
    default:
      throw new NotaMal(tr('git-cambios.notas.no_entiende_ligada'))
  }
}

const renglones = (t: string) => t.replace(/\r\n?/g, '\n').split('\n')
/** Los renglones desde..hasta del archivo, tal como están ahora. */
function sacar(t: string, desde: number, hasta: number): string | null {
  const ls = renglones(t)
  if (desde > ls.length) return null
  return ls.slice(desde - 1, Math.min(hasta, ls.length)).join('\n')
}

/** Lo ligado a un archivo se mira en la carpeta de la app: la ruta pasa por las mismas reglas que «Archivos». */
function textoDelArchivo(carpeta: string, ruta: string): string {
  let a: ReturnType<typeof leerArchivo>
  try {
    a = leerArchivo(carpeta, ruta)
  } catch (e) {
    throw new NotaMal(e instanceof Error && /ENOENT/.test(e.message) ? tr('git-cambios.notas.archivo_no_app') : tr('git-cambios.notas.archivo_no_anotable'))
  }
  if (a.binario) throw new NotaMal(tr('git-cambios.notas.archivo_no_texto'))
  return a.texto
}

export function crearNota(raiz: string, app: string, carpeta: string, x: Record<string, unknown>): Nota {
  const texto = textoSano(x.texto, TOPES.texto, tr('git-cambios.notas.que_texto_nota'))
  const color = colorSano(x.color)
  let ligada = ligadaSana(x.ligada)
  if (ligada.tipo === 'archivo') {
    // el archivo existe y es de la app; el texto de los renglones se toma del archivo, no de lo que llega
    if (ligada.desde) {
      const t = textoDelArchivo(carpeta, ligada.ruta)
      const s = sacar(t, ligada.desde, ligada.hasta!)
      if (s === null) throw new NotaMal(tr('git-cambios.notas.renglones_no_archivo'))
      ligada = { ...ligada, texto: s.slice(0, TOPES.guardado) }
    } else {
      try {
        leerArchivo(carpeta, ligada.ruta)
      } catch {
        throw new NotaMal(tr('git-cambios.notas.archivo_no_anotable'))
      }
    }
  }
  const notas = notasDe(raiz, app)
  if (notas.length >= TOPES.notas) throw new NotaMal(tr('git-cambios.notas.tope_notas', { n: TOPES.notas }))
  const ahora = new Date().toISOString()
  const n: Nota = { id: `n${randomBytes(6).toString('hex')}`, texto, ligada, estado: 'pendiente', color, creada: ahora, cambiada: ahora }
  guardar(raiz, app, [n, ...notas])
  return n
}

export function cambiarNota(raiz: string, app: string, id: string, x: Record<string, unknown>): Nota {
  if (!ID_NOTA.test(id)) throw new NotaMal(tr('git-cambios.notas.nota_no_existe'))
  const notas = notasDe(raiz, app)
  const i = notas.findIndex((n) => n.id === id)
  if (i < 0) throw new NotaMal(tr('git-cambios.notas.nota_no_existe'))
  const n = { ...notas[i]! }
  if (x.texto !== undefined) n.texto = textoSano(x.texto, TOPES.texto, 'el texto de la nota')
  if (x.estado !== undefined) {
    if (x.estado !== 'pendiente' && x.estado !== 'hecha') throw new NotaMal(tr('git-cambios.notas.no_entiende_estado'))
    n.estado = x.estado
  }
  if (x.color !== undefined) n.color = colorSano(x.color)
  n.cambiada = new Date().toISOString()
  notas[i] = n
  guardar(raiz, app, notas)
  return n
}

export function borrarNota(raiz: string, app: string, id: string): { borrada: true } {
  if (!ID_NOTA.test(id)) throw new NotaMal(tr('git-cambios.notas.nota_no_existe'))
  const notas = notasDe(raiz, app)
  if (!notas.some((n) => n.id === id)) throw new NotaMal(tr('git-cambios.notas.nota_no_existe'))
  guardar(raiz, app, notas.filter((n) => n.id !== id))
  return { borrada: true }
}

/**
 * Dónde están hoy los renglones de una nota. Si el archivo cambió, se buscan por el texto que tenían (el lugar más
 * cercano al de antes, si se repite). Si ya no están, se dice.
 */
export function ubicar(textoArchivo: string | null, l: Extract<Ligada, { tipo: 'archivo' }>): Donde | null {
  if (textoArchivo === null) return { esta: false, por: 'sin-archivo' }
  if (!l.desde || l.texto === undefined) return null
  const largo = l.hasta! - l.desde + 1
  if (sacar(textoArchivo, l.desde, l.hasta!) === l.texto) return { esta: true, desde: l.desde, hasta: l.hasta!, movida: false }
  const ls = renglones(textoArchivo)
  const buscados = renglones(l.texto)
  const quitar = (s: string) => s.trim()
  // primero igualito; si no, sin contar los espacios del principio y del final (alguien cambió la sangría)
  for (const comparar of [(a: string, b: string) => a === b, (a: string, b: string) => quitar(a) === quitar(b)]) {
    if (buscados.every((b) => !quitar(b))) break // solo renglones vacíos: no hay cómo encontrarlos
    let mejor = -1
    for (let i = 0; i + buscados.length <= ls.length; i++) {
      if (buscados.every((b, j) => comparar(ls[i + j]!, b)) && (mejor < 0 || Math.abs(i + 1 - l.desde) < Math.abs(mejor + 1 - l.desde))) mejor = i
    }
    if (mejor >= 0) return { esta: true, desde: mejor + 1, hasta: mejor + largo, movida: mejor + 1 !== l.desde }
  }
  return { esta: false, por: 'sin-renglones' }
}

/** Todas las notas, y para las de archivos, dónde están hoy. */
export function notasConDonde(raiz: string, app: string, carpeta: string): (Nota & { donde?: Donde })[] {
  const leidos = new Map<string, string | null>()
  const texto = (ruta: string) => {
    if (!leidos.has(ruta)) {
      let t: string | null = null
      try {
        const a = leerArchivo(carpeta, ruta)
        t = a.binario ? null : a.texto
      } catch {}
      leidos.set(ruta, t)
    }
    return leidos.get(ruta)!
  }
  return notasDe(raiz, app).map((n) => {
    if (n.ligada.tipo !== 'archivo') return n
    const d = ubicar(texto(n.ligada.ruta), n.ligada)
    return d ? { ...n, donde: d } : n
  })
}

// ---------------------------------------------------------------- lo que pide el Studio
async function leerCuerpo(req: IncomingMessage, tope = 20_000): Promise<Record<string, unknown>> {
  const p: Buffer[] = []
  let n = 0
  for await (const c of req) {
    n += (c as Buffer).length
    if (n > tope) throw new NotaMal(tr('git-cambios.notas.demasiado_texto'))
    p.push(c as Buffer)
  }
  let j: unknown
  try {
    j = p.length ? JSON.parse(Buffer.concat(p).toString('utf8')) : {}
  } catch {
    throw new NotaMal(tr('git-cambios.notas.no_entiende_pedido'))
  }
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new NotaMal(tr('git-cambios.notas.no_entiende_pedido'))
  return j as Record<string, unknown>
}

/** GET /apps/:id/notas · POST /apps/:id/notas · POST /apps/:id/notas/:nota/cambiar · POST /apps/:id/notas/:nota/borrar */
export async function rutasNotas(t: Pick<Taller, 'raiz' | 'carpeta'>, req: IncomingMessage, res: ServerResponse, ruta: string): Promise<void> {
  const json = (s: number, x: unknown) => void res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(x))
  const m = /^\/apps\/([a-z0-9-]+)\/notas(?:\/(n[a-f0-9]{12})\/(cambiar|borrar))?$/.exec(ruta)
  if (!m) return json(404, { error: tr('git-cambios.notas.no_existe') })
  const [, app, nota, accion] = m as unknown as [string, string, string | undefined, string | undefined]
  try {
    // que la app exista (y si es una carpeta tuya, que siga donde estaba)
    let carpeta: string
    try {
      carpeta = t.carpeta(app)
    } catch (e) {
      throw new NotaMal(e instanceof Error && e.message.length < 300 ? e.message : tr('git-cambios.notas.app_no_existe'))
    }
    if (req.method === 'GET' && !nota) return json(200, { notas: notasConDonde(t.raiz, app, carpeta) })
    if (req.method !== 'POST') return json(404, { error: tr('git-cambios.notas.no_existe') })
    if (!nota) return json(201, crearNota(t.raiz, app, carpeta, await leerCuerpo(req)))
    if (accion === 'cambiar') return json(200, cambiarNota(t.raiz, app, nota, await leerCuerpo(req)))
    return json(200, borrarNota(t.raiz, app, nota))
  } catch (e) {
    const aviso = e instanceof NotaMal
    if (!res.headersSent) json(aviso ? 400 : 500, { error: aviso ? (e as Error).message : tr('git-cambios.notas.algo_fallo') })
  }
}
