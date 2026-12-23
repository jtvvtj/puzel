/** El puente a la IA del computador, con el ayudante de verdad y sin wsl.exe en medio: los dos lados corren aquí. */
import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { createServer, request, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { PuenteIa } from '../src/puente-ia'

const AYUDANTE = join(import.meta.dirname, '../../../packages/puzel/comprobar/puente-ia.mjs')
const cerrar: (() => void)[] = []
afterEach(() => cerrar.splice(0).forEach((f) => f()))

async function ia(contesta: Parameters<typeof createServer>[1]): Promise<{ s: Server; puerto: number }> {
  const s = createServer(contesta as never).listen(0, '127.0.0.1')
  await new Promise((ok) => s.once('listening', ok))
  cerrar.push(() => (s.close(), s.closeAllConnections()))
  return { s, puerto: (s.address() as AddressInfo).port }
}
async function puente(o: { latido?: number } = {}) {
  const carpeta = mkdtempSync(join(tmpdir(), 'puzel-puente-'))
  const llaves: string[] = []
  const p = new PuenteIa({ comando: () => [process.execPath, [AYUDANTE]], carpeta: () => carpeta, avisa: async (l) => llaves.push(l), esperas: [100], ...o })
  cerrar.push(() => (p.apaga(), rmSync(carpeta, { recursive: true, force: true })))
  p.enciende()
  await vi.waitFor(() => expect(llaves[0]).toBeTruthy(), { timeout: 10_000 })
  const sock = join(carpeta, '.puzel', 'ia-local', 'puente.sock')
  const pide = (destino: string, path: string, x: { method?: string; llave?: string; cuerpo?: string | Buffer; clave?: string } = {}) =>
    new Promise<{ estado: number; texto: string; trozos: number }>((ok, no) => {
      const q = request({ socketPath: sock, path, method: x.method ?? 'POST', headers: { 'x-puzel-llave': x.llave ?? llaves.at(-1)!, 'x-puzel-destino': destino, ...(x.clave ? { authorization: x.clave } : {}) } }, (a) => {
        let [t, trozos] = ['', 0]
        a.on('data', (y) => ((t += y), trozos++)).on('end', () => ok({ estado: a.statusCode!, texto: t, trozos })).on('error', no)
      })
      q.on('error', no).end(x.cuerpo ?? '')
    })
  return { p, sock, llaves, pide }
}

it('lleva los pedidos de a varios, por trozos y con la clave; sin llave, a otra parte o a otra ruta, no', async () => {
  const llego: string[] = []
  const { puerto } = await ia(async (q, r) => {
    let n = 0
    for await (const x of q) n += (x as Buffer).length
    llego.push(`${q.method} ${q.url} ${q.headers.authorization ?? ''}`)
    if (q.url === '/v1/models') return void r.writeHead(307, { location: 'http://127.0.0.1:1/' }).end()
    r.writeHead(200, { 'content-type': 'text/event-stream' })
    for (let i = 0; i < 3; i++) (r.write(`${i}:${n} `), await new Promise((ok) => setTimeout(ok, 80)))
    r.end()
  })
  const { sock, pide } = await puente()
  const d = `127.0.0.1:${puerto}`
  expect(statSync(sock).mode & 0o777).toBe(0o600)
  const rs = await Promise.all([1, 2, 3].map((i) => pide(d, '/v1/chat/completions', { cuerpo: Buffer.alloc(3_000_000 * i), clave: 'Bearer x' })))
  expect(rs.map((r) => [r.estado, r.texto, r.trozos >= 3])).toEqual([1, 2, 3].map((i) => [200, `0:${3_000_000 * i} 1:${3_000_000 * i} 2:${3_000_000 * i} `, true]))
  expect(llego).toEqual(Array(3).fill('POST /v1/chat/completions Bearer x'))
  // una redirección se entrega como lo que es, sin seguirla
  expect((await pide(d, '/v1/models', { method: 'GET' })).estado).toBe(307)
  llego.length = 0
  expect((await pide(d, '/v1/chat/completions', { llave: 'x'.repeat(43) })).estado).toBe(401)
  expect((await pide(d, '/v1/chat/completions', { llave: '' })).estado).toBe(401)
  for (const [m, x] of [['POST', '/api/pull'], ['DELETE', '/api/delete'], ['POST', '/v1/chat/completions?x'], ['GET', '/']] as const) expect((await pide(d, x, { method: m })).estado).toBe(403)
  for (const x of [`192.168.1.1:80`, `localhost.malo.com:80`, '127.0.0.1', '']) expect((await pide(x, '/v1/chat/completions')).estado).toBe(403)
  expect(llego).toEqual([])
  // nadie escucha ahí
  expect((await pide('127.0.0.1:1', '/v1/chat/completions')).estado).toBe(502)
})

it('una respuesta cortada a la mitad no se hace pasar por entera', async () => {
  const { puerto } = await ia((_q, r) => (r.writeHead(200), r.write('media'), void setTimeout(() => r.destroy(), 100)))
  const { pide } = await puente()
  await expect(pide(`127.0.0.1:${puerto}`, '/v1/chat/completions')).rejects.toThrow()
})

it('si se corta vuelve solo, con otra llave; al apagarlo no vuelve y no deja nada', async () => {
  const { puerto } = await ia((_q, r) => r.end('hola'))
  const { p, sock, llaves, pide } = await puente({ latido: 200 })
  const primera = llaves[0]!
  ;(p as unknown as { h: { kill: (s: string) => void } }).h.kill('SIGKILL')
  await vi.waitFor(() => expect(llaves.length).toBeGreaterThanOrEqual(3), { timeout: 10_000 })
  expect(llaves[1]).toBe('')
  expect(llaves[2]).not.toBe(primera)
  expect((await pide(`127.0.0.1:${puerto}`, '/v1/chat/completions', { llave: primera })).estado).toBe(401)
  expect(await pide(`127.0.0.1:${puerto}`, '/v1/chat/completions')).toMatchObject({ estado: 200, texto: 'hola' })
  // colgado sin cerrarse, como al suspender el computador: deja de contestar y se cambia por otro
  ;(p as unknown as { h: { kill: (s: string) => void } }).h.kill('SIGSTOP')
  await vi.waitFor(() => expect(llaves.length).toBeGreaterThanOrEqual(5), { timeout: 10_000 })
  await vi.waitFor(async () => expect((await pide(`127.0.0.1:${puerto}`, '/v1/chat/completions')).estado).toBe(200))
  const van = llaves.length
  p.apaga()
  expect(p.andando).toBe(false)
  await vi.waitFor(() => expect(() => statSync(sock)).toThrow(), { timeout: 5_000 })
  await new Promise((ok) => setTimeout(ok, 400))
  expect(llaves.length).toBe(van)
}, 30_000)
