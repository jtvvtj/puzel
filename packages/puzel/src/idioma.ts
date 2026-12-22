/**
 * El idioma de los mensajes del motor (diagnóstico, presupuesto, avisos, reglas). Los mismos textos que la pantalla:
 * data/idiomas/<idioma>/<sección>.json, con el español como original (si falta una clave en otro idioma, va en español).
 * La pantalla manda su idioma en cada pedido (cabecera x-puzel-idioma) y el motor lo recuerda para lo que escriba después,
 * también para los trabajos que siguen en segundo plano. Guía: docs/idiomas.md.
 *
 *   t('diagnostico.portada')                 t('diagnostico.paginas', { vistas: 8, total: 9 })
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PUZEL_ROOT } from './paths'

export type Idioma = 'es' | 'en' | 'zh'
export type Variables = Record<string, string | number | null | undefined>
const IDIOMAS: Idioma[] = ['es', 'en', 'zh']
export const esIdioma = (x: unknown): x is Idioma => typeof x === 'string' && (IDIOMAS as string[]).includes(x)

let actual: Idioma = 'es'
export const idiomaActual = () => actual
export function ponerIdioma(x: unknown) {
  if (esIdioma(x)) actual = x
}

/** El código de idioma para fechas y números: es → 'es', en → 'en', zh → 'zh-Hans'. Sin argumento, el idioma actual. */
export const localeDe = (i: Idioma = actual) => ({ es: 'es', en: 'en', zh: 'zh-Hans' })[i] ?? 'es'

/** Los textos van con Puzel: en la raíz de datos (PUZEL_ROOT) o, si ahí no están (pruebas con otra raíz), junto a este código. */
const CARPETA = [join(PUZEL_ROOT, 'data', 'idiomas'), join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'idiomas')].find((d) => existsSync(join(d, 'es'))) ?? join(PUZEL_ROOT, 'data', 'idiomas')
const cache = new Map<Idioma, Record<string, string>>()
/** Junta todos los archivos de un idioma. `carpeta` solo para pruebas. */
export function textosDe(i: Idioma, carpeta = CARPETA): Record<string, string> {
  const ya = carpeta === CARPETA ? cache.get(i) : undefined
  if (ya) return ya
  const d = join(carpeta, i)
  const x: Record<string, string> = {}
  if (existsSync(d)) for (const f of readdirSync(d).filter((f) => f.endsWith('.json')).sort()) Object.assign(x, JSON.parse(readFileSync(join(d, f), 'utf8')))
  if (carpeta === CARPETA) cache.set(i, x)
  return x
}

/** Pone las variables: {nombre} y {n|uno|varios} (elige por n === 1). Igual que apps/studio/src/lib/idioma.ts. */
export function rellenar(s: string, v: Variables = {}): string {
  return s.replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (todo, k: string, uno?: string, varios?: string) => {
    if (!(k in v)) return todo
    return uno === undefined ? String(v[k]) : Number(v[k]) === 1 ? uno : (varios ?? '')
  })
}

export function t(clave: string, v?: Variables, idioma: Idioma = actual): string {
  return rellenar(textosDe(idioma)[clave] ?? textosDe('es')[clave] ?? clave, v)
}
