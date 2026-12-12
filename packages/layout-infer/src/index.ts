/**
 * Inferencia de layout para «Ordenar» del canvas libre. Recibe cajas en posición absoluta y deduce la estructura
 * que la persona tenía en mente, sin cambiarla:
 *
 * 1. Contención: una caja que envuelve a otras (y puede ser fondo: imagen, forma) se vuelve una **capa** con su
 *    contenido encima, alineado como estaba.
 * 2. Cortes XY recursivos: franjas horizontales vacías separan **filas apiladas** (grupo en columna); dentro de cada
 *    franja, franjas verticales vacías separan **elementos lado a lado** (grupo en fila).
 * 3. Por grupo: separación (mediana de los huecos), alineación (bordes izquierdos, centros o bordes derechos que
 *    coinciden) y relleno de las capas.
 * 4. Lo que se superpone sin contener y no se puede cortar queda en una columna ordenada de arriba a abajo.
 *
 * `tidy` usa el mismo árbol para re-posicionar las cajas: alinea y empareja los espacios sin salir del modo libre.
 */

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}
export interface Box extends Rect {
  id: string
  /** puede ser fondo de otras (imagen, forma, capa) */
  container?: boolean
}

export type Align = 'start' | 'center' | 'end' | 'stretch'

export type LNode =
  | { kind: 'leaf'; id: string; rect: Rect }
  | {
      kind: 'group'
      dir: 'row' | 'column'
      gap: number
      align: Align
      /** sin alineación común: la de cada hijo (p. ej. un título a la izquierda y una imagen centrada) */
      selfAlign?: Align[]
      children: LNode[]
      rect: Rect
    }
  | { kind: 'layer'; id: string; rect: Rect; padding: number; align: 'start' | 'center' | 'end'; hAlign: Align; content: LNode | null }

export interface InferOptions {
  /** tolerancia (px) para decidir que dos bordes «coinciden» */
  tolerance?: number
}

const TOL = 6

export const bbox = (rs: Rect[]): Rect => {
  const x = Math.min(...rs.map((r) => r.x))
  const y = Math.min(...rs.map((r) => r.y))
  return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y }
}
const area = (r: Rect) => r.w * r.h
const inside = (a: Rect, b: Rect, tol: number) => a.x >= b.x - tol && a.y >= b.y - tol && a.x + a.w <= b.x + b.w + tol && a.y + a.h <= b.y + b.h + tol

export const median = (xs: number[]) => {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2
}

/** Árbol de contención: el padre de cada caja es la caja contenedora más chica que la envuelve. */
interface TNode {
  box: Box
  kids: TNode[]
}
function containment(boxes: Box[], tol: number): TNode[] {
  const nodes = new Map(boxes.map((b) => [b.id, { box: b, kids: [] as TNode[] }]))
  const roots: TNode[] = []
  for (const b of boxes) {
    let parent: Box | null = null
    for (const c of boxes) {
      if (c === b || !c.container || area(c) <= area(b)) continue
      if (inside(b, c, tol) && (!parent || area(c) < area(parent))) parent = c
    }
    if (parent) nodes.get(parent.id)!.kids.push(nodes.get(b.id)!)
    else roots.push(nodes.get(b.id)!)
  }
  return roots
}

/** Agrupa intervalos que se solapan (transitivamente) a lo largo de un eje. */
function bands(items: TNode[], axis: 'x' | 'y'): TNode[][] {
  const lo = (n: TNode) => (axis === 'y' ? n.box.y : n.box.x)
  const hi = (n: TNode) => (axis === 'y' ? n.box.y + n.box.h : n.box.x + n.box.w)
  const sorted = [...items].sort((a, b) => lo(a) - lo(b))
  const out: TNode[][] = []
  let end = -Infinity
  for (const n of sorted) {
    // tocarse o solaparse apenas (≤ 1 px) también es «misma franja»
    if (out.length && lo(n) < end - 1) {
      out[out.length - 1]!.push(n)
      end = Math.max(end, hi(n))
    } else {
      out.push([n])
      end = hi(n)
    }
  }
  return out
}

