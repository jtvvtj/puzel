/**
 * Disposición automática del «Diseño del sistema»: franjas por capa (columnas), tarjetas en una grilla de filas común a
 * todas las franjas, y flechas ortogonales que NUNCA cruzan una tarjeta:
 *   - entre dos franjas hay un «canal» vertical sin tarjetas; entre dos filas, un «pasillo» horizontal sin tarjetas;
 *   - cada flecha sale de un costado de su tarjeta, baja o sube por un carril del canal, cruza por un carril del pasillo
 *     si tiene que saltarse franjas, y entra al costado de la tarjeta destino por el carril de su «haz»;
 *   - las flechas que llegan a la misma tarjeta por el mismo costado con el mismo protocolo y estilo forman un haz:
 *     comparten la entrada y llevan UNA etiqueta, que va en la zona de etiquetas pegada a la tarjeta.
 * Es determinista: no depende del orden en que vengan los datos (todo se ordena por claves y desempata por id).
 * Funciones puras, sin DOM: se prueban en disposicion.test.ts.
 */
import { FRANJAS, type Franja } from './modelo'

export interface P { x: number; y: number }
export type Estilo = 'sincrona' | 'asincrona' | 'falta'
export interface EntradaComp { id: string; franja: Franja; peso: number; nombre: string }
export interface EntradaInter { id: string; de: string; a: string; estilo: Estilo; etiqueta: string }
export interface Entrada {
  componentes: EntradaComp[]
  interacciones: EntradaInter[]
  /** franjas en las que se muestran todas las tarjetas (sin «N más») */
  expandidas?: readonly Franja[]
  /** cuántas tarjetas caben en una franja antes de agrupar (la última pasa a ser «N más») */
  limite?: number
}
export interface Tarjeta { id: string; franja: Franja; x: number; y: number; w: number; h: number; fila: number; grupo?: string[] }
export interface Etiqueta { texto: string; x: number; y: number; w: number; h: number }
export interface Flecha {
  /** clave visual estable: de→a:etiqueta:estilo (ya con los grupos aplicados) */
  id: string
  /** ids de las interacciones del modelo que dibuja (varias si se juntaron en un grupo) */
  ids: string[]
  de: string
  a: string
  estilo: Estilo
  puntos: P[]
  etiqueta?: Etiqueta
}
export interface FranjaV { franja: Franja; x: number; w: number }
export interface Disposicion {
  tarjetas: Tarjeta[]
  flechas: Flecha[]
  franjas: FranjaV[]
  w: number
  h: number
  /** id de componente → id de la tarjeta que lo muestra (él mismo o su grupo) */
  donde: Record<string, string>
  /** alto de la cabecera de las franjas (donde va su nombre) */
  cabecera: number
}

export const MEDIDAS = {
  W: 188, // ancho de tarjeta
  H: 64, // alto mínimo de tarjeta
  PUERTO: 16, // separación entre puertos de un mismo costado
  ZONA: 84, // ancho máximo de la zona de etiquetas pegada a cada costado
  CARRIL: 8, // separación entre carriles de un canal
  PASILLO: 28, // alto mínimo de un pasillo entre filas
  CARRIL_P: 7, // separación entre carriles de un pasillo
  PAD: 16,
  CABECERA: 36,
  BORDE: 22, // canal de los extremos sin uso
  LIMITE: 8,
} as const

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
/** Ancho aproximado de una etiqueta en JetBrains Mono 10 px. */
export const anchoEtiqueta = (s: string) => Math.ceil(Math.min(s.length, 10) * 6 + 8)
const recortar = (s: string) => (s.length > 10 ? `${s.slice(0, 9)}…` : s)

type Lado = 'izq' | 'der'
interface Arista {
  key: string; ids: string[]; de: string; a: string; estilo: Estilo; etiqueta: string
  cs: number; ct: number; ladoS: Lado; ladoT: Lado; chS: number; chT: number; haz: string
}

