import { createHmac, randomBytes } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { App, type Cliente, Servicios, tokenDe } from '../src/comprobar/arnes'
import { hasta } from '../src/comprobar/util'
import { armar } from './apps/probar'

// La tienda de referencia, sin cambiarle nada, contra un Mercado Pago y un Resend de mentira que responden como dice su
// documentación. La prueba con las cuentas de prueba reales está en test/reales.ts y se corre a mano.
const SECRETO = 'secreto-del-panel'
interface Pago { id: number; status: string; external_reference: string; transaction_amount: number; currency_id: string; devuelto: number }
let mp: Server, api: string, app: App, serv: Servicios, admin: Cliente
let pagos: Pago[] = []
let preferencias: any[] = []
let correos: any[] = []
const vistas = new Map<string, unknown>()
let cabecerasMalas = 0

beforeAll(async () => {
  process.env.PUZEL_SIN_ENCIERRO = '1'
  mp = createServer(async (q, r) => {
    const partes: Buffer[] = []
    for await (const x of q) partes.push(x as Buffer)
    const cuerpo = partes.length ? JSON.parse(Buffer.concat(partes).toString()) : null
    const u = new URL(q.url!, 'http://x')
    const json = (s: number, j: unknown) => void r.writeHead(s, { 'content-type': 'application/json' }).end(JSON.stringify(j))
    if (u.pathname === '/emails') {
      if (q.headers.authorization !== 'Bearer re_prueba') cabecerasMalas++
      const k = String(q.headers['idempotency-key'])
      if (!vistas.has(k)) (vistas.set(k, { id: k }), correos.push(cuerpo))
      return json(200, vistas.get(k))
    }
    if (q.headers.authorization !== 'Bearer APP-prueba') return (cabecerasMalas++, json(401, {}))
    if (u.pathname === '/checkout/preferences') {
      preferencias.push(cuerpo)
      return json(201, { id: 'pref', init_point: `https://mp.example/pagar/${cuerpo.external_reference}`, sandbox_init_point: 'https://sandbox.example/x' })
    }
    if (u.pathname === '/v1/payments/search') return json(200, { results: pagos.filter((p) => p.external_reference === u.searchParams.get('external_reference')) })
    const m = /^\/v1\/payments\/(\d+)(\/refunds)?$/.exec(u.pathname)
    const p = m && pagos.find((x) => x.id === Number(m[1]))
    if (!p) return json(404, { message: 'not found' })
    if (!m![2]) return json(200, p)
    const k = String(q.headers['x-idempotency-key'])
    if (!vistas.has(k)) {
      const monto = cuerpo.amount ?? p.transaction_amount - p.devuelto
      if (monto > p.transaction_amount - p.devuelto) return json(400, { message: 'amount' })
      p.devuelto += monto
      vistas.set(k, { id: vistas.size + 1, amount: monto })
    }
    return json(201, vistas.get(k))
  }).listen(0, '127.0.0.1')
  await new Promise((ok) => mp.once('listening', ok))
  api = `http://127.0.0.1:${(mp.address() as AddressInfo).port}`
  serv = await new Servicios().abrir()
  app = new App(armar('tienda'), serv, {})
  await app.iniciar({ env: { PAGO_URL: '', PAGO_SECRETO: '', MP_ACCESS_TOKEN: 'APP-prueba', MP_API: api, MP_WEBHOOK_SECRETO: SECRETO, MP_WEBHOOK_SECRETO_ANTERIOR: 'el-anterior', RESEND_API_KEY: 're_prueba', RESEND_API: api, CORREO_DESDE: 'Tienda <hola@tienda.cl>' } })
  admin = await entrarAdmin()
}, 60_000)
afterAll(async () => {
  await app?.cerrar()
  await serv?.cerrar()
  mp?.close()
  delete process.env.PUZEL_SIN_ENCIERRO
})
beforeEach(() => void (preferencias = []))

