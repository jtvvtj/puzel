/**
 * Cómo se muestran a la persona las reglas (data/reglas/reglas.json) y las ideas de «lo que tienen las grandes»
 * (referencias.json) en el idioma elegido: data/idiomas/<idioma>/reglas-apps.json. Los originales quedan en español, y es lo
 * que se le manda a la IA. La pantalla tiene lo mismo en apps/studio/src/lib/textos-reglas.ts.
 */
import { t, type Idioma } from './idioma'

const buscar = (clave: string, original: string, idioma?: Idioma) => {
  const x = t(clave, undefined, idioma)
  return x === clave ? original : x
}
/** El nombre de una idea como parte de una clave: «Reseñas y puntaje» → «resenas_y_puntaje». */
export const claveIdea = (nombre: string) => nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')

export const textoRegla = (r: { n: number; regla: string }, idioma?: Idioma) => buscar(`reglas-apps.regla.${r.n}.que`, r.regla, idioma)
export const textoPrueba = (r: { n: number; prueba: string }, idioma?: Idioma) => buscar(`reglas-apps.regla.${r.n}.prueba`, r.prueba, idioma)
export const textoIdea = (nombre: string, idioma?: Idioma) => buscar(`reglas-apps.idea.${claveIdea(nombre)}`, nombre, idioma)
