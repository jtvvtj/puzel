/** La urgencia sale del id o del grupo de la regla, no de su título: la misma falla es igual de urgente en los tres idiomas. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { traducir, type Idioma } from '@/lib/idioma'
import { hallazgos, urgenciaDe, URGENTES, type Datos } from './arbol'

const raiz = join(__dirname, '../../../../../..')
const leer = (i: Idioma, s: string) => JSON.parse(readFileSync(join(raiz, `data/idiomas/${i}/${s}.json`), 'utf8')) as Record<string, string>

/** Las reglas generales con su id y su título en cada idioma, sacadas del código que las arma. */
const generales = (() => {
  const fuera: { id: string; clave: string; seccion: string }[] = []
  for (const f of ['universales', 'terminal', 'agentes', 'bibliotecas', 'estaticas/electronica', 'estaticas/juegos', 'estaticas/inversa', 'empresa/reglas'])
    for (const m of readFileSync(join(raiz, `packages/puzel/src/perfiles/${f}.ts`), 'utf8').matchAll(/^\s*'?([A-Z][A-Z0-9-]*\d)'?: \{[^\n]*?t\('((perfiles-[a-z-]+)\.[^']+\.regla)'\)/gm)) fuera.push({ id: m[1]!, clave: m[2]!, seccion: m[3]! })
  return fuera
})()

const con = (i: Idioma, id: string, regla: string): Datos => ({
  deCarpeta: false,
  pagina: false,
  rev: null,
  lim: null,
  pru: { reglas: { cumple: 0, total: 2 }, grupos: [{ grupo: 'secretos', lista: [{ n: 30, regla: 'Las claves secretas van fuera del código', estado: 'falta', detalle: '' }] }, { grupo: 'velocidad', lista: [{ n: 85, regla: 'Imágenes en varios tamaños', estado: 'falta', detalle: '' }] }] },
  per: { arranque: {}, resultado: { cuando: '', secciones: [{ id: 'universal', titulo: '', puntaje: { cumple: 0, total: 1 }, reglas: [{ id, regla, porque: '', estado: 'falta', detalle: '', enlace: 'https://example.org' }] }] } },
}) as unknown as Datos

describe('la urgencia de un hallazgo', () => {
  it('encuentra las reglas generales en el código', () => {
    expect(generales.length).toBeGreaterThan(60)
    expect(new Set(generales.map((g) => g.id)).size).toBe(generales.length)
  })
  it('en español queda igual que cuando se decidía por el título', () => {
    const antes = generales.filter((g) => /clave|secret|falla|vulner/i.test(leer('es', g.seccion)[g.clave]!)).map((g) => g.id)
    expect([...URGENTES].sort()).toEqual(antes.sort())
  })
  it('es la misma en los tres idiomas, para todas las reglas', () => {
    for (const g of generales) {
      const u = (['es', 'en', 'zh'] as const).map((i) => {
        const h = hallazgos(con(i, g.id, leer(i, g.seccion)[g.clave]!), (k, v) => traducir(i, k, v), (x) => x)
        return urgenciaDe(h.find((x) => x.tipo === 'reglas')!)
      })
      const debe = URGENTES.has(g.id) ? 'alta' : 'media'
      expect([g.id, ...u]).toEqual([g.id, debe, debe, debe])
    }
  })
  it('una clave en el código es urgente en inglés, y las pruebas de uso van por su grupo', () => {
    for (const i of ['es', 'en', 'zh'] as const) {
      const h = hallazgos(con(i, 'UNI-01', leer(i, 'perfiles-universales')['perfiles-universales.meta.uni01.regla']!), (k, v) => traducir(i, k, v), (x) => x)
      expect(h.map((x) => [x.clave, urgenciaDe(x)])).toEqual([['p30', 'alta'], ['runiversalUNI-01', 'alta'], ['p85', 'media']])
    }
  })
  it('el título se traduce, pero el pedido a la IA sigue en español', () => {
    const h = hallazgos(con('en', 'UNI-01', 'x'), (k, v) => traducir('en', k, v), (x) => x).find((x) => x.clave === 'p30')!
    expect(h.titulo).toBe('Secret keys stay out of the code')
    expect(h.pedido).toContain('Arregla esto en mi app: Las claves secretas van fuera del código.')
  })
})