export function disponer(e: Entrada): Disposicion {
  const M = MEDIDAS
  const limite = Math.max(2, e.limite ?? M.LIMITE)
  const expandidas = new Set(e.expandidas ?? [])
  const comps = [...e.componentes].sort((a, b) => cmp(a.id, b.id))
  const porId = new Map(comps.map((c) => [c.id, c]))

  // ---------- 1. tarjetas por franja (con agrupación «N más»)
  const usadas = FRANJAS.filter((f) => comps.some((c) => c.franja === f))
  const donde: Record<string, string> = {}
  const grupos = new Map<string, string[]>()
  const columnas: string[][] = usadas.map((f) => {
    const xs = comps.filter((c) => c.franja === f).sort((a, b) => a.peso - b.peso || cmp(a.nombre, b.nombre) || cmp(a.id, b.id))
    if (xs.length <= limite || expandidas.has(f)) {
      xs.forEach((c) => (donde[c.id] = c.id))
      return xs.map((c) => c.id)
    }
    const vis = xs.slice(0, limite - 1)
    const resto = xs.slice(limite - 1)
    const gid = `grupo:${f}`
    vis.forEach((c) => (donde[c.id] = c.id))
    resto.forEach((c) => (donde[c.id] = gid))
    grupos.set(gid, resto.map((c) => c.id))
    return [...vis.map((c) => c.id), gid]
  })
  const colDe = new Map<string, number>()
  columnas.forEach((ids, i) => ids.forEach((id) => colDe.set(id, i)))

  // ---------- 2. aristas visuales (sin bucles, juntando las repetidas)
  const vis = new Map<string, { ids: string[]; de: string; a: string; estilo: Estilo; etiqueta: string }>()
  for (const i of [...e.interacciones].sort((a, b) => cmp(a.id, b.id))) {
    if (!porId.has(i.de) || !porId.has(i.a)) continue
    const de = donde[i.de]!
    const a = donde[i.a]!
    if (de === a) continue
    const key = `${de}→${a}:${i.etiqueta}:${i.estilo}`
    const x = vis.get(key)
    if (x) x.ids.push(i.id)
    else vis.set(key, { ids: [i.id], de, a, estilo: i.estilo, etiqueta: i.etiqueta })
  }

  // ---------- 3. filas: la columna más alta manda; las demás se ordenan por sus vecinos (baricentro, una pasada)
  const R = Math.max(1, ...columnas.map((c) => c.length))
  const fila = new Map<string, number>()
  const vecinos = new Map<string, string[]>()
  for (const v of vis.values()) {
    vecinos.set(v.de, [...(vecinos.get(v.de) ?? []), v.a])
    vecinos.set(v.a, [...(vecinos.get(v.a) ?? []), v.de])
  }
  const orden = columnas.map((_, i) => i).sort((a, b) => columnas[b]!.length - columnas[a]!.length || a - b)
  for (const ci of orden) {
    const ids = columnas[ci]!
    const deseo = ids.map((id, k) => {
      const ys = (vecinos.get(id) ?? []).map((v) => fila.get(v)).filter((y): y is number => y !== undefined)
      return { id, k, d: ys.length ? ys.reduce((s, y) => s + y, 0) / ys.length : null }
    })
    const conDeseo = deseo.filter((x) => x.d !== null)
    const n = ids.length
    let ordenados = deseo
    let inicio = Math.floor((R - n) / 2)
    if (conDeseo.length) {
      const prom = conDeseo.reduce((s, x) => s + x.d!, 0) / conDeseo.length
      // los grupos «N más» siempre al final de su franja
      ordenados = [...deseo].sort((a, b) => Number(a.id.startsWith('grupo:')) - Number(b.id.startsWith('grupo:')) || (a.d ?? a.k) - (b.d ?? b.k) || a.k - b.k)
      inicio = Math.min(R - n, Math.max(0, Math.round(prom - (n - 1) / 2)))
    }
    ordenados.forEach((x, i) => fila.set(x.id, inicio + i))
    columnas[ci] = ordenados.map((x) => x.id)
  }

  // ---------- 4. lados, canales y haces
  const aristas: Arista[] = [...vis.entries()]
    .sort((a, b) => cmp(a[0], b[0]))
    .map(([key, v]) => {
      const cs = colDe.get(v.de)!
      const ct = colDe.get(v.a)!
      const ladoS: Lado = ct > cs || ct === cs ? 'der' : 'izq'
      const ladoT: Lado = ct > cs ? 'izq' : 'der'
      const chS = ladoS === 'der' ? cs + 1 : cs
      const chT = ladoT === 'izq' ? ct : ct + 1
      return { key, ...v, cs, ct, ladoS, ladoT, chS, chT, haz: `${v.a}|${ladoT}|${v.etiqueta}|${v.estilo}` }
    })

  // puertos por tarjeta y costado: ordenados por la fila del otro extremo
  const puertos = new Map<string, { clave: string; otra: number }[]>()
  const sumar = (t: string, lado: Lado, clave: string, otra: number) => {
    const k = `${t}|${lado}`
    const xs = puertos.get(k) ?? []
    if (!xs.some((x) => x.clave === clave)) xs.push({ clave, otra })
    puertos.set(k, xs)
  }
  const hazOtra = new Map<string, number[]>()
  for (const a of aristas) {
    sumar(a.de, a.ladoS, `s:${a.key}`, fila.get(a.a)! + colDe.get(a.a)! * 0.001)
    hazOtra.set(a.haz, [...(hazOtra.get(a.haz) ?? []), fila.get(a.de)! + colDe.get(a.de)! * 0.001])
  }
  for (const a of aristas) {
    const ys = hazOtra.get(a.haz)!
    sumar(a.a, a.ladoT, `h:${a.haz}`, ys.reduce((s, y) => s + y, 0) / ys.length)
  }
  for (const xs of puertos.values()) xs.sort((a, b) => a.otra - b.otra || cmp(a.clave, b.clave))

  // ---------- 5. alto de tarjetas y filas
  const altoDe = (id: string) => {
    const n = Math.max(puertos.get(`${id}|izq`)?.length ?? 0, puertos.get(`${id}|der`)?.length ?? 0)
    return Math.max(M.H, (n + 1) * M.PUERTO)
  }
  const altoFila: number[] = Array.from({ length: R }, () => M.H)
  for (const ids of columnas) for (const id of ids) altoFila[fila.get(id)!] = Math.max(altoFila[fila.get(id)!]!, altoDe(id))

  // ---------- 6. carriles: en canales (por haz y por salida) y en pasillos (por arista)
  const C = columnas.length
  // cada carril sabe a qué alturas toca la franja de su izquierda (yl) y la de su derecha (yr): si un tramo que sale por la
  // izquierda y otro que entra por la derecha van a la misma altura, el de la izquierda tiene que ir en un carril anterior
  type Uso = { clave: string; tipo: 0 | 1 | 2; orden: number; yl: Set<string>; yr: Set<string> } // 0 = solo izquierda, 1 = ambos, 2 = solo derecha
  const usos: Uso[][] = Array.from({ length: C + 1 }, () => [])
  const desfase = (id: string, lado: Lado, clave: string) => {
    const xs = puertos.get(`${id}|${lado}`)!
    return `${fila.get(id)}:${xs.findIndex((p) => p.clave === clave) - (xs.length - 1) / 2}`
  }
  const usar = (ch: number, clave: string, orden: number, toques: [0 | 2, string][]) => {
    const xs = usos[ch]!
    let u = xs.find((x) => x.clave === clave)
    if (!u) xs.push((u = { clave, tipo: toques[0]![0], orden, yl: new Set(), yr: new Set() }))
    for (const [lado, y] of toques) {
      if (lado !== u.tipo) u.tipo = 1
      ;(lado === 0 ? u.yl : u.yr).add(y)
    }
  }
  const filaPasillo = new Map<string, number>()
  const pasillos: string[][] = Array.from({ length: R + 1 }, () => [])
  for (const a of aristas) {
    const lado = (ch: number, col: number): 0 | 2 => (ch === col + 1 ? 0 : 2) // el canal está a la derecha de la columna → la toca por la izquierda del canal
    const yS = desfase(a.de, a.ladoS, `s:${a.key}`)
    const yT = desfase(a.a, a.ladoT, `h:${a.haz}`)
    if (a.chS === a.chT) usar(a.chT, `h:${a.haz}`, fila.get(a.a)!, [[lado(a.chT, a.ct), yT], [lado(a.chS, a.cs), yS]])
    else {
      usar(a.chS, `s:${a.key}`, fila.get(a.de)!, [[lado(a.chS, a.cs), yS]])
      usar(a.chT, `h:${a.haz}`, fila.get(a.a)!, [[lado(a.chT, a.ct), yT]])
      const rs = fila.get(a.de)!
      const rt = fila.get(a.a)!
      const lo = Math.min(rs, rt) + 1
      const hi = Math.max(rs, rt)
      const g = rs === rt ? rs + 1 : Math.floor((lo + hi) / 2)
      filaPasillo.set(a.key, g)
      pasillos[g]!.push(a.key)
    }
  }
  const carril = new Map<string, number>() // `${ch}|${clave}` → índice
  const anchoCanal: number[] = []
  // zona de etiquetas a cada lado del canal: tan ancha como la etiqueta más larga que va ahí (12 px si no hay ninguna)
  const zonas: { izq: number; der: number }[] = Array.from({ length: C + 1 }, () => ({ izq: 12, der: 12 }))
  for (const a of aristas) {
    // zona de etiquetas: pegada a la tarjeta destino
    const w = a.etiqueta ? Math.min(M.ZONA, anchoEtiqueta(recortar(a.etiqueta)) + 16) : 12
    const z = zonas[a.chT]!
    if (a.ladoT === 'izq') z.der = Math.max(z.der, w)
    else z.izq = Math.max(z.izq, w)
  }
  usos.forEach((xs, ch) => {
    xs.sort((a, b) => a.tipo - b.tipo || a.orden - b.orden || cmp(a.clave, b.clave))
    const orden = ordenSinPisarse(xs)
    orden.forEach((u, i) => carril.set(`${ch}|${u.clave}`, i))
    const zz = zonas[ch]!.izq + zonas[ch]!.der
    anchoCanal[ch] = xs.length ? zz + (xs.length + 1) * M.CARRIL : ch === 0 || ch === C ? M.BORDE : zz + 2 * M.CARRIL
  })
  pasillos.forEach((xs) => xs.sort(cmp))
  const altoPasillo = pasillos.map((xs) => Math.max(M.PASILLO, (xs.length + 1) * M.CARRIL_P))

  // ---------- 7. coordenadas
  const xCanal: number[] = []
  const xCol: number[] = []
  let x = M.PAD
  for (let ch = 0; ch <= C; ch++) {
    xCanal[ch] = x
    x += anchoCanal[ch]!
    if (ch < C) {
      xCol[ch] = x
      x += M.W
    }
  }
  const W = x + M.PAD
  const yFila: number[] = []
  const yPasillo: number[] = []
  let y = M.PAD + M.CABECERA
  for (let r = 0; r <= R; r++) {
    yPasillo[r] = y
    y += altoPasillo[r]!
    if (r < R) {
      yFila[r] = y
      y += altoFila[r]!
    }
  }
  const H = y + M.PAD

  const tarjetas: Tarjeta[] = []
  const rect = new Map<string, Tarjeta>()
  columnas.forEach((ids, ci) =>
    ids.forEach((id) => {
      const r = fila.get(id)!
      const h = altoDe(id)
      const t: Tarjeta = { id, franja: usadas[ci]!, x: xCol[ci]!, y: yFila[r]! + (altoFila[r]! - h) / 2, w: M.W, h, fila: r, ...(grupos.has(id) ? { grupo: grupos.get(id)! } : {}) }
      tarjetas.push(t)
      rect.set(id, t)
    }),
  )
  tarjetas.sort((a, b) => cmp(a.id, b.id))

  const franjas: FranjaV[] = usadas.map((f, ci) => {
    const izq = ci === 0 ? M.PAD : xCanal[ci]! + anchoCanal[ci]! / 2 + 3
    const der = ci === C - 1 ? W - M.PAD : xCanal[ci + 1]! + anchoCanal[ci + 1]! / 2 - 3
    return { franja: f, x: izq, w: der - izq }
  })

  const yPuerto = (id: string, lado: Lado, clave: string) => {
    const t = rect.get(id)!
    const xs = puertos.get(`${id}|${lado}`)!
    const i = xs.findIndex((p) => p.clave === clave)
    return t.y + t.h / 2 + (i - (xs.length - 1) / 2) * M.PUERTO
  }
  const xBorde = (id: string, lado: Lado) => (lado === 'izq' ? rect.get(id)!.x : rect.get(id)!.x + M.W)
  const xCarril = (ch: number, clave: string) => {
    const izq = xCanal[ch]! + zonas[ch]!.izq
    return izq + (carril.get(`${ch}|${clave}`)! + 1) * M.CARRIL
  }
  const etiquetados = new Set<string>()
  const flechas: Flecha[] = aristas.map((a) => {
    const sy = yPuerto(a.de, a.ladoS, `s:${a.key}`)
    const ty = yPuerto(a.a, a.ladoT, `h:${a.haz}`)
    const sx = xBorde(a.de, a.ladoS)
    const tx = xBorde(a.a, a.ladoT)
    const hx = xCarril(a.chT, `h:${a.haz}`)
    let ps: P[]
    if (a.chS === a.chT) ps = [{ x: sx, y: sy }, { x: hx, y: sy }, { x: hx, y: ty }, { x: tx, y: ty }]
    else {
      const g = filaPasillo.get(a.key)!
      const gy = yPasillo[g]! + (pasillos[g]!.indexOf(a.key) + 1) * ((altoPasillo[g]!) / (pasillos[g]!.length + 1))
      const scx = xCarril(a.chS, `s:${a.key}`)
      ps = [{ x: sx, y: sy }, { x: scx, y: sy }, { x: scx, y: gy }, { x: hx, y: gy }, { x: hx, y: ty }, { x: tx, y: ty }]
    }
    const f: Flecha = { id: a.key, ids: a.ids, de: a.de, a: a.a, estilo: a.estilo, puntos: limpiar(ps) }
    if (a.etiqueta && !etiquetados.has(a.haz)) {
      etiquetados.add(a.haz)
      const texto = recortar(a.etiqueta)
      const w = anchoEtiqueta(texto)
      f.etiqueta = { texto, w, h: 14, y: ty - 7, x: a.ladoT === 'izq' ? tx - 9 - w : tx + 9 }
    }
    return f
  })

  return { tarjetas, flechas, franjas, w: W, h: H, donde, cabecera: M.CABECERA }
}

