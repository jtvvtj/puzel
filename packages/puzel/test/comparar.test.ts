import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { comparar, formatComparacion, paginaComparacion } from '../src/comparar'
import { TIPOS } from '../src/reglas'

it('dice qué tienen las grandes y la app no, y enlaza el código real de lo que falta', async () => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-comparar-'))
  mkdirSync(join(d, '.puzel'))
  mkdirSync(join(d, 'servidor', 'base'), { recursive: true })
  writeFileSync(join(d, 'servidor', 'rutas.ts'), "app.post('/api/admin/cupones')")
  // lo de la base no cuenta como función de la app
  writeFileSync(join(d, 'servidor', 'base', 'x.ts'), 'const buscador = 1')
  const regla = (estado: string) => ({ estado, detalle: '<b>malo</b>', version: '', cumplio: false })
  writeFileSync(join(d, '.puzel', 'estado.json'), JSON.stringify({ version: 1, pedidos: ['Tienda con carrito, servidor, cuentas y pagos'], ranuras: [], archivos: {}, reglas: { 37: regla('falta'), 39: regla('cumple'), 40: regla('"><img src=x>') } }))
  const c = await comparar(d)
  expect(c.tipo).toBe('tienda')
  expect(c.tienes).toContain('Cupones')
  expect(c.faltan).toContain('Buscador de productos')
  const t = formatComparacion(c)
  expect(t).toMatch(/✖ 37\..*https:\/\/github\.com\//)
  expect(t).toContain('cumples 1, te faltan 1')
  const html = paginaComparacion(c)
  expect(html).not.toContain('<b>malo</b>')
  expect(html).not.toContain('<img src=x>')
  expect(c.reglas.find((r) => r.n === 40)?.estado).not.toContain('img')
  expect(html).toContain('SHEIN')
})
it('hay referencias para cada tipo de app', async () => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-comparar-'))
  for (const t of TIPOS) expect((await comparar(d, t === 'ia' ? 'asistente con IA' : t === 'salud' ? 'clinica' : t === 'archivos' ? 'galeria de fotos' : t === 'contenido' ? 'blog' : t === 'aprendizaje' ? 'cursos' : t).catch((e) => ({ tipo: String(e) }))).tipo).toBe(t)
})
it('OWASP: los 70 requisitos apuntan a reglas que existen, y uno falla si falla una de sus reglas', async () => {
  const { tablaOwasp, reglas } = await import('../src/reglas')
  const { readFileSync } = await import('node:fs')
  const { PUZEL_ROOT } = await import('../src/paths')
  const o = JSON.parse(readFileSync(join(PUZEL_ROOT, 'data', 'reglas', 'owasp.json'), 'utf8')) as { requisitos: { reglas: number[]; nota?: string }[] }
  const hay = new Set(reglas().map((r) => r.n))
  expect(o.requisitos).toHaveLength(70)
  expect(o.requisitos.every((r) => r.reglas.every((n) => hay.has(n)) && (r.reglas.length || r.nota))).toBe(true)
  const d = mkdtempSync(join(tmpdir(), 'puzel-owasp-'))
  mkdirSync(join(d, '.puzel'))
  const e = (estado: string) => ({ estado, detalle: '', version: '', cumplio: false })
  writeFileSync(join(d, '.puzel', 'estado.json'), JSON.stringify({ version: 1, pedidos: [], ranuras: [], archivos: {}, reglas: { 19: e('cumple'), 8: e('cumple'), 106: e('falta') } }))
  const t = tablaOwasp(d)
  expect(t).toMatch(/✔ 1\.2\.4 /)
  expect(t).toMatch(/✖ 7\.4\.2 /)
  expect(t).toMatch(/Cumple \d+ de 70/)
})
