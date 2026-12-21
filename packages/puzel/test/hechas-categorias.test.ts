import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'

// Categorías de IA y de dinero separadas, con nombres simples, y nota tranquila para la IA que corre en tu computador.
const raiz = mkdtempSync(join(tmpdir(), 'puzel-hechas-cat-'))
const fila = (r: string, x: Record<string, unknown>) => ({ id: r.replace('/', '__'), r, d: `La app ${r}`, h: null, k: 'app', p: ['web'], c: [], s: [], l: 'MIT', st: 100, sc: 60, t: 'T1', pu: '2026-12-01', sha: null, lang: 'Python', ...x })
let H: typeof import('../src/hechas')
const antes = process.env.PUZEL_TGH_ROOT
beforeAll(async () => {
  mkdirSync(join(raiz, 'data', 'apps'), { recursive: true })
  writeFileSync(join(raiz, 'data', 'apps', 'index.json'), JSON.stringify({ rows: [
    fila('a/sd-webui', { c: ['aprendizaje-automatico', 'ia-imagenes', 'ai'], l: 'AGPL-3.0', nx: ['tarjeta-grafica', 'modelos-grandes'] }),
    fila('b/chat', { c: ['apps-con-ia', 'chat', 'ai'] }),
    fila('c/presupuesto', { c: ['finanzas-personales', 'finance'] }),
    fila('d/dudosa', { c: ['por-revisar'] }),
  ] }))
  writeFileSync(join(raiz, 'data', 'apps', 'bases.json'), '{}')
  process.env.PUZEL_TGH_ROOT = raiz
  H = await import('../src/hechas')
})
afterAll(() => {
  process.env.PUZEL_TGH_ROOT = antes
  rmSync(raiz, { recursive: true, force: true })
})

it('los tipos nuevos se ven con nombres simples; «ai» suelto ya no es un tipo; lo dudoso se ve como tal', () => {
  expect(H.tiposHechas()).toEqual(expect.arrayContaining(['Apps con IA', 'Modelos de IA (entrenar y correr)', 'Imágenes y video con IA', 'Finanzas personales', 'Por revisar (tipo dudoso)']))
  expect(H.tiposHechas()).not.toContain('Con inteligencia artificial')
  expect(H.hechas('', 'Imágenes y video con IA').apps.map((a) => a.repo)).toEqual(['a/sd-webui'])
})

it('la IA en tu computador trae una nota tranquila (no un aviso que frene) y las demás no', () => {
  const a = H.hecha('a/sd-webui')!
  expect(a.notas.join(' ')).toMatch(/tarjeta gráfica y modelos de varios GB que el programa baja cuando lo usas/)
  expect(a.avisos).toEqual([])
  expect(a.permiso).toBe('compartir')
  expect(H.hecha('b/chat')!.notas).toEqual([])
})
