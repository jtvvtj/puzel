/**
 * Geometría del «Mapa de piezas»: piezas de rompecabezas que encajan de verdad.
 *
 * Las piezas van en una grilla de `cols` columnas, en orden de lectura (la última fila puede quedar corta). Cada borde
 * compartido entre dos vecinas lleva una lengüeta: sale de una y entra en la otra, con la misma curva, así que no quedan
 * huecos ni choques. Los bordes de afuera son rectos. El sentido de cada lengüeta se decide por el borde (no por la
 * pieza), por eso las dos vecinas siempre están de acuerdo.
 *
 * La lengüeta es un arco de círculo de radio R que corta el borde en dos puntos separados 2·N (forma de bulbo). Se
 * entrega como polígono (puntos muestreados) y como `d` de SVG armado con esos mismos puntos: lo que se prueba es lo
 * que se dibuja.
 */
export interface Medidas {
  /** ancho y alto de cada celda */
  w: number
  h: number
  /** radio del bulbo y medio ancho del cuello */
  r: number
  n: number
}
export const MEDIDAS: Medidas = { w: 184, h: 140, r: 14, n: 10 }
/** Cuánto entra la lengüeta en la vecina (desde el borde hasta la punta del bulbo). */
export const alcance = (m: Medidas = MEDIDAS) => Math.sqrt(m.r * m.r - m.n * m.n) + m.r

export type Punto = [number, number]
export interface Lados { arriba: number; der: number; abajo: number; izq: number }
export interface Trazo {
  i: number
  fila: number
  col: number
  /** esquina de arriba a la izquierda de la celda */
  x: number
  y: number
  /** +1 lengüeta que sale, -1 entrante, 0 borde recto */
  lados: Lados
  puntos: Punto[]
  d: string
}

/** Columnas para `n` piezas: que el conjunto quede apaisado (como la mesa) y con pocos huecos en la última fila. */
export function columnas(n: number, max = 6, m: Medidas = MEDIDAS, proporcion = 1.8): number {
  if (n <= 1) return 1
  let mejor = 1, nota = Infinity
  for (let c = 1; c <= Math.min(max, n); c++) {
    const filas = Math.ceil(n / c)
    const x = Math.abs(Math.log((c * m.w) / (filas * m.h)) - Math.log(proporcion)) + 0.15 * (filas * c - n)
    if (x < nota) (mejor = c), (nota = x)
  }
  return mejor
}

/** Sentido de la lengüeta de un borde (+1: hacia la derecha/abajo, es decir, sale de la pieza de la izquierda/arriba). */
const signo = (a: number, b: number, k: number) => (((a * 7 + b * 13 + k * 5) >> 1) % 2 === 0 ? 1 : -1)
const bordeV = (fila: number, col: number) => signo(fila, col, 1) // entre (fila, col) y (fila, col+1)
const bordeH = (fila: number, col: number) => signo(fila, col, 2) // entre (fila, col) y (fila+1, col)

const SEG = 28
const redondo = (x: number) => Math.round(x * 100) / 100
/**
 * Un borde de `a` a `b`, recorrido en el sentido de las agujas del reloj (y hacia abajo). `k`: +1 la lengüeta sale de
 * la pieza (hacia afuera), -1 entra, 0 recto. Devuelve los puntos sin incluir `a`.
 */
function borde(a: Punto, b: Punto, k: number, m: Medidas): Punto[] {
  if (!k) return [b]
  const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1])
  // afuera, recorriendo en sentido horario con y hacia abajo: a la izquierda del avance
  const ox = dy, oy = -dx
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  const hh = Math.sqrt(m.r * m.r - m.n * m.n)
  const cx = mx + ox * k * hh, cy = my + oy * k * hh
  const p1: Punto = [mx - dx * m.n, my - dy * m.n]
  const p2: Punto = [mx + dx * m.n, my + dy * m.n]
  const a1 = Math.atan2(p1[1] - cy, p1[0] - cx)
  let a2 = Math.atan2(p2[1] - cy, p2[0] - cx)
  // el arco largo, el que pasa por el lado de afuera (o de adentro, si k = -1)
  const lejos = Math.atan2(oy * k, ox * k)
  const entre = (t: number) => {
    const norm = (x: number) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
    return norm(t - a1) < norm(a2 - a1)
  }
  // a2 en el sentido que pasa por «lejos»
  if (entre(lejos)) {
    while (a2 < a1) a2 += 2 * Math.PI
  } else {
    while (a2 > a1) a2 -= 2 * Math.PI
  }
  const out: Punto[] = [p1]
  for (let s = 1; s < SEG; s++) {
    const t = a1 + ((a2 - a1) * s) / SEG
    out.push([cx + m.r * Math.cos(t), cy + m.r * Math.sin(t)])
  }
  out.push(p2, b)
  return out
}

/** Las piezas de una grilla de `n` en `cols` columnas. */
export function encajar(n: number, cols: number, m: Medidas = MEDIDAS): Trazo[] {
  const hay = (f: number, c: number) => f >= 0 && c >= 0 && c < cols && f * cols + c < n
  const out: Trazo[] = []
  for (let i = 0; i < n; i++) {
    const fila = Math.floor(i / cols), col = i % cols
    const x = col * m.w, y = fila * m.h
    const lados: Lados = {
      arriba: hay(fila - 1, col) ? -bordeH(fila - 1, col) : 0,
      der: hay(fila, col + 1) ? bordeV(fila, col) : 0,
      abajo: hay(fila + 1, col) ? bordeH(fila, col) : 0,
      izq: hay(fila, col - 1) ? -bordeV(fila, col - 1) : 0,
    }
    const esq: Punto[] = [[x, y], [x + m.w, y], [x + m.w, y + m.h], [x, y + m.h]]
    const puntos: Punto[] = [
      esq[0]!,
      ...borde(esq[0]!, esq[1]!, lados.arriba, m),
      ...borde(esq[1]!, esq[2]!, lados.der, m),
      ...borde(esq[2]!, esq[3]!, lados.abajo, m),
      ...borde(esq[3]!, esq[0]!, lados.izq, m).slice(0, -1),
    ].map(([px, py]) => [redondo(px), redondo(py)] as Punto)
    const d = `M${puntos.map(([px, py]) => `${px} ${py}`).join('L')}Z`
    out.push({ i, fila, col, x, y, lados, puntos, d })
  }
  return out
}

/** Tamaño total (sin contar las lengüetas, que nunca salen del contorno porque los bordes de afuera son rectos). */
export const tamano = (n: number, cols: number, m: Medidas = MEDIDAS) => ({ ancho: Math.min(n, cols) * m.w, alto: Math.ceil(n / cols) * m.h })

/** ¿El punto está dentro del polígono? (par/impar) */
export function dentro([px, py]: Punto, pol: Punto[]): boolean {
  let si = false
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const [xi, yi] = pol[i]!, [xj, yj] = pol[j]!
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) si = !si
  }
  return si
}
/** Área con signo (positiva en sentido horario con y hacia abajo). */
export const area = (pol: Punto[]) => pol.reduce((s, [x, y], i) => { const [x2, y2] = pol[(i + 1) % pol.length]!; return s + (x * y2 - x2 * y) }, 0) / 2
