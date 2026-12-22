/**
 * La lógica del editor de diferencias (igual al de VS Code), sin pantalla: qué pestaña es, cómo se titula, si va lado a
 * lado o en línea, qué renglones sin cambios se pliegan y cómo se despliegan, y cómo se pasan los bloques al motor.
 * Referencia: src/vs/editor/browser/widget/diffEditor (diffEditorViewModel.ts → UnchangedRegion, diffEditorOptions.ts).
 */
import { create } from 'zustand'
import { t as tx } from '@/lib/idioma'
import type { Bloque } from './tipos'

/**
 * De qué se compara, como VS Code: «arbol» = índice ↔ carpeta (Cambios), «indice» = HEAD ↔ índice (Cambios almacenados
 * provisionalmente), «todo» = HEAD ↔ carpeta, «commit» = padre ↔ commit, «punto» = un punto del Historial local, «stash».
 */
export type LadoDif = 'arbol' | 'indice' | 'todo' | 'commit' | 'punto' | 'stash' | 'comparar'
/** «comparar»: entre dos refs cualesquiera (`desde` ↔ `hasta`), p. ej. la base común y un commit en el Gráfico. */
export interface QueDif { ruta: string; lado: LadoDif; ref?: string; contraCarpeta?: boolean; desde?: string; hasta?: string }
export interface PedidoDif extends QueDif { app: string; titulo?: string }

// ── Pestañas ────────────────────────────────────────────────────────────────────────────────────────────────────────
// «⇄c:ruta» (árbol) y «⇄p:ruta» (índice) son las de siempre (las arma la vista al tocar un cambio); las demás llevan la ref.
const LETRA: Record<LadoDif, string> = { arbol: 'c', indice: 'p', todo: 't', commit: 'k', punto: 'l', stash: 's', comparar: 'x' }
const DE_LETRA: Record<string, LadoDif> = { c: 'arbol', p: 'indice', t: 'todo', k: 'commit', l: 'punto', L: 'punto', s: 'stash', x: 'comparar' }

export function pestanaDiferencias(q: QueDif): string {
  if (q.lado === 'comparar') return `⇄x:${encodeURIComponent(q.desde ?? '')}:${encodeURIComponent(q.hasta ?? '')}:${q.ruta}`
  const l = q.lado === 'punto' && q.contraCarpeta ? 'L' : LETRA[q.lado]
  return q.ref !== undefined && q.lado !== 'arbol' && q.lado !== 'indice' && q.lado !== 'todo' ? `⇄${l}:${encodeURIComponent(q.ref)}:${q.ruta}` : `⇄${l}:${q.ruta}`
}
export function deDiferencias(clave: string): QueDif | null {
  if (!clave.startsWith('⇄') || clave[2] !== ':') return null
  const lado = DE_LETRA[clave[1]!]
  if (!lado) return null
  const resto = clave.slice(3)
  if (lado === 'comparar') {
    const m = /^([^:]+):([^:]+):(.+)$/.exec(resto)
    if (!m) return null
    try {
      return { ruta: m[3]!, lado, desde: decodeURIComponent(m[1]!), hasta: decodeURIComponent(m[2]!) }
    } catch {
      return null
    }
  }
  if (lado === 'arbol' || lado === 'indice' || lado === 'todo') return resto ? { ruta: resto, lado } : null
  const i = resto.indexOf(':')
  if (i < 1) return null
  let ref: string
  try {
    ref = decodeURIComponent(resto.slice(0, i))
  } catch {
    return null
  }
  const ruta = resto.slice(i + 1)
  if (!ruta) return null
  return clave[1] === 'L' ? { ruta, lado, ref, contraCarpeta: true } : { ruta, lado, ref }
}

const nombreDe = (r: string) => r.split('/').pop() || r
/** Un hash se muestra corto, como VS Code (7). */
export const corto = (ref: string) => (/^[0-9a-f]{8,40}$/i.test(ref) ? ref.slice(0, 7) : ref)

/**
 * El título de la pestaña, con el texto del paquete de idioma de VS Code (extensions/git: «{0} (Working Tree)»,
 * «{0} (Index)», «{0} ({1})»): «page.tsx (árbol de trabajo)», «page.tsx (índice)», «page.tsx (abc1234)».
 */
