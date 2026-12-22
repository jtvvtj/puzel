import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const base = process.env.PUZEL_PRUEBAS_TMP ?? join(homedir(), '.cache', 'puzel', 'pruebas')
export const carpeta = (n: string) => (mkdirSync(base, { recursive: true }), mkdtempSync(join(base, `mis-reglas-${n}-`)))

/** Un taller con una app anotada. */
export function ponerApp(raiz: string, id: string, tipo = 'tienda', mas: object = {}) {
  const d = join(raiz, id)
  mkdirSync(join(d, '.puzel'), { recursive: true })
  mkdirSync(join(raiz, '.puzel'), { recursive: true })
  const creado = '2026-12-22T00:00:00.000Z'
  writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ id, nombre: id, creado }))
  writeFileSync(join(raiz, '.puzel', `${id}.json`), JSON.stringify({ id, nombre: id, tipo, creado, agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free', fase: 'lista', paso: 4, ahora: '', reglas: null, costo: 0, tokens: 0, cambios: [], error: '', hecha: true, aMedias: '', lento: false, ...mas }))
  return d
}

/** Una app de verdad, mínima: cuentas con cookie, administración, páginas y direcciones buenas y malas. */
export const SERVIDOR = `import { createServer } from 'node:http'
const cuentas = new Map([[process.env.ADMIN_EMAIL, { clave: process.env.ADMIN_CLAVE, admin: true }]])
const abiertas = new Map()
let n = 0
createServer(async (q, r) => {
  let c = ''
  for await (const x of q) c += x
  const b = c ? JSON.parse(c) : {}
  const yo = abiertas.get(/s=(\\w+)/.exec(q.headers.cookie ?? '')?.[1])
  const j = (s, x, h = {}) => r.writeHead(s, { 'content-type': 'application/json', ...h }).end(JSON.stringify(x))
  const p = (t, s = 200) => r.writeHead(s, { 'content-type': 'text/html; charset=utf-8' }).end('<!doctype html><title>Mi app</title><body>' + t)
  const u = new URL(q.url, 'http://x').pathname
  if (u === '/api/salud') return j(200, {})
  if (u === '/api/cuentas/registro') return cuentas.set(b.email, { clave: b.clave }), j(201, {})
  if (u === '/api/cuentas/entrar') {
    if (cuentas.get(b.email)?.clave !== b.clave) return j(401, {})
    abiertas.set('k' + ++n, cuentas.get(b.email))
    return j(200, {}, { 'set-cookie': 's=k' + n + '; Path=/; HttpOnly' })
  }
  if (u === '/api/cuentas/yo') return yo ? j(200, { ok: true }) : j(401, {})
  if (u === '/api/productos' && q.method === 'POST') return b.precio > 0 ? j(201, { id: 1 }) : j(422, { error: 'precio' })
  if (u === '/api/productos') return j(200, { productos: [{ nombre: 'Café Andino', precio: 1000 }] })
  if (u === '/api/vacio') return j(200, { productos: [] })
  if (u === '/api/ventas') return !yo ? j(401, {}) : yo.admin ? j(200, { total: 5 }) : j(403, {})
  if (u === '/api/roto') return j(500, { error: 'algo' })
  if (u === '/') return p('<h1>Café Andino</h1><p>Precio: $1.000</p><p hidden>secreto escondido</p><input placeholder="Busca algo barato">')
  if (u === '/cuenta') return yo ? p('<h1>Hola de nuevo</h1>') : r.writeHead(302, { location: '/entrar' }).end()
  if (u === '/entrar') return p('<h1>Entra con tu correo</h1>')
  if (u === '/blanco') return p('')
  if (u === '/roto') return p('se rompió', 500)
  if (u === '/con-error') return p('<h1>Algo</h1><script>throw new Error("x")</script>')
  if (u.startsWith('/api/')) return j(404, {})
  p('<h1>No encontramos esa página</h1>')
}).listen(process.env.PORT, '127.0.0.1')
`
export function ponerServidor(d: string, scripts: object = {}) {
  mkdirSync(join(d, 'servidor'), { recursive: true })
  writeFileSync(join(d, 'package.json'), JSON.stringify({ name: 'x', type: 'module', scripts: { start: 'node servidor/index.js', ...scripts } }))
  writeFileSync(join(d, 'servidor', 'index.js'), SERVIDOR)
}
