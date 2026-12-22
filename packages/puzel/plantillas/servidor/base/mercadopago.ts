/**
 * Mercado Pago de verdad (Checkout Pro), sin cambiar tus rutas: con MP_ACCESS_TOKEN definido, lo que pides a PAGO_URL
 * (`/cobros`, `/reembolsos`) y los avisos que llegan a tu ruta de pagos los atiende este archivo.
 *
 * - El aviso solo despierta: el estado y el monto se le preguntan siempre a Mercado Pago. Si un aviso se pierde, una
 *   revisión cada minuto lo encuentra.
 * - Un intento rechazado no cierra el cobro (la persona puede probar con otra tarjeta); se da por rechazado al vencer.
 * - Si alguien paga dos veces el mismo cobro, el segundo pago se devuelve solo.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Context } from 'hono'
import { z } from 'zod'
import { alTrabajar, cada, encolar } from './cola.ts'
import { config } from './config.ts'
import { correr, migrar, todos, transaccion, uno } from './db.ts'
import { ErrorApp } from './errores.ts'
import { conectar, ErrorExterno, llamar, type Pedido } from './externo.ts'
import { guardarAviso, recibirCon } from './idempotencia.ts'
import { registro } from './registro.ts'

const TOKEN = process.env.MP_ACCESS_TOKEN?.trim() ?? ''
const API = process.env.MP_API?.trim() || 'https://api.mercadopago.com'
const MINUTOS = 30
const AUTOR = { authorization: `Bearer ${TOKEN}` }

const Pago = z.object({ id: z.union([z.number(), z.string()]).transform(String), status: z.string(), external_reference: z.string().nullish(), transaction_amount: z.number(), currency_id: z.string(), date_last_updated: z.string().nullish() })
interface Cobro { id: string; pedido: string; monto: number; moneda: string; url: string | null; pago: string | null; vence: number; cerrado: number }
const cobro = (id: string) => uno<Cobro>('SELECT * FROM base_cobros WHERE id = ?', id)

async function crear(cuerpo: unknown, llave: string | undefined) {
  const d = z.object({ pedidoId: z.union([z.string(), z.number()]).transform(String), monto: z.int().positive(), moneda: z.string().length(3).default('CLP') }).parse(cuerpo)
  // la misma llave devuelve el mismo cobro, también después de una caída a la mitad
  const k = llave ?? randomBytes(16).toString('hex')
  correr('INSERT INTO base_cobros (id, llave, pedido, monto, moneda, vence) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (llave) DO NOTHING', `mp_${randomBytes(16).toString('hex')}`, k, d.pedidoId, d.monto, d.moneda, Date.now() + MINUTOS * 60_000)
  const c = uno<Cobro>('SELECT * FROM base_cobros WHERE llave = ?', k)!
  if (c.monto !== d.monto || c.pedido !== d.pedidoId) throw new ErrorExterno('esa llave ya se usó para otro cobro')
  if (c.url) return { id: c.id, url: c.url, estado: 'pendiente' }
  // a la página que dice cómo le fue, con su número de pedido (la página le pregunta el estado al servidor)
  const volver = (estado: string) => {
    const u = new URL(process.env.MP_VOLVER ?? '/pago', config.url)
    u.searchParams.set('pedido', d.pedidoId)
    u.searchParams.set('estado', estado)
    return u.href
  }
  const https = config.url.startsWith('https:')
  const p = await llamar(`${API}/checkout/preferences`, z.object({ init_point: z.url(), sandbox_init_point: z.url().nullish() }), {
    llave: c.id,
    plazo: 10_000,
    cabeceras: { ...AUTOR, 'x-idempotency-key': c.id },
    cuerpo: {
      items: [{ id: c.pedido, title: `Pedido ${c.pedido}`, quantity: 1, currency_id: c.moneda, unit_price: c.monto }],
      external_reference: c.id,
      back_urls: { success: volver('pagado'), failure: volver('rechazado'), pending: volver('pendiente') },
      // Mercado Pago solo vuelve solo y avisa a direcciones https
      ...(https ? { auto_return: 'approved', notification_url: `${config.url}/api/pagos/aviso?source_news=webhooks` } : {}),
      // aprobado o rechazado en el momento: sin pagos en efectivo que se aprueban cuando el stock ya se soltó
      binary_mode: true,
      payment_methods: { excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }] },
      expires: true,
      expiration_date_to: new Date(c.vence).toISOString().replace('Z', '+00:00'),
    },
  })
  // Mercado Pago ya no marca las claves de prueba con «TEST-» (también empiezan con APP_USR): el ambiente se dice en
  // MP_AMBIENTE («prueba» o «produccion»). Sin decirlo, se sigue como antes, para no mandar a la página de prueba una
  // tienda que ya cobra de verdad.
  const prueba = process.env.MP_AMBIENTE ? process.env.MP_AMBIENTE !== 'produccion' : TOKEN.startsWith('TEST-')
  const url = prueba && p.sandbox_init_point ? p.sandbox_init_point : p.init_point
  correr('UPDATE base_cobros SET url = ? WHERE id = ?', url, c.id)
  return { id: c.id, url, estado: 'pendiente' }
}

const avisar = (c: Cobro, tipo: string, marca: string, monto: number, creado = new Date().toISOString()) => guardarAviso({ id: `mp:${marca}:${tipo}`, tipo, cobroId: c.id, pedidoId: c.pedido, monto, creado })
/** Lo que dice Mercado Pago de un pago, llevado a la app. Repetirlo no hace nada. */
function aplicar(p: z.infer<typeof Pago>) {
  const c = p.external_reference ? cobro(p.external_reference) : undefined
  // de otra tienda o de otra app de la misma cuenta: no es nuestro, no se toca
  if (!c) return registro.aviso('pago_ajeno', { pago: p.id })
  if (p.currency_id !== c.moneda) return registro.error('pago_en_otra_moneda', { pago: p.id, cobro: c.id })
  transaccion(() => {
    if (p.status === 'approved' && p.transaction_amount !== c.monto) {
      // no salda el cobro: la app recibe el aviso con lo que se pagó de verdad y queda para revisar
      registro.error('pago_con_otro_monto', { pago: p.id, cobro: c.id })
      avisar(c, 'pago.aprobado', p.id, p.transaction_amount)
    } else if (p.status === 'approved') {
      if (correr('UPDATE base_cobros SET pago = ? WHERE id = ? AND pago IS NULL', p.id, c.id).cambios || c.pago === p.id) avisar(c, 'pago.aprobado', p.id, p.transaction_amount, p.date_last_updated ?? undefined)
      else encolar('mp_devolver_doble', { pago: p.id }, { clave: `mp-doble:${p.id}` })
    } else if (p.status === 'charged_back') avisar(c, 'pago.contracargo', p.id, p.transaction_amount)
    return undefined
  })
}
async function buscar(c: Cobro) {
  const r = await llamar(`${API}/v1/payments/search?external_reference=${c.id}&sort=date_created&criteria=asc&limit=30`, z.object({ results: z.array(Pago) }), { cabeceras: AUTOR, plazo: 10_000 })
  for (const p of r.results) aplicar(p)
  return cobro(c.id)!
}
async function estado(id: string) {
  let c = cobro(id)
  if (!c) throw new ErrorExterno('ese cobro no existe', 404)
  if (!c.pago) c = await buscar(c)
  return { id, url: c.url ?? '', estado: c.pago ? 'aprobado' : c.vence < Date.now() ? 'rechazado' : 'pendiente' }
}
async function devolver(cuerpo: unknown, llave: string | undefined) {
  const d = z.object({ cobroId: z.string(), monto: z.int().positive() }).parse(cuerpo)
  const c = cobro(d.cobroId)
  const pago = c && (c.pago ?? (await buscar(c)).pago)
  if (!c || !pago) throw new ErrorExterno('no hay un pago que devolver', 409)
  const k = createHash('sha256').update(`${c.id}:${llave ?? randomBytes(16).toString('hex')}`).digest('hex')
  const r = await llamar(`${API}/v1/payments/${pago}/refunds`, z.object({ id: z.union([z.number(), z.string()]).transform(String) }), { cuerpo: { amount: d.monto }, llave: k, plazo: 10_000, cabeceras: { ...AUTOR, 'x-idempotency-key': k } })
  return { id: r.id, cobroId: c.id, monto: d.monto }
}

