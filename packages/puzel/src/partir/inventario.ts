/**
 * Inventario de la app original: páginas, archivos que se ven y pedidos al servidor. Nada se pierde en silencio: después
 * de cada trabajo de la IA, Puzel compara contra esto. Algo sale de aquí solo si la persona lo pidió.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Node } from 'typescript'
import { safeTarget } from '../add'
import { parse, ts } from '../ast'
import { sha } from '../estado'
import { t as tr } from '../idioma'
import { HUECO, type Copia } from './copiar'
import type { Lectura } from './leer'

export const INVENTARIO = 'inventario.json'
interface Esqueleto { sha: string; partes: Record<string, number>; salen: string[] }
export interface Inventario {
  version: 1
  original: { repo: string; licencia: string; autor: string; commit: string }
  paginas: string[]
  archivos: Record<string, Esqueleto>
  huecos: string[]
  llamadas: { ruta: string; metodos: string[] }[]
  fotos: { propias: number; ajenas: string[]; relleno: number }
  notas: string[]
  /** lo que la persona pidió quitar, con sus palabras */
  quitado: { que: string; pidio: string; cuando: string }[]
}

/** De qué está hecho un archivo, sin mirar sus textos: etiquetas, reacciones (onClick…) y lo que exporta. */
export function esqueleto(archivo: string, codigo: string): Esqueleto {
  const partes: Record<string, number> = {}
  const salen: string[] = []
  if (/\.(tsx?|jsx?|mjs)$/.test(archivo)) {
    const T = ts()
    const f = parse(archivo, codigo)
    const suma = (k: string) => (partes[k] = (partes[k] ?? 0) + 1)
    const ver = (n: Node) => {
      if (T.isJsxOpeningElement(n) || T.isJsxSelfClosingElement(n)) suma(`<${n.tagName.getText(f)}>`)
      else if (T.isJsxAttribute(n) && /^on[A-Z]/.test(n.name.getText(f))) suma(n.name.getText(f))
      T.forEachChild(n, ver)
    }
    ver(f)
    for (const s of f.statements) {
      const m = (s as { modifiers?: readonly Node[] }).modifiers
      if (T.isExportAssignment(s)) salen.push('default')
      else if (T.isExportDeclaration(s) && s.exportClause && T.isNamedExports(s.exportClause)) salen.push(...s.exportClause.elements.map((e) => e.name.text))
      else if (m?.some((x) => x.kind === T.SyntaxKind.ExportKeyword)) {
        if (m.some((x) => x.kind === T.SyntaxKind.DefaultKeyword)) salen.push('default')
        else if (T.isVariableStatement(s)) salen.push(...s.declarationList.declarations.map((d) => d.name.getText(f)))
        else if ((T.isFunctionDeclaration(s) || T.isClassDeclaration(s)) && s.name) salen.push(s.name.text)
      }
    }
  }
  return { sha: sha(codigo), partes, salen: salen.sort() }
}

export function crearInventario(dir: string, l: Lectura, c: Copia, original: Inventario['original'], relleno = 0): Inventario {
  return {
    version: 1,
    original,
    paginas: l.paginas.map((p) => p.ruta),
    archivos: Object.fromEntries(c.conservados.filter((f) => existsSync(join(dir, f))).map((f) => [f, esqueleto(f, readFileSync(join(dir, f), 'utf8'))])),
    huecos: c.huecos,
    llamadas: l.llamadas.map(({ ruta, metodos }) => ({ ruta, metodos })),
    fotos: { propias: c.fotosPropias, ajenas: c.fotosAjenas, relleno },
    notas: c.notas,
    quitado: [],
  }
}
/** `carpeta`: dónde vive. El taller lo guarda fuera de la app: quien escribe en ella no puede cambiar contra qué se compara. */
export function leerInventario(carpeta: string): Inventario | null {
  try {
    return JSON.parse(readFileSync(join(carpeta, INVENTARIO), 'utf8')) as Inventario
  } catch {
    return null
  }
}
export function guardarInventario(carpeta: string, i: Inventario) {
  mkdirSync(carpeta, { recursive: true })
  const p = safeTarget(carpeta, INVENTARIO)
  writeFileSync(p, JSON.stringify(i, null, 1))
}

