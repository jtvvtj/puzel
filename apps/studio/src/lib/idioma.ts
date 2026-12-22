/**
 * El idioma de Puzel (español, inglés o chino simplificado). Los textos viven en data/idiomas/<idioma>/<sección>.json, una
 * clave por frase, y el español es el original: si a otro idioma le falta una clave, se muestra en español (y la prueba avisa).
 *
 *   t('ajustes.idioma.titulo')                 → «Idioma»
 *   t('comun.app.cuantas', { n: 3 })           → «3 apps»   ({n|singular|plural} elige por n === 1)
 *   const t = useT()                           → en componentes: cambia al momento cuando la persona cambia de idioma
 *
 * La primera vez sigue el idioma del sistema; si no es uno de los tres, español. Se guarda en este computador.
 * Solo cambia la pantalla de Puzel: las apps de la persona no se traducen solas.
 */
import { useCallback } from 'react'
import { create } from 'zustand'

export type Idioma = 'es' | 'en' | 'zh'
export const IDIOMAS: { id: Idioma; nombre: string }[] = [
  { id: 'es', nombre: 'Español' },
  { id: 'en', nombre: 'English' },
  { id: 'zh', nombre: '简体中文' },
]
export type Textos = Record<string, string>
export type Variables = Record<string, string | number | null | undefined>

/** Un archivo por sección y por idioma (data/idiomas/<idioma>/<sección>.json), para que varias personas o agentes trabajen a la vez sin pisarse. */
const archivos = import.meta.glob<Textos>('../../../../data/idiomas/*/*.json', { eager: true, import: 'default' })
export const TEXTOS = Object.fromEntries(
  IDIOMAS.map(({ id }) => [id, Object.assign({}, ...Object.entries(archivos).filter(([ruta]) => ruta.includes(`/idiomas/${id}/`)).map(([, x]) => x)) as Textos]),
) as Record<Idioma, Textos>

/** El idioma del sistema, si es uno de los tres. */
export function idiomaDelSistema(langs: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language]): Idioma {
  for (const l of langs) {
    const x = l.toLowerCase()
    if (x.startsWith('zh')) return 'zh'
    if (x.startsWith('en')) return 'en'
    if (x.startsWith('es')) return 'es'
  }
  return 'es'
}

/** Pone las variables: {nombre} y {n|uno|varios} (elige por n === 1). */
export function rellenar(s: string, v: Variables = {}): string {
  return s.replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (todo, k: string, uno?: string, varios?: string) => {
    if (!(k in v)) return todo
    return uno === undefined ? String(v[k]) : Number(v[k]) === 1 ? uno : (varios ?? '')
  })
}

export function traducir(idioma: Idioma, clave: string, v?: Variables, textos: Record<Idioma, Textos> = TEXTOS): string {
  return rellenar(textos[idioma]?.[clave] ?? textos.es[clave] ?? clave, v)
}

const CLAVE = 'puzel-idioma'
const guardado = (): Idioma | null => {
  try {
    const x = localStorage.getItem(CLAVE)
    return x === 'es' || x === 'en' || x === 'zh' ? x : null
  } catch {
    return null
  }
}
const marcar = (i: Idioma) => {
  if (typeof document !== 'undefined') document.documentElement.lang = i === 'zh' ? 'zh-Hans' : i
}
export const useIdioma = create<{ idioma: Idioma; poner: (i: Idioma) => void }>((set) => {
  // en las pruebas, siempre español (es el original y lo que comparan)
  const inicial = import.meta.env?.MODE === 'test' ? 'es' : (guardado() ?? idiomaDelSistema())
  marcar(inicial)
  return {
    idioma: inicial,
    poner: (idioma) => {
      set({ idioma })
      marcar(idioma)
      try {
        localStorage.setItem(CLAVE, idioma)
      } catch {}
    },
  }
})

/** Fuera de componentes (no se actualiza solo al cambiar de idioma). */
export const t = (clave: string, v?: Variables) => traducir(useIdioma.getState().idioma, clave, v)

/** Una lista en un renglón, separada como se escribe en el idioma elegido: «Chile, Perú» y «智利、秘鲁». */
export const enumerar = (xs: readonly (string | undefined)[]) => xs.join(useIdioma.getState().idioma === 'zh' ? '、' : ', ')

/**
 * Nombres fijos por clave (los de un filtro, un orden…): cada uno se busca en los textos al leerlo, así sigue al idioma
 * elegido. `nombres('x.orden', ['a', 'b'])` → { a: t('x.orden.a'), b: t('x.orden.b') }.
 */
export function nombres<K extends string>(prefijo: string, claves: readonly K[]): Readonly<Record<K, string>> {
  const x = {} as Record<K, string>
  for (const k of claves) Object.defineProperty(x, k, { enumerable: true, get: () => t(`${prefijo}.${k}`) })
  return x
}

/** El código de idioma para fechas y números (Intl, toLocaleString, localeCompare): es → 'es', en → 'en', zh → 'zh-Hans'. */
export const LOCALES: Record<Idioma, string> = { es: 'es', en: 'en', zh: 'zh-Hans' }
export const localeDe = (i: Idioma) => LOCALES[i] ?? 'es'
/** El código del idioma elegido ahora (para fechas y números). En componentes que usan useT se vuelve a dibujar solo. */
export const locale = () => localeDe(useIdioma.getState().idioma)

/** En componentes: se vuelve a dibujar al cambiar de idioma. */
export function useT() {
  const idioma = useIdioma((s) => s.idioma)
  return useCallback((clave: string, v?: Variables) => traducir(idioma, clave, v), [idioma])
}