const correo = (para: string, re: RegExp) => hasta(() => correos.find((c) => c.to[0] === para && re.test(`${c.subject} ${c.text}`)))
async function entrarAdmin() {
  const c = app.cliente()
  await c.post('/api/cuentas/entrar', { email: 'admin@prueba.cl', clave: 'Clave-de-Admin-2026!' })
  const t = (await correo('admin@prueba.cl', /\b\d{6}\b/))!.text
  expect((await c.post('/api/cuentas/codigo', { codigo: /\b\d{6}\b/.exec(t)![0] })).s).toBe(200)
  return c
}
async function persona() {
  const email = `p${randomBytes(3).toString('hex')}@prueba.cl`
  const c = app.cliente()
  await c.post('/api/cuentas/registro', { email, clave: 'Clave-larga-y-rara-5', nombre: 'Ana' })
  await c.post('/api/cuentas/confirmar', { token: tokenDe((await correo(email, /token=/))!.text) })
  expect((await c.post('/api/cuentas/entrar', { email, clave: 'Clave-larga-y-rara-5' })).s).toBe(200)
  return Object.assign(c, { email })
}
async function comprar(c: Cliente) {
  const { id } = (await admin.post('/api/admin/productos', { nombre: 'Café', precio: 9990, stock: 5, categoria: 'x' })).j
  await c.post('/api/carrito/items', { productoId: id, cantidad: 1 })
  const r = await c.post('/api/pedidos', { direccion: { nombre: 'Ana', calle: 'Uno 1', comuna: 'Ñuñoa', region: 'RM' } })
  expect(r.s, r.t).toBe(201)
  return { ...(r.j as { id: number; total: number; url: string }), ref: preferencias.at(-1).external_reference as string }
}
const pagar = (ref: string, monto: number, status = 'approved', moneda = 'CLP') => {
  const p = { id: 1000 + pagos.length, status, external_reference: ref, transaction_amount: monto, currency_id: moneda, devuelto: 0 }
  pagos.push(p)
  return p
}
const avisar = (id: number, o: { secreto?: string; solicitud?: string | null; firmaDe?: number; type?: string } = {}) => {
  const ts = String(Date.now())
  const sol = o.solicitud === null ? undefined : (o.solicitud ?? 'req-1')
  const v1 = createHmac('sha256', o.secreto ?? SECRETO).update(`id:${o.firmaDe ?? id};${sol ? `request-id:${sol};` : ''}ts:${ts};`).digest('hex')
  return fetch(`${app.url}/api/pagos/aviso?source_news=webhooks&data.id=${id}&type=${o.type ?? 'payment'}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-signature': `ts=${ts},v1=${v1}`, ...(sol ? { 'x-request-id': sol } : {}) }, body: JSON.stringify({ type: 'payment', data: { id: String(id) } }) })
}
const estado = async (c: Cliente, id: number) => (await c.get(`/api/pedidos/${id}`)).j.estado as string

it('compra completa: cobro exacto, aviso firmado, pedido pagado y correo por Resend', async () => {
  const c = await persona()
  const p = await comprar(c)
  expect(p.url).toBe(`https://mp.example/pagar/${p.ref}`)
  expect(preferencias[0]).toMatchObject({ items: [{ quantity: 1, currency_id: 'CLP', unit_price: p.total }], binary_mode: true, expires: true, payment_methods: { excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }] } })
  const pago = pagar(p.ref, p.total)
  expect((await avisar(pago.id)).status).toBe(200)
  expect(await hasta(async () => (await estado(c, p.id)) === 'pagado')).toBe(true)
  expect(await correo(c.email, /pago/i)).toMatchObject({ from: 'Tienda <hola@tienda.cl>' })
  // repetido, desordenado y con la clave anterior: un solo efecto
  const antes = correos.length
  for (const o of [{}, { solicitud: 'otra' }, { secreto: 'el-anterior' }, { solicitud: null }]) expect((await avisar(pago.id, o)).status).toBe(200)
  await new Promise((ok) => setTimeout(ok, 800))
  expect(correos.length).toBe(antes)
  // devolver dos veces a la vez nunca pasa de lo pagado
  const media = Math.floor(p.total * 0.6)
  await Promise.all([1, 2].map(() => admin.post(`/api/admin/pedidos/${p.id}/reembolsos`, { monto: media })))
  expect(await hasta(() => pago.devuelto > 0)).toBe(true)
  await new Promise((ok) => setTimeout(ok, 500))
  expect(pago.devuelto).toBe(media)
}, 40_000)

it('no vale: firma mala, de otro pago, otro monto, otra moneda ni un pago ajeno', async () => {
  const c = await persona()
  const p = await comprar(c)
  const malo = pagar(p.ref, 1)
  expect((await avisar(malo.id, { secreto: 'inventado' })).status).toBe(401)
  expect((await avisar(malo.id, { firmaDe: 999 })).status).toBe(401)
  expect((await avisar(malo.id)).status).toBe(200)
  const q = await comprar(c)
  expect((await avisar(pagar(q.ref, q.total, 'approved', 'USD').id)).status).toBe(200)
  const ajeno = pagar('cs:de-otra-app', 5000)
  expect((await avisar(ajeno.id)).status).toBe(200)
  expect((await avisar(5, { type: 'merchant_order' })).status).toBe(200)
  await new Promise((ok) => setTimeout(ok, 1000))
  expect([await estado(c, p.id), await estado(c, q.id), ajeno.devuelto]).toEqual(['pendiente', 'pendiente', 0])
}, 40_000)

it('una tarjeta rechazada no mata la compra, y un segundo pago del mismo cobro se devuelve solo', async () => {
  const c = await persona()
  const p = await comprar(c)
  await avisar(pagar(p.ref, p.total, 'rejected').id)
  await new Promise((ok) => setTimeout(ok, 500))
  expect(await estado(c, p.id)).toBe('pendiente')
  const bueno = pagar(p.ref, p.total)
  await avisar(bueno.id)
  expect(await hasta(async () => (await estado(c, p.id)) === 'pagado')).toBe(true)
  const doble = pagar(p.ref, p.total)
  await avisar(doble.id)
  expect(await hasta(() => doble.devuelto === p.total)).toBe(true)
  expect(bueno.devuelto).toBe(0)
}, 40_000)

it('si el aviso se pierde, la revisión de cada minuto lo encuentra', async () => {
  const c = await persona()
  const p = await comprar(c)
  pagar(p.ref, p.total)
  expect(await hasta(async () => (await estado(c, p.id)) === 'pagado', 75_000)).toBe(true)
  expect(cabecerasMalas).toBe(0)
}, 90_000)

it('sin remitente, la app dice qué falta en vez de perder los correos', async () => {
  const a = new App(armar('tienda'), serv, {})
  await expect(a.iniciar({ env: { RESEND_API_KEY: 're_prueba', CORREO_DESDE: '' } })).rejects.toThrow('CORREO_DESDE')
  await a.cerrar()
}, 30_000)
