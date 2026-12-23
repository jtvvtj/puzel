/** Lee un CSV. Para al llegar al tope de filas: del resto solo mira si hay algo. */
import { COLUMNAS, FILAS, type Hoja } from './excel'

/** La coma va al final: con «1,5;2,5» también calza, pero ahí es de los decimales. */
const SEPARADORES = ['\t', ';', '|', ',']

export function leerCsv(texto: string): Hoja[] {
  let i = texto.charCodeAt(0) === 0xfeff ? 1 : 0
  // Excel a veces anota el separador en el primer renglón: «sep=;»
  const dicho = /^sep=([^\r\n])(?:\r\n|\r|\n|$)/i.exec(texto.slice(i, i + 8))
  if (dicho) i += dicho[0].length
  const sep = dicho?.[1] ?? separador(texto.slice(i, i + 65_536))
  const filas: string[][] = []
  let masColumnas = false
  while (i < texto.length && filas.length < FILAS) {
    const fila: string[] = []
    for (;;) {
      let v = ''
      if (texto[i] === '"') {
        for (i++; ; i++) {
          const j = texto.indexOf('"', i)
          v += texto.slice(i, j < 0 ? undefined : j)
          i = j < 0 ? texto.length : j + 1
          if (texto[i] !== '"') break
          v += '"'
        }
      }
      const k = i
      while (i < texto.length && texto[i] !== sep && texto[i] !== '\n' && texto[i] !== '\r') i++
      v += texto.slice(k, i)
      if (fila.length < COLUMNAS) fila.push(v)
      else if (v) masColumnas = true
      if (texto[i] !== sep) break
      i++
    }
    filas.push(fila)
    if (texto[i] === '\r') i++
    if (texto[i] === '\n') i++
  }
  const resto = /\S/g
  resto.lastIndex = i
  return [{ nombre: '', filas, masFilas: resto.test(texto), masColumnas }]
}

/** El que aparece las mismas veces en los primeros renglones; si ninguno, el que más se repite en el primero. */
function separador(muestra: string) {
  const cuentas: number[][] = [SEPARADORES.map(() => 0)]
  let comillas = false
  for (const x of muestra) {
    if (x === '"') comillas = !comillas
    if (comillas) continue
    if (x === '\n' || x === '\r') {
      if (cuentas.at(-1)!.some(Boolean) && cuentas.push(SEPARADORES.map(() => 0)) > 10) break
    } else if (SEPARADORES.includes(x)) cuentas.at(-1)![SEPARADORES.indexOf(x)]!++
  }
  // el último renglón puede haber quedado a medias
  const enteros = cuentas.length > 1 ? cuentas.slice(0, -1) : cuentas
  const primero = enteros[0]!
  const parejo = SEPARADORES.find((_, s) => primero[s] && enteros.every((c) => c[s] === primero[s]))
  return parejo ?? SEPARADORES[primero.indexOf(Math.max(...primero))]!
}