/**
 * Orden de carriles en un canal: respeta el orden base salvo cuando un tramo pegado a la izquierda (yl) y otro pegado a la
 * derecha (yr) van a la misma altura; entonces el de la izquierda va antes (si no, se pisarían). Kahn con prioridad por
 * el orden base; si hay un ciclo, lo que quede va en el orden base.
 */
function ordenSinPisarse<T extends { yl: Set<string>; yr: Set<string> }>(xs: T[]): T[] {
  const n = xs.length
  const antes: number[][] = Array.from({ length: n }, () => [])
  const grado = new Array<number>(n).fill(0)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      if (i === j) continue
      for (const y of xs[i]!.yl)
        if (xs[j]!.yr.has(y)) {
          antes[i]!.push(j)
          grado[j]!++
          break
        }
    }
  const out: number[] = []
  const hecho = new Array<boolean>(n).fill(false)
  while (out.length < n) {
    let k = -1
    for (let i = 0; i < n; i++) if (!hecho[i] && grado[i] === 0) { k = i; break }
    if (k < 0) k = hecho.indexOf(false) // ciclo: se rompe por el orden base
    hecho[k] = true
    out.push(k)
    for (const j of antes[k]!) grado[j]!--
  }
  return out.map((i) => xs[i]!)
}

/** Quita puntos repetidos y los que quedan en medio de un tramo recto. */
export function limpiar(ps: P[]): P[] {
  const r = (n: number) => Math.round(n * 10) / 10
  const xs = ps.map((p) => ({ x: r(p.x), y: r(p.y) })).filter((p, i, a) => i === 0 || p.x !== a[i - 1]!.x || p.y !== a[i - 1]!.y)
  return xs.filter((p, i) => {
    if (i === 0 || i === xs.length - 1) return true
    const a = xs[i - 1]!
    const b = xs[i + 1]!
    return !((a.x === p.x && p.x === b.x) || (a.y === p.y && p.y === b.y))
  })
}

/** Punto medio (a lo largo) de una flecha: para dibujar el pedido que viaja o centrar algo encima. */
export function enCamino(ps: P[], k: number): P {
  const largos = ps.slice(1).map((p, i) => Math.hypot(p.x - ps[i]!.x, p.y - ps[i]!.y))
  let s = largos.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, k))
  for (let i = 0; i < largos.length; i++) {
    const l = largos[i]!
    if (s <= l) return { x: ps[i]!.x + ((ps[i + 1]!.x - ps[i]!.x) * s) / (l || 1), y: ps[i]!.y + ((ps[i + 1]!.y - ps[i]!.y) * s) / (l || 1) }
    s -= l
  }
  return ps[ps.length - 1]!
}
