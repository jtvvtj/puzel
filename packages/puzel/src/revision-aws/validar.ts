/**
 * Lo que escribió la IA no se cree: cada archivo suyo se lee con tope y sin seguir enlaces, los IDs tienen que estar en el
 * índice de AWS, los archivos en la app y los renglones en el archivo. Lo que no calza se descarta y se cuenta.
 * Los nombres de los campos son los del esquema del skill (assets/output-schema.json: `findings` y `ledger`/`questions`).
 */
import { closeSync, constants as FS, fstatSync, openSync, readFileSync } from 'node:fs'
import { lineasDe, tapar, textoLinea, type Archivo } from '../arquitectura/leer'
import { BASE, type Pilar } from './indice'
import type { Cuando, EstadoPractica, Gravedad, Practica, Punto } from './tipos'

const TOPE_ARCHIVO = 1_000_000
const TOPE_PUNTOS = 40

/** Un texto de la IA: en una línea, sin caracteres raros, sin claves y con largo máximo. */
export const corto = (x: unknown, n: number, claves: string[] = []): string => {
  let s = typeof x === 'string' ? x.slice(0, n * 4) : ''
  for (const c of claves) s = s.replaceAll(c, '•••')
  return tapar(s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\s]+/gu, ' ')).trim().slice(0, n)
}

export function leerSalida(f: string): Record<string, unknown> | null {
  let fd: number | null = null
  try {
    fd = openSync(f, FS.O_RDONLY | FS.O_NOFOLLOW | FS.O_NONBLOCK)
    const st = fstatSync(fd)
    if (!st.isFile() || st.size > TOPE_ARCHIVO) return null
    const j = JSON.parse(readFileSync(fd, 'utf8')) as unknown
    return j && typeof j === 'object' && !Array.isArray(j) ? (j as Record<string, unknown>) : null
  } catch {
    return null
  } finally {
    if (fd !== null) closeSync(fd)
  }
}

const ESTADOS: Record<string, EstadoPractica> = { Implemented: 'cumple', 'Partially Implemented': 'a_medias', 'Not Implemented': 'falta', 'Not Applicable': 'no_aplica', 'Cannot Determine': 'no_se_sabe' }
const GRAVEDADES: Record<string, Gravedad> = { Critical: 'critica', High: 'alta', Medium: 'media', Low: 'baja' }
const CUADRANTES: Record<string, Cuando> = { 'Do First': 'primero', Plan: 'planificar', Delegate: 'esperar', Defer: 'esperar' }
const de = <T>(m: Record<string, T>, x: unknown): T | undefined => (typeof x === 'string' && Object.hasOwn(m, x) ? m[x] : undefined)
const lista = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.filter((y) => y && typeof y === 'object' && !Array.isArray(y)) : [])

export interface Contexto {
  pilares: Pilar[]
  archivos: Map<string, Archivo>
  /** claves prestadas al programa de la IA: no pueden salir en un texto */
  claves?: string[]
}
export interface Pedida {
  /** lo que tenía que mirar: IDs de preguntas (rápida) o de buenas prácticas */
  ids: Set<string>
  /** en tema y completa: las prácticas cuya página se abrió de verdad. Sin esto (rápida), no se exige */
  leidas?: Set<string>
}
export interface Leido { practicas: Practica[]; puntos: Omit<Punto, 'id'>[]; iguales: { a: string; ids: string[] }[]; descartados: number }

/** Todo lo que hay en el índice, por ID (preguntas y prácticas). */
export function porId(pilares: Pilar[]): Map<string, { id: string; titulo: string; url: string; pilar: string }> {
  return new Map(pilares.flatMap((p) => p.preguntas.flatMap((q) => [q, ...q.practicas].map((x) => [x.id, { id: x.id, titulo: x.titulo, url: BASE + x.href, pilar: p.nombre }] as const))))
}

