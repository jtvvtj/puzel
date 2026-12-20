import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { servirStudio } from '../src/servidor-studio'

it('sirve las páginas solo con la llave y nada de afuera de su carpeta', async () => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-studio-'))
  mkdirSync(join(d, 'dist', 'assets'), { recursive: true })
  writeFileSync(join(d, 'dist', 'index.html'), '<p>Puzel')
  writeFileSync(join(d, 'dist', 'assets', 'a.js'), '1')
  writeFileSync(join(d, 'secreto.txt'), 'no')
  const s = await servirStudio(join(d, 'dist'))
  const pide = (r: string, llave = s.llave) => fetch(s.url + r, { headers: { 'x-puzel-llave': llave } })
  expect((await pide('/', 'otra')).status).toBe(401)
  expect(await (await pide('/mi/falta')).text()).toBe('<p>Puzel')
  expect((await pide('/assets/a.js')).headers.get('cache-control')).toContain('immutable')
  for (const r of ['/assets/no.js', '/..%2fsecreto.txt', '/%2e%2e/secreto.txt', '/%E0%A4%A']) expect((await pide(r)).status).toBe(404)
  s.server.close()
})
