import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { idiomaActual, localeDe, ponerIdioma, rellenar, t, textosDe } from '../src/idioma'

it('junta las secciones de cada idioma', () => {
  const d = mkdtempSync(join(tmpdir(), 'idiomas-'))
  mkdirSync(join(d, 'en'))
  writeFileSync(join(d, 'en', 'a.json'), '{"x.a":"A"}')
  writeFileSync(join(d, 'en', 'b.json'), '{"x.b":"B"}')
  expect(textosDe('en', d)).toEqual({ 'x.a': 'A', 'x.b': 'B' })
})
it('recuerda el idioma que manda la pantalla y no acepta otros', () => {
  ponerIdioma('zh')
  expect(idiomaActual()).toBe('zh')
  ponerIdioma('fr')
  expect(idiomaActual()).toBe('zh')
  ponerIdioma('es')
})
it('rellena variables, y una clave que no existe se muestra tal cual', () => {
  expect(rellenar('{n} {n|página|páginas}', { n: 2 })).toBe('2 páginas')
  expect(t('no.existe.nunca')).toBe('no.existe.nunca')
  expect(t('comun.app.cuantas', { n: 1 }, 'en')).toBe('1 app')
})

it('el código para fechas y números sigue al idioma del motor', () => {
  const antes = idiomaActual()
  expect([localeDe('es'), localeDe('en'), localeDe('zh')]).toEqual(['es', 'en', 'zh-Hans'])
  ponerIdioma('zh')
  expect(localeDe()).toBe('zh-Hans')
  ponerIdioma(antes)
})
