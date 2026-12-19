/**
 * Prueba a mano contra los servicios de verdad, con cuentas de PRUEBA: tsx test/reales.ts
 * Lee ~/.config/puzel/pruebas.env (MP_ACCESS_TOKEN, RESEND_API_KEY, CORREO_PRUEBA). Nunca muestra las claves y no corre
 * si la de Mercado Pago no es de una cuenta de prueba. La tienda es la de referencia, sin cambios.
 */
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { App, type Cliente, Servicios } from '../src/comprobar/arnes'
import { hasta } from '../src/comprobar/util'
import { armar } from './apps/probar'

process.env.PUZEL_SIN_ENCIERRO = '1'
const f = join(homedir(), '.config', 'puzel', 'pruebas.env')
const env = Object.fromEntries((existsSync(f) ? readFileSync(f, 'utf8') : '').split('\n').flatMap((l) => (/^\w+=./.test(l) ? [[l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim().replace(/^"|"$/g, '')]] : [])))
const ok = (que: string, bien: unknown, mas = '') => {
  console.log(`${bien ? '✔' : '✖'} ${que}${mas ? `: ${mas}` : ''}`)
  if (!bien) process.exitCode = 1
}

async function correo() {
  if (!env.RESEND_API_KEY || !env.CORREO_PRUEBA) return console.log('· Resend: faltan RESEND_API_KEY o CORREO_PRUEBA')
  const serv = await new Servicios().abrir()
  const app = new App(armar('tienda'), serv, {})
  // anota lo que contesta Resend, sin guardar la clave
  const respuestas: string[] = []
  const paso = createServer(async (q, r) => {
    const p: Buffer[] = []
    for await (const x of q) p.push(x as Buffer)
    const x = await fetch(`https://api.resend.com${q.url}`, { method: q.method, headers: { authorization: q.headers.authorization!, 'content-type': 'application/json', 'idempotency-key': String(q.headers['idempotency-key']) }, body: Buffer.concat(p) })
    const t = await x.text()
    respuestas.push(`${x.status} ${t.slice(0, 200)}`)
    r.writeHead(x.status, { 'content-type': 'application/json' }).end(t)
  }).listen(0, '127.0.0.1')
  await new Promise((s) => paso.once('listening', s))
  await app.iniciar({ env: { RESEND_API_KEY: env.RESEND_API_KEY, RESEND_API: `http://127.0.0.1:${(paso.address() as AddressInfo).port}`, CORREO_DESDE: 'Puzel pruebas <onboarding@resend.dev>', ADMIN_EMAIL: '', ADMIN_CLAVE: '' } })
  await app.cliente().post('/api/cuentas/registro', { email: env.CORREO_PRUEBA, clave: 'Clave-larga-y-rara-5', nombre: 'Prueba' })
  await hasta(() => respuestas.length, 15_000)
  ok('Resend aceptó el correo de confirmación', respuestas[0]?.startsWith('200'), respuestas[0]?.startsWith('200') ? 'revisa tu casilla (y spam)' : respuestas[0])
  await app.cerrar()
  await serv.cerrar()
  paso.close()
}

async function pagos() {
  if (!env.MP_ACCESS_TOKEN) return console.log('· Mercado Pago: falta MP_ACCESS_TOKEN')
  const mp = async (metodo: string, ruta: string, cuerpo?: unknown) => {
    const r = await fetch(`https://api.mercadopago.com${ruta}`, { method: metodo, headers: { authorization: `Bearer ${env.MP_ACCESS_TOKEN}`, 'content-type': 'application/json', 'x-idempotency-key': crypto.randomUUID() }, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
    return { s: r.status, j: (await r.json().catch(() => ({}))) as any }
  }
  const yo = await mp('GET', '/users/me')
  if (!env.MP_ACCESS_TOKEN.startsWith('TEST-') && !yo.j.tags?.includes('test_user')) throw new Error(`Esa clave no es de una cuenta de prueba (${yo.s}): no sigo.`)
  ok('la clave es de una cuenta de prueba', true)
  const serv = await new Servicios().abrir()
  const app = new App(armar('tienda'), serv, {})
  await app.iniciar({ env: { PAGO_URL: '', PAGO_SECRETO: '', MP_ACCESS_TOKEN: env.MP_ACCESS_TOKEN } })
  const admin = await app.admin()
  const c: Cliente = await app.cuenta('compradora')
  const { id } = (await admin.post('/api/admin/productos', { nombre: 'Café de prueba', precio: 5990, stock: 9, categoria: 'x' })).j
  const comprar = async () => {
    await c.post('/api/carrito/items', { productoId: id, cantidad: 1 })
    const r = await c.post('/api/pedidos', { direccion: { nombre: 'Ana', calle: 'Uno 1', comuna: 'Ñuñoa', region: 'RM' } })
    if (r.s !== 201) throw new Error(`crear el pedido responde ${r.s}: ${r.t}`)
    const { DatabaseSync } = await import('node:sqlite')
    const b = new DatabaseSync(`${app.datos}/datos.db`, { readOnly: true, timeout: 5000 })
    const ref = (b.prepare('SELECT id FROM base_cobros WHERE pedido = ? ORDER BY rowid DESC').get(String(r.j.id)) as { id: string }).id
    b.close()
    return { ...(r.j as { id: number; total: number; url: string }), ref }
  }
  // tarjeta de prueba de Chile; el nombre decide el resultado: APRO aprueba, OTHE rechaza
  const pagar = async (ref: string, monto: number, nombre: 'APRO' | 'OTHE') => {
    const t = await mp('POST', '/v1/card_tokens', { card_number: '5416752602582580', security_code: '123', expiration_month: 11, expiration_year: 2030, cardholder: { name: nombre, identification: { type: 'Otro', number: '123456789' } } })
    const p = await mp('POST', '/v1/payments', { transaction_amount: monto, token: t.j.id, installments: 1, payment_method_id: 'master', external_reference: ref, description: 'Prueba de Puzel', payer: { email: 'test_user_puzel@testuser.com' } })
    return { id: p.j.id as number, estado: `${p.j.status ?? p.s} ${p.j.status_detail ?? p.j.message ?? ''}` }
  }
  const estado = async (n: number) => (await c.get(`/api/pedidos/${n}`)).j.estado as string

  const a = await comprar()
  ok('cobro creado en Mercado Pago', /^https:\/\/[\w.]*mercadopago\.cl\//.test(a.url), new URL(a.url).host)
  const malo = await pagar(a.ref, a.total, 'OTHE')
  ok('tarjeta rechazada', malo.estado.startsWith('rejected'), malo.estado)
  const bueno = await pagar(a.ref, a.total, 'APRO')
  ok('tarjeta aprobada', bueno.estado.startsWith('approved'), bueno.estado)
  ok('el pedido queda pagado sin aviso, solo revisando', await hasta(async () => (await estado(a.id)) === 'pagado', 150_000))
  await admin.post(`/api/admin/pedidos/${a.id}/reembolsos`, { monto: 1000 })
  const devuelto = async (p: number) => (await mp('GET', `/v1/payments/${p}`)).j.transaction_amount_refunded as number
  ok('devolución parcial', await hasta(async () => (await devuelto(bueno.id)) === 1000, 20_000))
  console.log(`\nPara pagar tú en la página de Mercado Pago (tarjeta 5416 7526 0258 2580, 123, 11/30, nombre APRO): ${(await comprar()).url}`)
  await app.cerrar()
  await serv.cerrar()
}
for (const f of [correo, pagos]) await f().catch((e) => ok(f.name, false, e instanceof Error ? e.message : String(e)))
process.exit()
