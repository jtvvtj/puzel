import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { enumerar, idiomaDelSistema, locale, localeDe, rellenar, traducir, useIdioma, type Idioma, type Textos } from './idioma'

const carpeta = join(__dirname, '../../../../data/idiomas')
const secciones = (i: Idioma) => readdirSync(join(carpeta, i)).filter((f) => f.endsWith('.json')).sort()
const leer = (i: Idioma) => Object.assign({}, ...secciones(i).map((f) => JSON.parse(readFileSync(join(carpeta, i, f), 'utf8')))) as Textos
const es = leer('es')
const variables = (s: string) => [...s.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort()

describe('idiomas', () => {
  it('los tres idiomas tienen las mismas secciones, y ninguna clave está en dos secciones', () => {
    expect(readdirSync(carpeta).sort()).toEqual(['en', 'es', 'zh'])
    expect(secciones('en')).toEqual(secciones('es'))
    expect(secciones('zh')).toEqual(secciones('es'))
    const vistas = new Map<string, string>()
    for (const f of secciones('es')) for (const k of Object.keys(JSON.parse(readFileSync(join(carpeta, 'es', f), 'utf8')))) {
      expect([k, vistas.get(k)]).toEqual([k, undefined])
      vistas.set(k, f)
    }
  })
  for (const i of ['en', 'zh'] as const) {
    it(`${i}: tiene todas las claves del español, ninguna de más, y las mismas variables`, () => {
      const x = leer(i)
      expect(Object.keys(x).filter((k) => !(k in es))).toEqual([])
      expect(Object.keys(es).filter((k) => !(k in x))).toEqual([])
      for (const k of Object.keys(es)) expect([k, [...new Set(variables(x[k]!))]]).toEqual([k, [...new Set(variables(es[k]!))]])
    })
  }
  it('rellena variables y elige singular o plural', () => {
    expect(rellenar('{n} {n|app|apps}', { n: 1 })).toBe('1 app')
    expect(rellenar('{n} {n|app|apps}', { n: 3 })).toBe('3 apps')
    expect(rellenar('Hola, {nombre}', { nombre: 'X1' })).toBe('Hola, X1')
    expect(rellenar('Sin {nada}')).toBe('Sin {nada}')
  })
  it('si falta en un idioma usa el español, y si falta en todos muestra la clave', () => {
    const textos = { es: { a: 'Hola' }, en: {}, zh: {} }
    expect(traducir('en', 'a', undefined, textos)).toBe('Hola')
    expect(traducir('zh', 'b', undefined, textos)).toBe('b')
  })
  it('parte en el idioma del sistema; si no es uno de los tres, en español', () => {
    expect(idiomaDelSistema(['zh-CN'])).toBe('zh')
    expect(idiomaDelSistema(['en-US', 'es'])).toBe('en')
    expect(idiomaDelSistema(['fr-FR', 'es-CL'])).toBe('es')
    expect(idiomaDelSistema(['de-DE'])).toBe('es')
  })
})

describe('fechas y números en el idioma elegido', () => {
  it('cada idioma tiene su código para Intl, y locale() sigue al idioma elegido', () => {
    expect([localeDe('es'), localeDe('en'), localeDe('zh')]).toEqual(['es', 'en', 'zh-Hans'])
    const antes = useIdioma.getState().idioma
    useIdioma.getState().poner('zh')
    expect(locale()).toBe('zh-Hans')
    expect(new Intl.DateTimeFormat(locale(), { month: 'long', timeZone: 'UTC' }).format(new Date('2026-03-05T12:00:00Z'))).toBe('三月')
    useIdioma.getState().poner('en')
    expect(new Intl.DateTimeFormat(locale(), { month: 'long', timeZone: 'UTC' }).format(new Date('2026-03-05T12:00:00Z'))).toBe('March')
    useIdioma.getState().poner(antes)
  })
  it('la pantalla no deja fechas ni números fijos en español', () => {
    const src = join(__dirname, '..')
    const fijo = /(Intl\.(DateTimeFormat|NumberFormat|RelativeTimeFormat)|toLocale(Date|Time)?String|localeCompare)\([^)]*['"]es(-[A-Z]+)?['"]/
    const malos: string[] = []
    const recorrer = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const r = join(d, e.name)
        if (e.isDirectory()) recorrer(r)
        else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) readFileSync(r, 'utf8').split('\n').forEach((l, i) => fijo.test(l) && malos.push(`${r.slice(src.length + 1)}:${i + 1}`))
      }
    }
    recorrer(src)
    expect(malos).toEqual([])
  })
})

describe('las listas en un renglón', () => {
  it('se separan como en cada idioma', () => {
    const antes = useIdioma.getState().idioma
    expect(enumerar(['Chile', 'Perú'])).toBe('Chile, Perú')
    useIdioma.getState().poner('zh')
    expect(enumerar(['智利', '秘鲁'])).toBe('智利、秘鲁')
    useIdioma.getState().poner(antes)
  })
})