/** De qué clase es la falta, para reconocerla sin mirar el texto (que va en el idioma de la persona). */
export type ClaseFalta = 'conectar' | 'idioma' | 'no_se_ve' | 'por_conectar'
export interface Falta { donde: string; que: string; clase?: ClaseFalta }
/** Lo que había y ya no está, leyendo el código (sin abrir la app). */
export function loPerdido(dir: string, i: Inventario): Falta[] {
  const out: Falta[] = []
  const texto = (f: string) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : null)
  for (const [f, antes] of Object.entries(i.archivos)) {
    const t = texto(f)
    if (t === null) {
      out.push({ donde: f, que: tr('motor-barrido.perdido.borrado') })
      continue
    }
    if (sha(t) === antes.sha) continue
    const ahora = esqueleto(f, t)
    const total = Object.entries(antes.partes).filter(([k]) => k.startsWith('<')).reduce((a, [, n]) => a + n, 0)
    const menos = Object.entries(antes.partes).map(([k, n]) => [k, n - (ahora.partes[k] ?? 0)] as const).filter(([, n]) => n > 0)
    const etiquetas = menos.filter(([k]) => k.startsWith('<'))
    const acciones = menos.filter(([k]) => !k.startsWith('<'))
    const cuantas = etiquetas.reduce((a, [, n]) => a + n, 0)
    if (acciones.length || cuantas > Math.max(2, total * 0.1)) out.push({ donde: f, que: tr(`motor-barrido.perdido.quitaron${cuantas ? '_elementos' : ''}${acciones.length ? '_acciones' : ''}`, { n: cuantas, total, elementos: etiquetas.slice(0, 5).map(([k, n]) => (n > 1 ? `${n} ${k}` : k)).join(', '), acciones: acciones.map(([k]) => k).join(', ') }) })
    const ya = antes.salen.filter((s) => !ahora.salen.includes(s))
    if (ya.length) out.push({ donde: f, que: tr('motor-barrido.perdido.no_entrega', { lista: ya.join(', ') }) })
  }
  for (const f of i.huecos) {
    const t = texto(f)
    if (t === null) out.push({ donde: f, que: tr('motor-barrido.perdido.borrado_necesario') })
    else if (t.includes(HUECO) || /\bfalta\("/.test(t)) out.push({ donde: f, que: tr('motor-barrido.perdido.por_conectar'), clase: 'por_conectar' })
  }
  const raiz = texto('src/page.tsx') ?? ''
  for (const p of i.paginas) if (!raiz.includes(`path=${JSON.stringify(p)}`) && !raiz.includes(`path="${p}"`)) out.push({ donde: p, que: tr('motor-barrido.perdido.sin_direccion') })
  return out
}
/** Un cambio pedido por la persona se aceptó: lo de ahora pasa a ser lo que hay que cuidar. */
export function aceptarCambio(dir: string, carpeta: string, pidio: string, cuando = new Date().toISOString()): Falta[] {
  const i = leerInventario(carpeta)
  if (!i) return []
  const fuera = loPerdido(dir, i)
  if (fuera.length) i.quitado.push(...fuera.map((f) => ({ que: `${f.donde}: ${f.que}`, pidio, cuando })))
  for (const f of Object.keys(i.archivos)) {
    if (existsSync(join(dir, f))) i.archivos[f] = esqueleto(f, readFileSync(join(dir, f), 'utf8'))
    else delete i.archivos[f]
  }
  i.huecos = i.huecos.filter((f) => existsSync(join(dir, f)))
  const raiz = existsSync(join(dir, 'src/page.tsx')) ? readFileSync(join(dir, 'src/page.tsx'), 'utf8') : ''
  i.paginas = i.paginas.filter((p) => raiz.includes(JSON.stringify(p)))
  guardarInventario(carpeta, i)
  return fuera
}