function lugares(x: unknown, c: Contexto): Punto['lugares'] {
  const buenos: Punto['lugares'] = []
  for (const e of lista(x).slice(0, 20)) {
    const archivo = typeof e.file === 'string' ? e.file.replace(/^\.\//, '') : ''
    // solo archivos que Puzel leyó de la app: «../», rutas absolutas o inventadas no están en la lista
    const a = c.archivos.get(archivo)
    const linea = Number(e.line)
    if (!a || /[\p{C}\u2028\u2029]/u.test(archivo) || !Number.isInteger(linea) || linea < 1 || linea > lineasDe(a).length) continue
    if (buenos.length < 5 && !buenos.some((y) => y.archivo === archivo && y.linea === linea)) buenos.push({ archivo, linea, extracto: corto(textoLinea(a, linea), 160) })
  }
  return buenos
}

export function revisarSalida(j: Record<string, unknown>, c: Contexto, t: Pedida): Leido {
  const indice = porId(c.pilares)
  const leida = (id: string) => !t.leidas || t.leidas.has(id)
  const enlace = (id: string) => {
    const { titulo, url } = indice.get(id)!
    return { id, titulo, url }
  }
  const r: Leido = { practicas: [], puntos: [], iguales: [], descartados: 0 }
  for (const x of lista(j.rows).slice(0, 400)) {
    const id = String(x.id ?? '').toUpperCase()
    const estado = de(ESTADOS, x.status)
    const y = indice.get(id)
    if (!y || !estado || !t.ids.has(id) || !leida(id)) r.descartados++
    else if (!r.practicas.some((p) => p.id === id)) r.practicas.push({ ...y, estado, nota: corto(x.note, 240, c.claves) })
  }
  for (const x of lista(j.findings)) {
    const ids = [...new Set((Array.isArray(x.bp_ids) ? x.bp_ids : []).slice(0, 30).map((i) => String(i).toUpperCase()))].filter((i) => indice.has(i) && leida(i)).slice(0, 8)
    // el mismo problema que ya anotó otra tanda: solo se le suman sus prácticas
    if (typeof x.same_as === 'string' && /^P\d{1,4}$/.test(x.same_as) && ids.length) {
      r.iguales.push({ a: x.same_as, ids })
      continue
    }
    const gravedad = de(GRAVEDADES, x.severity)
    const titulo = corto(x.title, 120, c.claves)
    const que = corto(x.description, 600, c.claves)
    const ordenes = x.review_integrity === true
    const donde = lugares(x.evidence, c)
    if (!gravedad || !titulo || !que || !donde.length || (!ids.length && !ordenes) || r.puntos.length >= TOPE_PUNTOS) {
      r.descartados++
      continue
    }
    const pedido = de(CUADRANTES, x.quadrant) ?? (gravedad === 'baja' ? 'esperar' : gravedad === 'media' || x.effort === 'High' ? 'planificar' : 'primero')
    r.puntos.push({
      gravedad,
      // algo crítico no se deja para después, diga lo que diga la IA
      cuando: gravedad === 'critica' && pedido === 'esperar' ? 'primero' : pedido,
      titulo,
      que,
      porque: corto(x.impact, 400, c.claves),
      arreglo: corto(x.recommendation, 600, c.claves),
      practicas: ids.map(enlace),
      lugares: donde,
      ...(ordenes ? { ordenes: true as const } : {}),
    })
  }
  return r
}

const PESO: Record<Gravedad, number> = { critica: 0, alta: 1, media: 2, baja: 3 }
/** Suma lo de una tanda a lo que ya había, sin repetir el mismo problema en el mismo archivo. */
export function sumar(practicas: Practica[], puntos: Punto[], nuevo: Leido, pilares: Pilar[]): void {
  const indice = porId(pilares)
  const agregar = (p: Punto | undefined, ids: string[]) => {
    for (const id of ids) {
      if (!p || p.practicas.length >= 8 || p.practicas.some((x) => x.id === id)) continue
      const { titulo, url } = indice.get(id)!
      p.practicas.push({ id, titulo, url })
    }
  }
  for (const x of nuevo.practicas) if (!practicas.some((p) => p.id === x.id)) practicas.push(x)
  for (const x of nuevo.puntos) {
    const ya = puntos.find((p) => p.titulo.toLowerCase() === x.titulo.toLowerCase() && p.lugares[0]!.archivo === x.lugares[0]!.archivo)
    if (ya) agregar(ya, x.practicas.map((p) => p.id))
    else puntos.push({ id: `P${puntos.length + 1}`, ...x })
  }
  for (const x of nuevo.iguales) agregar(puntos.find((p) => p.id === x.a), x.ids)
}
export const ordenar = (ps: Punto[]): Punto[] => [...ps].sort((a, b) => PESO[a.gravedad] - PESO[b.gravedad] || Number(a.id.slice(1)) - Number(b.id.slice(1)))