/** Firma de Mercado Pago: HMAC de `id:…;request-id:…;ts:…;`. Acepta también la clave anterior mientras la cambias. */
export function firmaBuena(firma: string, dataId: string, solicitud: string | undefined, secretos: string[]): boolean {
  const partes = new Map(firma.split(',').map((x) => x.trim().split('=', 2) as [string, string]))
  const [ts, v1] = [partes.get('ts'), Buffer.from(partes.get('v1') ?? '', 'hex')]
  if (!ts || !dataId || v1.length !== 32) return false
  const texto = `id:${dataId.toLowerCase()};${solicitud ? `request-id:${solicitud};` : ''}ts:${ts};`
  return secretos.some((s) => timingSafeEqual(createHmac('sha256', s).update(texto).digest(), v1))
}
async function recibir(c: Context) {
  const id = c.req.query('data.id') ?? ''
  // formato antiguo, sin firma: no se usa; la revisión de cada minuto encuentra el pago igual
  if ((c.req.query('type') ?? '') !== 'payment' || !/^\d{1,20}$/.test(id)) return c.json({ recibido: true })
  const secretos = [process.env.MP_WEBHOOK_SECRETO, process.env.MP_WEBHOOK_SECRETO_ANTERIOR].map((x) => x?.trim() ?? '').filter(Boolean)
  if (!secretos.length) registro.error('falta_MP_WEBHOOK_SECRETO')
  const firma = c.req.header('x-signature') ?? ''
  if (!firmaBuena(firma, id, c.req.header('x-request-id'), secretos)) throw new ErrorApp(401, 'firma_invalida', 'Firma inválida.')
  encolar('mp_pago', { id }, { clave: `mp-pago:${createHash('sha256').update(`${id}:${firma}`).digest('hex')}` })
  return c.json({ recibido: true })
}

