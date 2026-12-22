/**
 * Las reglas y las ideas de «lo que tienen las grandes» llegan del motor en español: así las lee la IA y así se
 * reconocen. Aquí se busca cómo se muestran en el idioma elegido (data/idiomas/<idioma>/reglas-apps.json). Si una no está,
 * se ve tal como llegó. El motor tiene lo mismo en packages/puzel/src/textos-reglas.ts.
 */
type T = (clave: string) => string
const buscar = (t: T, clave: string, original: string) => {
  const x = t(clave)
  return x === clave ? original : x
}
/** El nombre de una idea como parte de una clave: «Reseñas y puntaje» → «resenas_y_puntaje». */
export const claveIdea = (nombre: string) => nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')

/** Una regla de data/reglas/reglas.json, por su número. */
export const textoRegla = (t: T, r: { n: number; regla: string }) => buscar(t, `reglas-apps.regla.${r.n}.que`, r.regla)
/** Una función de data/reglas/referencias.json, por su nombre en español. */
export const textoIdea = (t: T, nombre: string) => buscar(t, `reglas-apps.idea.${claveIdea(nombre)}`, nombre)
/** Una regla de código limpio (data/limpio/reglas.json), por su id. */
export const textoLimpio = (t: T, r: { id: string; regla: string }) => buscar(t, `reglas-apps.limpio.${r.id}.que`, r.regla)
export const temaLimpio = (t: T, r: { id: string; tema: string }) => buscar(t, `reglas-apps.limpio.${r.id}.tema`, r.tema)
