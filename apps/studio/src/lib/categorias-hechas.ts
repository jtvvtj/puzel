/**
 * Categorías de «Apps ya hechas» por un identificador fijo (el mismo del catálogo: `programas-base`, `juegos`…), para que
 * un enlace como /hechas?cat=programas-base filtre igual en español, inglés o chino. El nombre que ve la persona sale de
 * data/idiomas (servicios-gasto.hechas.categoria.<id con _>), el mismo que usa el motor (packages/puzel/src/hechas.ts).
 */
import { TEXTOS, traducir, useIdioma, type Idioma } from './idioma'

/** El nombre de la categoría en el idioma elegido, o undefined si el identificador no es de una categoría conocida. */
export function tipoDeCategoria(cat: string, idioma: Idioma = useIdioma.getState().idioma): string | undefined {
  if (!/^[a-z0-9-]{1,40}$/.test(cat)) return undefined
  const clave = `servicios-gasto.hechas.categoria.${cat.replace(/-/g, '_')}`
  return Object.hasOwn(TEXTOS.es, clave) ? traducir(idioma, clave) : undefined
}