if (TOKEN) {
  migrar(
    'base_mercadopago',
    `CREATE TABLE base_cobros (id TEXT PRIMARY KEY, llave TEXT NOT NULL UNIQUE, pedido TEXT NOT NULL, monto INTEGER NOT NULL CHECK (monto > 0), moneda TEXT NOT NULL, url TEXT, pago TEXT UNIQUE, vence INTEGER NOT NULL, cerrado INTEGER NOT NULL DEFAULT 0);
     CREATE INDEX cobros_abiertos ON base_cobros (vence) WHERE pago IS NULL AND cerrado = 0;`,
  )
  conectar(process.env.PAGO_URL!, async (ruta: string, o: Pedido) => {
    const [, que, id] = ruta.split('/')
    if (que === 'cobros' && !id && o.cuerpo !== undefined) return crear(o.cuerpo, o.llave)
    if (que === 'cobros' && id) return estado(decodeURIComponent(id))
    if (que === 'reembolsos') return devolver(o.cuerpo, o.llave)
    throw new ErrorExterno(`Mercado Pago no tiene ${ruta}`, 404)
  })
  recibirCon(recibir)
  alTrabajar('mp_pago', async ({ id }: { id: string }) => {
    try {
      aplicar(await llamar(`${API}/v1/payments/${id}`, Pago, { cabeceras: AUTOR, plazo: 10_000 }))
    } catch (e) {
      if ((e as ErrorExterno).estado !== 404) throw e
    }
  })
  alTrabajar('mp_devolver_doble', async ({ pago }: { pago: string }) => {
    await llamar(`${API}/v1/payments/${pago}/refunds`, z.unknown(), { cuerpo: {}, llave: `doble-${pago}`, plazo: 10_000, cabeceras: { ...AUTOR, 'x-idempotency-key': `doble-${pago}` } })
    registro.aviso('pago_doble_devuelto', { pago })
  })
  cada(60, 'mp_revisar', async () => {
    for (const c of todos<Cobro>('SELECT * FROM base_cobros WHERE pago IS NULL AND cerrado = 0 AND url IS NOT NULL ORDER BY vence LIMIT 30')) {
      const ahora = await buscar(c).catch(() => null)
      if (!ahora || ahora.pago || c.vence > Date.now() - 120_000) continue
      transaccion(() => {
        if (correr('UPDATE base_cobros SET cerrado = 1 WHERE id = ? AND pago IS NULL AND cerrado = 0', c.id).cambios) avisar(c, 'pago.rechazado', c.id, c.monto)
      })
    }
  })
  if (!process.env.MP_WEBHOOK_SECRETO) registro.aviso('falta_MP_WEBHOOK_SECRETO', { porque: 'Los avisos de Mercado Pago se rechazan; los pagos se confirman igual, hasta un minuto después.' })
  if (!config.url.startsWith('https:')) registro.aviso('mercadopago_sin_https', { porque: 'Mercado Pago no avisa a esta dirección: los pagos se confirman revisando cada minuto.' })
}
