/**
 * Cómo se muestra el nombre de una versión guardada. El motor guarda algunos siempre en español, porque los reconoce por
 * ese texto («Así empezó»); los demás quedaron en el idioma que tenía Puzel al guardarlos. Los fijos se dicen aquí en el
 * idioma elegido; lo que escribió la persona o la IA se ve tal cual.
 */
import { t } from './idioma'

const FIJOS: Record<string, string> = {
  'La copia de la original, sin IA': 'copia_original',
  'Copia en GitHub': 'copia_github',
  'Así empezó': 'asi_empezo',
  'Antes de deshacer un cambio': 'antes_deshacer',
  'Antes de volver atrás': 'antes_volver',
  'Antes de ordenar el código': 'antes_ordenar',
  Versión: 'sin_nombre',
}
export function dichoVersion(texto: string): string {
  if (Object.hasOwn(FIJOS, texto)) return t(`pantalla-barrido.version.${FIJOS[texto]}`)
  const volvi = /^Volví a: (.+)$/s.exec(texto)
  if (volvi) return t('pantalla-barrido.version.volvi', { texto: dichoVersion(volvi[1]!) })
  const copia = /^Copia de ([\w.-]+\/[\w.-]+)$/.exec(texto)
  if (copia) return t('pantalla-barrido.version.copia_de', { repo: copia[1]! })
  return texto
}
/** Las copias que se guardan justo antes de un cambio (en cualquiera de los tres idiomas). */
export const esDeAntes = (texto: string) => /^(Antes de|Before)(?![a-z])|^之前：|之前(（[^）]*）)?$/.test(texto)
