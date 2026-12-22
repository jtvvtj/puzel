/**
 * Los bloques básicos del lienzo (packages/exporter) traen sus nombres en español, y así se guardan y se buscan. Aquí se
 * muestran en el idioma elegido: data/idiomas/<idioma>/lienzo-bloques.json. Los que no están («16 px», «H1») se ven igual.
 */
import { t } from '@/lib/idioma'

export function textoBloque(original: string): string {
  const clave = `lienzo-bloques.${original.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')}`
  const x = t(clave)
  return x === clave ? original : x
}