/** Alineación en el eje cruzado: ¿coinciden bordes de inicio, centros o bordes de fin? */
function crossAlign(rects: Rect[], dir: 'row' | 'column', tol: number): Align {
  if (rects.length < 2) return 'start'
  const s = rects.map((r) => (dir === 'column' ? r.x : r.y))
  const e = rects.map((r) => (dir === 'column' ? r.x + r.w : r.y + r.h))
  const c = rects.map((r, k) => (s[k]! + e[k]!) / 2)
  const spread = (v: number[]) => Math.max(...v) - Math.min(...v)
  const cands: [Align, number][] = [
    ['start', spread(s)],
    ['center', spread(c)],
    ['end', spread(e)],
  ]
  const fits = cands.filter(([, d]) => d <= tol)
  // si todos los bordes coinciden (mismo ancho), «inicio» es lo más simple
  if (fits.length) return fits.sort((a, b) => a[1] - b[1] || (a[0] === 'start' ? -1 : 1))[0]![0]
  return 'start'
}

/** Alineación de cada hijo dentro del grupo; undefined si todos van al inicio. */
function selfAligns(rects: Rect[], g: Rect, dir: 'row' | 'column', tol: number): Align[] | undefined {
  const out = rects.map((r): Align => {
    const [s, e, gs, ge] = dir === 'column' ? [r.x, r.x + r.w, g.x, g.x + g.w] : [r.y, r.y + r.h, g.y, g.y + g.h]
    if (Math.abs(s - gs) <= tol) return 'start'
    if (Math.abs((s + e) / 2 - (gs + ge) / 2) <= tol) return 'center'
    if (Math.abs(e - ge) <= tol) return 'end'
    return 'start'
  })
  return out.some((a) => a !== 'start') ? out : undefined
}

function layoutSet(items: TNode[], tol: number): LNode | null {
  if (!items.length) return null
  if (items.length === 1) return nodeOf(items[0]!, tol)
  for (const axis of ['y', 'x'] as const) {
    const bs = bands(items, axis)
    if (bs.length < 2) continue
    const dir = axis === 'y' ? 'column' : 'row'
    const children = bs.map((b) => layoutSet(b, tol)!).filter(Boolean)
    const rects = children.map(rectOf)
    const gaps = rects.slice(1).map((r, k) => (axis === 'y' ? r.y - (rects[k]!.y + rects[k]!.h) : r.x - (rects[k]!.x + rects[k]!.w)))
    const rect = bbox(rects)
    const align = crossAlign(rects, dir, tol)
    const selfAlign = align === 'start' && rects.length > 1 ? selfAligns(rects, rect, dir, tol) : undefined
    return { kind: 'group', dir, gap: Math.max(0, Math.round(median(gaps))), align, ...(selfAlign && { selfAlign }), children, rect }
  }
  // superpuestos sin contención: columna de arriba a abajo
  const sorted = [...items].sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x)
  const children = sorted.map((n) => nodeOf(n, tol))
  const rects = children.map(rectOf)
  return { kind: 'group', dir: 'column', gap: 0, align: crossAlign(rects, 'column', tol), children, rect: bbox(rects) }
}

function nodeOf(n: TNode, tol: number): LNode {
  const r: Rect = { x: n.box.x, y: n.box.y, w: n.box.w, h: n.box.h }
  if (!n.kids.length) return { kind: 'leaf', id: n.box.id, rect: r }
  const content = layoutSet(n.kids, tol)
  const cb = content ? rectOf(content) : r
  const top = cb.y - r.y
  const bottom = r.y + r.h - (cb.y + cb.h)
  const left = cb.x - r.x
  const right = r.x + r.w - (cb.x + cb.w)
  // «centrado» si los márgenes opuestos se parecen (tolerancia proporcional al espacio libre)
  const near = (a: number, c: number) => Math.abs(a - c) <= Math.max(tol * 2, 0.15 * (a + c))
  const vAlign = near(top, bottom) ? 'center' : top < bottom ? 'start' : 'end'
  const hAlign: Align = near(left, right) ? 'center' : left < right ? 'start' : 'end'
  // relleno: la distancia en los lados donde el contenido está pegado (si va centrado en ambos ejes, uno moderado)
  const pinned = [vAlign === 'start' ? top : vAlign === 'end' ? bottom : null, hAlign === 'start' ? left : hAlign === 'end' ? right : null].filter((v): v is number => v != null)
  const padding = Math.max(0, Math.round(pinned.length ? Math.min(...pinned) : Math.min(24, top, left)))
  return { kind: 'layer', id: n.box.id, rect: r, padding, align: vAlign, hAlign, content }
}

