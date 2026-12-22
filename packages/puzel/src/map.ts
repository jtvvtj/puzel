/**
 * `puzel mapa`: el puzzle de la app. Junta el pedido (ranuras), las piezas encajadas, lo que cambió después y lo que
 * se escribió a mano, y sugiere piezas para los huecos. Es puro (no imprime): la vista de terminal está en
 * map-view.ts y lo mismo servirá para la extensión del editor y el MCP.
 */
import { existsSync, readFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { idNuevo } from '@puzel/exporter/registry-node'
import { originalOf, readEstado, sha, type Ranura } from './estado'
import { BLUEPRINTS, fold } from './lexicon'
import { scan, walk } from './scan'
import type { Finder } from './search'
import type { Fingerprint } from './types'

export type SlotState = 'encajada' | 'cambiada' | 'a-mano' | 'falta'

export interface Cambios {
  /** archivos de la pieza distintos a como se encajaron */
  archivos: string[]
  /** líneas agregadas/quitadas respecto de como Puzel la encajó (de la copia en .puzel/originales/) */
  mas?: number
  menos?: number
}

export interface MapSlot {
  id: string
  label: string
  plano: string | null
  planoLabel: string
  state: SlotState
  pieza: string | null
  /** componente propio que ocupa la ranura (a mano) */
  archivo?: string
  cambios?: Cambios
  /** piezas de la biblioteca para llenarla (huecos) o reemplazar lo escrito a mano */
  sugerencias: string[]
}

export interface PuzzleMap {
  dir: string
  nombre: string
  pedidos: string[]
  total: number
  llenas: number
  slots: MapSlot[]
  /** piezas instaladas que no llenan ninguna ranura del pedido */
  extras: { pieza: string; state: 'encajada' | 'cambiada'; cambios?: Cambios }[]
  /** archivos que Puzel encajó y ya no están */
  borrados: string[]
  compila: { ok: boolean; errores: number } | null
  sinEstado: boolean
  avisos: string[]
}

export interface MapOptions {
  /** compilar y mostrar el resultado: `runTypecheck` de fit.ts (se pasa desde afuera para no cargarlo siempre) */
  typecheck?: (dir: string) => { length: number } | null
}

const key = (s: string) => fold(s).replace(/[^a-z]/g, '')
const PLANO_LABEL = new Map(BLUEPRINTS.map((b) => [b.id, b.label]))

function readPieces(dir: string): string[] {
  try {
    return ((JSON.parse(readFileSync(join(dir, 'puzel.json'), 'utf8')) as { pieces?: string[] }).pieces ?? []).map(idNuevo)
  } catch {
    return []
  }
}

/** Líneas agregadas/quitadas (por subsecuencia común más larga). undefined si los archivos son muy grandes. */
export function lineDiff(before: string, after: string): { mas: number; menos: number } | undefined {
  const a = before.split('\n')
  const b = after.split('\n')
  // recorta lo igual al principio y al final: lo habitual es un cambio chico en un archivo chico
  let s = 0
  while (s < a.length && s < b.length && a[s] === b[s]) s++
  let e = 0
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++
  const x = a.slice(s, a.length - e)
  const y = b.slice(s, b.length - e)
  if (x.length * y.length > 4_000_000) return undefined
  let prev = new Array<number>(y.length + 1).fill(0)
  for (let i = 1; i <= x.length; i++) {
    const cur = new Array<number>(y.length + 1).fill(0)
    for (let j = 1; j <= y.length; j++) cur[j] = x[i - 1] === y[j - 1] ? prev[j - 1]! + 1 : Math.max(prev[j]!, cur[j - 1]!)
    prev = cur
  }
  const lcs = prev[y.length]!
  return { mas: y.length - lcs, menos: x.length - lcs }
}

/** ¿La pieza llena la ranura? Misma búsqueda que usa `plan` para elegirla (por grupo de casi-iguales). */
export function fitsSlot(finder: Finder, slot: Pick<Ranura, 'query' | 'categories'>, pieceId: string, project: Fingerprint | null): boolean {
  const p = finder.byId.get(pieceId)
  if (!p) return false
  if (slot.categories?.length && !p.categories.some((c) => slot.categories!.includes(c))) return false
  const hits = finder.find(slot.query, { categories: slot.categories, project, limit: 30, licenses: ['permissive', 'attribution', 'restricted'] })
  return hits.some((h) => h.piece.group === p.group)
}

export function suggest(finder: Finder, slot: Pick<Ranura, 'query' | 'categories'>, project: Fingerprint | null, n = 2): string[] {
  let hits = finder.find(slot.query, { categories: slot.categories, project, limit: n })
  if (!hits.length) hits = finder.find(slot.query, { project, limit: n })
  return hits.map((h) => h.piece.id)
}

/** Cómo se reconoce en el código cada hueco del plano cuando no lo llenó una pieza. Solo señales claras. */
const SE_NOTA: Record<string, RegExp> = {
  navbar: /<(header|nav)[\s>]/,
  footer: /<footer[\s>]/,
  login: /\/api\/(cuentas\/)?(entrar|login|sesion)\b|rutasDeCuentas/,
  signup: /\/api\/(cuentas\/)?(registro|registrar|signup|crear)\b|rutasDeCuentas/,
  'product-grid': /\/api\/productos\b[\s\S]*\.map\(/,
  'product-detail': /\/api\/productos\/\$\{|path=["'][^"']*productos?\/:/,
  cart: /\/api\/carrito\b/,
  checkout: /\/api\/pedidos\b/,
  table: /<table[\s>]/,
}

export function buildMap(dir: string, finder: Finder, libraries: Set<string>, o: MapOptions = {}): PuzzleMap {
  const fp = scan(dir, libraries)
  const estado = readEstado(dir)
  const avisos: string[] = []

  // estado de cada archivo encajado
  const changedBy = new Map<string, string[]>()
  const trackedBy = new Map<string, number>()
  const missingBy = new Map<string, number>()
  const borrados: string[] = []
  for (const [rel, f] of Object.entries(estado?.archivos ?? {})) {
    trackedBy.set(f.pieza, (trackedBy.get(f.pieza) ?? 0) + 1)
    const abs = join(dir, rel)
    if (!existsSync(abs)) {
      borrados.push(rel)
      missingBy.set(f.pieza, (missingBy.get(f.pieza) ?? 0) + 1)
      continue
    }
    if (sha(readFileSync(abs)) !== f.sha) changedBy.set(f.pieza, [...(changedBy.get(f.pieza) ?? []), rel])
  }
  // instalada: está en puzel.json y no se borraron todos sus archivos
  const installed = readPieces(dir).filter((id) => !(trackedBy.get(id) && missingBy.get(id) === trackedBy.get(id)))
  const cambios = (id: string): Cambios | undefined => {
    const files = changedBy.get(id)
    if (!files?.length) return undefined
    // sin git: la comparación es contra la copia que Puzel guardó al encajar (nada del proyecto se ejecuta)
    let mas = 0
    let menos = 0
    for (const f of files) {
      const orig = originalOf(dir, estado!.archivos[f]!.sha)
      const d = orig == null ? undefined : lineDiff(orig, readFileSync(join(dir, f), 'utf8'))
      if (!d) return { archivos: files }
      mas += d.mas
      menos += d.menos
    }
    return { archivos: files, mas, menos }
  }
  const pieceState = (id: string) => (changedBy.get(id)?.length ? ('cambiada' as const) : ('encajada' as const))

  // componentes propios (no encajados por Puzel ni dentro de components/<librería>/)
  const tracked = new Set(Object.keys(estado?.archivos ?? {}))
  const own = walk(join(dir, fp.srcDir), 4000)
    .map((p) => relative(dir, p))
    .filter((f) => /\.(tsx|jsx)$/.test(f) && !/\.(test|spec|stories)\./.test(f) && !tracked.has(f))
    .filter((f) => {
      const m = /components\/([^/]+)\/[^/]+\//.exec(f)
      return !(m && libraries.has(m[1]!))
    })

  /** Lo que ya trae la base de Puzel o está escrito con otro nombre: el archivo donde está, si está. */
  const paginas = walk(join(dir, 'src'), 4000)
    .filter((p) => /\.(tsx|jsx)$/.test(p) && !/\.(test|spec|stories)\./.test(p) && (!/\/src\/(base|puente)\//.test(p) || p.endsWith('/base/cuentas.tsx')))
    .map((p) => [relative(dir, p), readFileSync(p, 'utf8')] as const)
  const escrito = (id: string) => {
    const re = SE_NOTA[id]
    return re ? paginas.find(([, t]) => re.test(t))?.[0] : undefined
  }

  const used = new Set<string>()
  const slots: MapSlot[] = []
  for (const r of estado?.ranuras ?? []) {
    const base = { id: r.id, label: r.label, plano: r.plano, planoLabel: (r.plano && PLANO_LABEL.get(r.plano)) ?? 'Otras', sugerencias: [] as string[] }
    let pieza = r.pieza && installed.includes(r.pieza) && !used.has(r.pieza) ? r.pieza : null
    pieza ??= installed.find((id) => !used.has(id) && fitsSlot(finder, r, id, fp)) ?? null
    if (pieza) {
      used.add(pieza)
      slots.push({ ...base, state: pieceState(pieza), pieza, cambios: cambios(pieza) })
      continue
    }
    const k = key(r.id)
    const words = [k, key(r.label.split(/\s+/)[0] ?? '')].filter((w) => w.length >= 4)
    const hand = own.find((f) => {
      const n = key(basename(f).replace(/\.(tsx|jsx)$/, ''))
      return n === k || words.some((w) => n.includes(w))
    }) ?? escrito(r.id)
    slots.push({ ...base, state: hand ? 'a-mano' : 'falta', pieza: null, ...(hand ? { archivo: hand } : {}), sugerencias: suggest(finder, r, fp) })
  }

  const extras = installed.filter((id) => !used.has(id)).map((id) => ({ pieza: id, state: pieceState(id), ...(cambios(id) ? { cambios: cambios(id) } : {}) }))

  let compila: PuzzleMap['compila'] = null
  if (o.typecheck) {
    const errs = o.typecheck(dir)
    if (errs) compila = { ok: errs.length === 0, errores: errs.length }
    else avisos.push('No compilé: faltan las dependencias (npm install).')
  }
  if (!estado?.ranuras.length) avisos.push('Sin pedido guardado: no sé qué falta. Corre puzel mapa "<lo que quieres armar>" para ver los huecos.')
  if (borrados.length) avisos.push(`${borrados.length} archivo(s) de piezas ya no están.`)

  let nombre = basename(dir)
  try {
    nombre = (JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { name?: string }).name || nombre
  } catch {
    /* sin package.json */
  }
  return {
    dir,
    nombre,
    pedidos: estado?.pedidos ?? [],
    total: slots.length,
    llenas: slots.filter((s) => s.state !== 'falta').length,
    slots,
    extras,
    borrados,
    compila,
    sinEstado: !estado?.ranuras.length,
    avisos,
  }
}
