import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { Puzel } from '../src/index'
import { serveMapa } from '../src/web'

const get = (url: string, host?: string) =>
  new Promise<{ status: number; body: string }>((ok, fail) => {
    const u = new URL(url)
    const r = request({ hostname: u.hostname, port: u.port, path: u.pathname + u.search, headers: host ? { Host: host } : {} }, (res) => {
      let body = ''
      res.on('data', (c) => (body += c))
      res.on('end', () => ok({ status: res.statusCode ?? 0, body }))
    })
    r.on('error', fail)
    r.end()
  })

describe('puzel mapa --web', async () => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-web-'))
  mkdirSync(join(d, 'src/components'), { recursive: true })
  writeFileSync(join(d, 'package.json'), JSON.stringify({ name: 'demo-web', dependencies: { react: '19.0.0' } }))
  writeFileSync(join(d, 'src/components/footer.tsx'), 'export function Footer() { return <footer>pie</footer> }')
  writeFileSync(join(d, 'src/page.tsx'), `import { Hero } from './components/hero'\nexport default function P() { return <Hero title="Hola" /> }`)
  const { url, server } = await serveMapa(new Puzel(), d, { token: 'secreto-de-prueba' })
  afterAll(() => void server.close())
  const base = new URL(url)

  it('sirve la página y el tablero con el token (sin pedido: sale de analizar)', async () => {
    expect((await get(url)).body).toContain('Caja de piezas')
    const r = await get(`${base.origin}/datos.json?t=secreto-de-prueba`)
    const v = JSON.parse(r.body)
    expect(v.nombre).toBe('demo-web')
    expect(v.fuente).toBe('analisis')
    const fichas = v.tableros.flatMap((t: { fichas: { label: string; estado: string }[] }) => t.fichas)
    expect(fichas.find((f: { label: string }) => f.label.startsWith('Hero'))?.estado).toBe('falta')
    expect(fichas.find((f: { label: string }) => f.label === 'Pie de página')?.estado).toBe('a-mano')
  })
  it('rechaza sin token, con Host ajeno y rutas de miniatura raras', async () => {
    expect((await get(`${base.origin}/datos.json`)).status).toBe(401)
    expect((await get(`${base.origin}/datos.json?t=otro`)).status).toBe(401)
    expect((await get(url, 'evil.example')).status).toBe(421)
    expect((await get(`${base.origin}/thumbs/../../etc/passwd?t=secreto-de-prueba`)).status).toBe(404)
    expect((await get(`${base.origin}/thumbs/a/..%2Fb.webp?t=secreto-de-prueba`)).status).toBe(404)
  })
})