export const rectOf = (n: LNode): Rect => n.rect

/** Estructura deducida de las cajas. `null` si no hay nada. */
export function infer(boxes: Box[], o: InferOptions = {}): LNode | null {
  const tol = o.tolerance ?? TOL
  const clean = boxes.filter((b) => b.w > 0 && b.h > 0)
  return layoutSet(containment(clean, tol), tol)
}

/** Ids de las cajas de un subárbol. */
export function ids(n: LNode | null): string[] {
  if (!n) return []
  if (n.kind === 'leaf') return [n.id]
  if (n.kind === 'layer') return [n.id, ...ids(n.content)]
  return n.children.flatMap(ids)
}

const snap = (v: number, step: number) => Math.round(v / step) * step

/**
 * «Ordenar» suave: reubica las cajas según el árbol, con separaciones exactas (redondeadas a `step`) y alineaciones
 * limpias, sin cambiar tamaños ni el orden. Devuelve la nueva posición de cada caja que se movió.
 */
export function tidy(boxes: Box[], o: InferOptions & { step?: number } = {}): Map<string, { x: number; y: number }> {
  const step = o.step ?? 4
  const tree = infer(boxes, o)
  const out = new Map<string, { x: number; y: number }>()
  if (!tree) return out
  const pos = new Map(boxes.map((b) => [b.id, { x: b.x, y: b.y }]))
  const move = (n: LNode, dx: number, dy: number) => {
    for (const id of ids(n)) {
      const p = pos.get(id)!
      pos.set(id, { x: p.x + dx, y: p.y + dy })
    }
  }
  // posición actual de un subárbol (tras los movimientos ya aplicados)
  const at = (n: LNode) => {
    const p = pos.get(ids(n)[0]!)!
    const first = boxes.find((b) => b.id === ids(n)[0])!
    return { x: n.rect.x + (p.x - first.x), y: n.rect.y + (p.y - first.y) }
  }
  const place = (n: LNode) => {
    if (n.kind === 'leaf') return
    if (n.kind === 'layer') {
      if (!n.content) return
      place(n.content)
      const lp = at(n)
      const c = at(n.content)
      const cr = n.content.rect
      const pad = snap(n.padding, step)
      const tx = n.hAlign === 'center' ? lp.x + (n.rect.w - cr.w) / 2 : n.hAlign === 'end' ? lp.x + n.rect.w - pad - cr.w : lp.x + pad
      const ty = n.align === 'center' ? lp.y + (n.rect.h - cr.h) / 2 : n.align === 'end' ? lp.y + n.rect.h - pad - cr.h : lp.y + pad
      move(n.content, Math.round(tx - c.x), Math.round(ty - c.y))
      return
    }
    for (const c of n.children) place(c)
    const g = at(n)
    const gap = snap(n.gap, step)
    let cursor = n.dir === 'column' ? g.y : g.x
    for (const c of n.children) {
      const cp = at(c)
      const r = rectOf(c)
      if (n.dir === 'column') {
        const tx = n.align === 'center' ? g.x + (n.rect.w - r.w) / 2 : n.align === 'end' ? g.x + n.rect.w - r.w : n.align === 'start' ? g.x : cp.x
        move(c, Math.round(tx - cp.x), Math.round(cursor - cp.y))
        cursor += r.h + gap
      } else {
        const ty = n.align === 'center' ? g.y + (n.rect.h - r.h) / 2 : n.align === 'end' ? g.y + n.rect.h - r.h : n.align === 'start' ? g.y : cp.y
        move(c, Math.round(cursor - cp.x), Math.round(ty - cp.y))
        cursor += r.w + gap
      }
    }
  }
  place(tree)
  for (const b of boxes) {
    const p = pos.get(b.id)!
    if (p.x !== b.x || p.y !== b.y) out.set(b.id, p)
  }
  return out
}
