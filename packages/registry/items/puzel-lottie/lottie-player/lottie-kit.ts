/**
 * Mini-kit para escribir animaciones Lottie (formato bodymovin 5.x) a mano, en código.
 * Todas las animaciones de puzel-lottie se generan con estas funciones: no dependen de
 * archivos .json de terceros y aceptan colores por parámetro.
 *
 * Referencia del formato: https://lottiefiles.github.io/lottie-docs/
 */

export type LottieJSON = Record<string, unknown>
type Vec = number[]
type Val = number | Vec

/** Curvas de easing (bezier o/i como en After Effects). */
export const EASE = {
  linear: { o: [0, 0], i: [1, 1] },
  inOut: { o: [0.42, 0], i: [0.58, 1] },
  out: { o: [0.16, 1], i: [0.3, 1] },
  in: { o: [0.55, 0], i: [1, 0.45] },
  /** sobrepaso suave (rebote) */
  back: { o: [0.34, 1.56], i: [0.64, 1] },
} as const
export type Easing = keyof typeof EASE

/** "#22c55e" → [r, g, b, a] en 0..1 */
export function rgba(hex: string, alpha = 1): [number, number, number, number] {
  let h = hex.trim().replace(/^#/, '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = Number.parseInt(h.slice(0, 6), 16)
  if (Number.isNaN(n)) return [0, 0, 0, alpha]
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, alpha]
}

/** Propiedad estática. */
export const st = (k: Val) => ({ a: 0, k })

/**
 * Propiedad animada: `kf([0, 0], [30, 100, 'out'], [60, 0])`.
 * Cada keyframe es [frame, valor, easing hacia el siguiente | 'hold'].
 */
export function kf(...frames: Array<[number, Val, (Easing | 'hold')?]>) {
  return {
    a: 1,
    k: frames.map(([t, v, e = 'inOut'], idx) => {
      const s = Array.isArray(v) ? v : [v]
      if (idx === frames.length - 1) return { t, s }
      // hold: el valor se queda fijo hasta el siguiente keyframe (salto)
      if (e === 'hold') return { t, s, h: 1 }
      const ease = EASE[e]
      return { t, s, o: { x: [ease.o[0]], y: [ease.o[1]] }, i: { x: [ease.i[0]], y: [ease.i[1]] } }
    }),
  }
}

type AnyProp = ReturnType<typeof st> | ReturnType<typeof kf>
const prop = (v: Val | AnyProp | undefined, fallback: Val): AnyProp =>
  v === undefined ? st(fallback) : typeof v === 'object' && !Array.isArray(v) ? v : st(v)

// ───────────── formas ─────────────

export const ellipse = (size: Val | AnyProp, pos: Val | AnyProp = [0, 0]) => ({ ty: 'el', d: 1, s: prop(size, [100, 100]), p: prop(pos, [0, 0]) })

export const rect = (size: Val | AnyProp, pos: Val | AnyProp = [0, 0], radius: Val | AnyProp = 0) => ({
  ty: 'rc',
  d: 1,
  s: prop(size, [100, 100]),
  p: prop(pos, [0, 0]),
  r: prop(radius, 0),
})

/**
 * Trazado por vértices. `curves` (opcional) da las tangentes de entrada/salida relativas
 * de cada vértice: [[inX, inY, outX, outY], ...].
 */
export function path(vertices: Array<[number, number]>, closed = false, curves?: Array<[number, number, number, number]>) {
  return {
    ty: 'sh',
    d: 1,
    ks: st({
      c: closed,
      v: vertices,
      i: vertices.map((_, i) => (curves?.[i] ? [curves[i]![0], curves[i]![1]] : [0, 0])),
      o: vertices.map((_, i) => (curves?.[i] ? [curves[i]![2], curves[i]![3]] : [0, 0])),
    } as unknown as Val),
  }
}