export function tituloDiferencias(q: QueDif, t: (k: string, v?: Record<string, string | number>) => string = tx, titulo?: string): string {
  if (titulo) return titulo
  const nombre = nombreDe(q.ruta)
  switch (q.lado) {
    case 'arbol':
    case 'todo':
      return t('pantalla-diferencias.titulo.arbol', { nombre })
    case 'indice':
      return t('pantalla-diferencias.titulo.indice', { nombre })
    case 'comparar':
      return t('pantalla-diferencias.titulo.comparar', { nombre, desde: corto(q.desde ?? ''), hasta: corto(q.hasta ?? '') })
    case 'stash':
      return t('pantalla-diferencias.titulo.ref', { nombre, ref: `stash@{${q.ref ?? 0}}` })
    case 'punto':
      return q.contraCarpeta ? t('pantalla-diferencias.titulo.punto_carpeta', { nombre }) : t('pantalla-diferencias.titulo.punto', { nombre })
    default:
      return t('pantalla-diferencias.titulo.ref', { nombre, ref: corto(q.ref ?? '') })
  }
}

// ── Vista: lado a lado o en línea ──────────────────────────────────────────────────────────────────────────────────
/** diffEditor.renderSideBySideInlineBreakpoint de VS Code: con este ancho o menos, pasa solo a «en línea». */
export const CORTE_EN_LINEA = 900
/** VS Code: lado a lado salvo que la persona eligió en línea, o que no hay espacio y «usar la vista en línea cuando el espacio es limitado» está activo. */
export function vistaDiferencias(x: { ladoALado: boolean; autoEnLinea: boolean; ancho: number }): 'lado' | 'linea' {
  if (!x.ladoALado) return 'linea'
  return x.autoEnLinea && x.ancho > 0 && x.ancho <= CORTE_EN_LINEA ? 'linea' : 'lado'
}

/** Archivos de más renglones: sin marcar palabra por palabra (para que no se ponga lento). */
export const RENGLONES_SIN_PALABRAS = 5000
export const marcarPalabras = (renglonesA: number, renglonesB: number) => Math.max(renglonesA, renglonesB) <= RENGLONES_SIN_PALABRAS

// ── Bloques ─────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Un tramo cambiado en renglones (1-based, fin exclusivo), el mismo formato que `Bloque` del contrato. */
export type Tramo = Bloque
interface DocLike { length: number; lines: number; lineAt(pos: number): { number: number } }
/** Pasa un chunk de @codemirror/merge (posiciones) a renglones. Inserción pura: desde === hasta (se inserta antes de ese renglón). */
export function aTramo(c: { fromA: number; toA: number; fromB: number; toB: number }, a: DocLike, b: DocLike): Tramo {
  const lado = (desde: number, hasta: number, d: DocLike): [number, number] => {
    const n = desde > d.length ? d.lines + 1 : d.lineAt(desde).number
    return hasta <= desde ? [n, n] : [n, d.lineAt(Math.min(hasta - 1, d.length)).number + 1]
  }
  const [antesDesde, antesHasta] = lado(c.fromA, c.toA, a)
  const [despuesDesde, despuesHasta] = lado(c.fromB, c.toB, b)
  return { antesDesde, antesHasta, despuesDesde, despuesHasta }
}
/** El renglón de la izquierda que corresponde a uno de la derecha fuera de los cambios (null si está dentro de un cambio). */
export function renglonOriginal(tramos: readonly Tramo[], renglonB: number): number | null {
  let delta = 0
  for (const t of tramos) {
    if (renglonB < t.despuesDesde) break
    if (renglonB < t.despuesHasta) return null
    delta = t.antesHasta - t.despuesHasta
  }
  return renglonB + delta
}
/** Aplica bloques a un texto: cada tramo de `a` se cambia por el de `b` (así VS Code arma lo que se almacena o se revierte). */
export function aplicarTramos(a: string, b: string, tramos: readonly Tramo[]): string {
  const la = a.split('\n')
  const lb = b.split('\n')
  const out: string[] = []
  let i = 1
  for (const t of [...tramos].sort((x, y) => x.antesDesde - y.antesDesde)) {
    while (i < t.antesDesde && i <= la.length) out.push(la[i++ - 1]!)
    out.push(...lb.slice(t.despuesDesde - 1, t.despuesHasta - 1))
    i = t.antesHasta
  }
  while (i <= la.length) out.push(la[i++ - 1]!)
  return out.join('\n')
}

// ── Regiones sin cambios (plegadas) ─────────────────────────────────────────────────────────────────────────────────
/** Opciones de VS Code (diffEditor.hideUnchangedRegions): renglones de contexto, mínimo a esconder, cuántos muestra cada clic. */
export const CONTEXTO = 3
export const MINIMO_OCULTO = 3
export const MOSTRAR_DE_A = 20
/** Una región sin cambios: empieza en `a` (izquierda) y `b` (derecha), mide `n`; `arriba`/`abajo`: renglones ya mostrados de cada borde. */
export interface Region { a: number; b: number; n: number; arriba: number; abajo: number }

