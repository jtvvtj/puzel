/** Dónde va cada página de un PDF, una bajo otra. Solo cuentas, sin pantalla. */
export interface Medida { ancho: number; alto: number }
export const SEPARA = 12
export const MENOR = 0.1
export const MAYOR = 5
const PASOS = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4, 5]

/** `arriba[i]`: a cuántos píxeles empieza la página i. */
export function colocar(ms: Medida[], escala: number) {
  const arriba: number[] = []
  let total = SEPARA
  let anchoMayor = 0
  for (const m of ms) {
    arriba.push(total)
    total += m.alto * escala + SEPARA
    anchoMayor = Math.max(anchoMayor, m.ancho * escala)
  }
  return { arriba, total, anchoMayor }
}
/** La página que está a esa altura: la última que ya empezó. */
export function paginaEn(arriba: number[], y: number) {
  let a = 0
  let b = arriba.length - 1
  while (a < b) {
    const m = Math.ceil((a + b) / 2)
    if (arriba[m]! <= y) a = m
    else b = m - 1
  }
  return a
}
/** La página de la que más se ve entre `top` y `top + alto`; si empatan, la primera. */
export function laQueSeVe(arriba: number[], ms: Medida[], escala: number, top: number, alto: number) {
  let mejor = paginaEn(arriba, top)
  let visto = 0
  for (let i = mejor; i < arriba.length && arriba[i]! < top + alto; i++) {
    const v = Math.min(arriba[i]! + ms[i]!.alto * escala, top + alto) - Math.max(arriba[i]!, top)
    if (v > visto + 1) [mejor, visto] = [i, v]
  }
  return mejor
}
/** El siguiente porcentaje redondo, hacia arriba o hacia abajo. */
export const paso = (escala: number, sube: boolean) => (sube ? PASOS.find((p) => p > escala + 0.005) ?? MAYOR : PASOS.findLast((p) => p < escala - 0.005) ?? MENOR)
/** Cuántos píxeles reales por cada uno de la página: nítido, sin que un solo canvas se lleve la memoria. */
export const nitidez = (ancho: number, alto: number, dpr: number) => Math.min(dpr, 2, Math.sqrt(16_000_000 / (ancho * alto)), 16_000 / Math.max(ancho, alto))