/** Estrella / polígono nativo de Lottie. `type`: 1 estrella, 2 polígono. */
export const star = (points: number, outer: number, inner: number, pos: Vec = [0, 0], type: 1 | 2 = 1) => ({
  ty: 'sr',
  sy: type,
  d: 1,
  pt: st(points),
  p: st(pos),
  r: st(0),
  or: st(outer),
  os: st(0),
  ...(type === 1 ? { ir: st(inner), is: st(0) } : {}),
})

// ───────────── estilos ─────────────

export const fill = (color: string, opacity: number | AnyProp = 100) => ({ ty: 'fl', c: st(rgba(color)), o: prop(opacity, 100), r: 1 })

export const stroke = (color: string, width: number | AnyProp = 8, opacity: number | AnyProp = 100) => ({
  ty: 'st',
  c: st(rgba(color)),
  o: prop(opacity, 100),
  w: prop(width, 8),
  lc: 2, // round cap
  lj: 2, // round join
  ml: 4,
})

/** Recorte de trazado (dibujar líneas). Valores en % (0..100); offset en grados. */
export const trim = (start: number | AnyProp = 0, end: number | AnyProp = 100, offset: number | AnyProp = 0) => ({
  ty: 'tm',
  s: prop(start, 0),
  e: prop(end, 100),
  o: prop(offset, 0),
  m: 1,
})

export type Transform = {
  p?: Val | AnyProp
  a?: Val | AnyProp
  s?: Val | AnyProp
  r?: number | AnyProp
  o?: number | AnyProp
}

/** Grupo de formas (con su transform al final, como exige el formato). */
export function group(items: object[], t: Transform = {}) {
  return {
    ty: 'gr',
    it: [
      ...items,
      {
        ty: 'tr',
        p: prop(t.p, [0, 0]),
        a: prop(t.a, [0, 0]),
        s: prop(t.s, [100, 100]),
        r: prop(t.r, 0),
        o: prop(t.o, 100),
        sk: st(0),
        sa: st(0),
      },
    ],
  }
}

export type LayerInput = Transform & {
  shapes: object[]
  /** frame de entrada / salida (por defecto toda la animación) */
  ip?: number
  op?: number
  name?: string
}

/** Capa de formas. Las posiciones de capa son [x, y] (se completa z = 0). */
export function layer(l: LayerInput) {
  const to3 = (v: Val | AnyProp | undefined, fb: Vec, z = 0): AnyProp => {
    const p = prop(v, fb)
    if (p.a === 0) {
      const k = p.k as Val
      return st(Array.isArray(k) && k.length === 2 ? [...k, z] : k)
    }
    return {
      a: 1,
      k: (p.k as Array<{ s: Vec }>).map((key) => ({ ...key, s: key.s.length === 2 ? [...key.s, z] : key.s })),
    } as AnyProp
  }
  return {
    ty: 4,
    ddd: 0,
    sr: 1,
    ao: 0,
    bm: 0,
    nm: l.name ?? 'capa',
    ks: {
      o: prop(l.o, 100),
      r: prop(l.r, 0),
      p: to3(l.p, [0, 0, 0]),
      a: to3(l.a, [0, 0, 0]),
      s: to3(l.s, [100, 100, 100], 100),
    },
    shapes: l.shapes,
    ip: l.ip,
    op: l.op,
    st: 0,
  }
}

/**
 * Animación completa. `layers[0]` queda arriba (orden de Lottie).
 * Las capas sin ip/op duran toda la animación.
 */
export function animation(opts: { name: string; w: number; h: number; fr?: number; op: number; layers: ReturnType<typeof layer>[] }): LottieJSON {
  const { name, w, h, fr = 60, op, layers } = opts
  return {
    v: '5.7.4',
    nm: name,
    fr,
    ip: 0,
    op,
    w,
    h,
    ddd: 0,
    assets: [],
    markers: [],
    layers: layers.map((l, i) => ({ ...l, ind: i + 1, ip: l.ip ?? 0, op: l.op ?? op })),
  }
}

/** Número pseudoaleatorio determinista (para confeti, partículas…). */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}