/** UnchangedRegion.fromDiffs de VS Code: lo que no cambió, menos el contexto alrededor de cada cambio. */
export function regionesSinCambios(tramos: readonly Tramo[], renglonesA: number, renglonesB: number, minimo = MINIMO_OCULTO, contexto = CONTEXTO): Region[] {
  const out: Region[] = []
  const ordenados = [...tramos].sort((x, y) => x.despuesDesde - y.despuesDesde)
  let [a, b] = [1, 1]
  const tramo = (finA: number, finB: number) => {
    let [oa, ob, n] = [a, b, Math.min(finA - a, finB - b)]
    if (n <= 0) return
    const alInicio = oa === 1 && ob === 1
    const alFinal = oa + n === renglonesA + 1 && ob + n === renglonesB + 1
    if ((alInicio || alFinal) && n >= contexto + minimo) {
      if (alInicio && !alFinal) n -= contexto
      if (alFinal && !alInicio) (oa += contexto, ob += contexto, n -= contexto)
      out.push({ a: oa, b: ob, n, arriba: 0, abajo: 0 })
    } else if (n >= contexto * 2 + minimo) out.push({ a: oa + contexto, b: ob + contexto, n: n - contexto * 2, arriba: 0, abajo: 0 })
  }
  for (const t of ordenados) {
    tramo(t.antesDesde, t.despuesDesde)
    ;[a, b] = [t.antesHasta, t.despuesHasta]
  }
  tramo(renglonesA + 1, renglonesB + 1)
  // VS Code: si no hay ningún cambio, se ve el archivo entero
  if (out.length === 1 && out[0]!.b === 1 && out[0]!.n === renglonesB) return []
  return out
}
/** Lo que queda escondido de una región (en renglones de la izquierda y de la derecha). */
export const escondidas = (r: Region) => ({ a: r.a + r.arriba, b: r.b + r.arriba, n: Math.max(0, r.n - r.arriba - r.abajo) })
export const mostrarMasArriba = (r: Region, k = MOSTRAR_DE_A): Region => ({ ...r, arriba: Math.min(r.arriba + k, r.n - r.abajo) })
export const mostrarMasAbajo = (r: Region, k = MOSTRAR_DE_A): Region => ({ ...r, abajo: Math.min(r.abajo + k, r.n - r.arriba) })
export const mostrarTodo = (r: Region): Region => ({ ...r, abajo: r.n - r.arriba })
export const plegarTodo = (r: Region): Region => ({ ...r, arriba: 0, abajo: 0 })
/** Al volver a calcular (se escribió en el archivo), cada región conserva lo que ya se había desplegado. La izquierda no se edita: sirve de llave. */
export function conservarRegiones(viejas: readonly Region[], nuevas: readonly Region[]): Region[] {
  const antes = new Map(viejas.map((r) => [`${r.a}:${r.n}`, r]))
  return nuevas.map((r) => {
    const v = antes.get(`${r.a}:${r.n}`)
    return v ? { ...r, arriba: v.arriba, abajo: v.abajo } : r
  })
}

// ── Navegación ──────────────────────────────────────────────────────────────────────────────────────────────────────
/** «Ir al cambio siguiente/anterior» (Alt+F5 / Mayús+Alt+F5): da la vuelta al llegar al final, como VS Code. */
export function cambioVecino(inicios: readonly number[], renglon: number, paso: 1 | -1): number | null {
  if (!inicios.length) return null
  const xs = [...inicios].sort((x, y) => x - y)
  if (paso > 0) return xs.find((x) => x > renglon) ?? xs[0]!
  return [...xs].reverse().find((x) => x < renglon) ?? xs[xs.length - 1]!
}

// ── Abrir desde cualquier parte ─────────────────────────────────────────────────────────────────────────────────────
interface Diferencias {
  pedido: (PedidoDif & { n: number }) | null
  /** títulos a medida (p. ej. la Escala de tiempo), por pestaña */
  titulos: Record<string, string>
  abrir: (p: PedidoDif) => void
  hecho: (n: number) => void
}
let cuenta = 0
export const useDiferencias = create<Diferencias>((set) => ({
  pedido: null,
  titulos: {},
  abrir: (p) => set((s) => ({ pedido: { ...p, n: ++cuenta }, titulos: p.titulo ? { ...s.titulos, [pestanaDiferencias(p)]: p.titulo } : s.titulos })),
  hecho: (n) => set((s) => (s.pedido?.n === n ? { pedido: null } : s)),
}))
/**
 * Abre las diferencias de un archivo en una pestaña del editor (Archivos), como «Abrir cambios» de VS Code:
 * `abrirDiferencias({ app, ruta: 'src/page.tsx', lado: 'arbol' })`, `{ lado: 'indice' }`, `{ lado: 'commit', ref: hash }`.
 */
export const abrirDiferencias = (p: PedidoDif) => useDiferencias.getState().abrir(p)
