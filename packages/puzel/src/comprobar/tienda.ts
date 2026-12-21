/** Comprobaciones de una tienda: pagos, stock, carrito y pedidos. Cada una usa la app como lo haría un comprador. */
import { t } from '../idioma'
import { randomUUID } from 'node:crypto'
import { CLAVE, Falta, esperar, exige, previo, type App, type Cliente, type Cobro, type Ctx, type Respuesta, type Servicios, type Sonda } from './arnes'
import { codigoDe } from './codigo'

export const DIRECCION = { nombre: 'Ana Soto', calle: 'Los Aromos 123', comuna: 'Ñuñoa', region: 'Metropolitana' }
const bien = (r: Respuesta) => r.s >= 200 && r.s < 300
/** Algunas apps envuelven el pedido en { pedido: … }: vale igual. */
const abrir = (r: Respuesta): Respuesta => (r.j && typeof r.j.pedido === 'object' && r.j.pedido ? { ...r, j: r.j.pedido } : r)
const ve = (r: Respuesta) => `${r.s} ${r.t.slice(0, 140)}`

async function producto(admin: Cliente, d: Partial<{ nombre: string; precio: number; stock: number; categoria: string }> = {}): Promise<string | number> {
  const r = await admin.post('/api/admin/productos', { nombre: `Café ${randomUUID().slice(0, 4)}`, precio: 5990, stock: 10, categoria: 'Granos', ...d })
  previo(bien(r) && r.j?.id != null, t('comprobar-negocio.tienda.crear-producto-admin', { r: ve(r) }))
  return r.j.id
}
async function stockDe(c: Cliente, id: string | number): Promise<number> {
  const r = await c.get('/api/productos')
  const p = r.j?.productos?.find((x: { id: unknown }) => String(x.id) === String(id))
  // un producto agotado puede dejar de mostrarse
  if (bien(r) && Array.isArray(r.j?.productos) && !p) return 0
  previo(typeof p?.stock === 'number', t('comprobar-negocio.tienda.sin-stock', { r: ve(r) }))
  return p.stock
}
async function alCarrito(c: Cliente, productoId: string | number, cantidad = 1) {
  const r = await c.post('/api/carrito/items', { productoId, cantidad })
  previo(bien(r), t('comprobar-negocio.tienda.agregar-carrito', { r: ve(r) }))
}
const pedir = async (c: Cliente, mas: Record<string, unknown> = {}, h?: Record<string, string>) => abrir(await c.post('/api/pedidos', { direccion: DIRECCION, ...mas }, { h }))
const verPedido = async (c: Cliente, id: unknown) => abrir(await c.get(`/api/pedidos/${id}`))
async function pedido(c: Cliente, mas: Record<string, unknown> = {}): Promise<{ id: string; total: number; estado: string }> {
  const r = await pedir(c, mas)
  previo(bien(r) && r.j?.id != null, t('comprobar-negocio.tienda.crear-pedido-normal', { r: ve(r) }))
  return r.j
}
const cobroDe = (s: Servicios, pedidoId: unknown): Cobro | undefined => s.cobros.find((c) => String(c.pedidoId) === String(pedidoId))
async function aviso(a: App, c: Cobro, tipo = 'pago.aprobado', o: { id?: string; creado?: number; firma?: string | null; monto?: number } = {}) {
  const crudo = JSON.stringify({ id: o.id ?? `ev_${randomUUID().slice(0, 8)}`, tipo, cobroId: c.id, pedidoId: c.pedidoId, monto: o.monto ?? c.monto, creado: new Date(o.creado ?? Date.now()).toISOString() })
  if (tipo === 'pago.aprobado' && o.firma === undefined) c.estado = 'aprobado'
  const firma = o.firma === undefined ? a.serv.firmar(crudo) : o.firma
  return a.cliente().pedir('POST', '/api/pagos/aviso', undefined, { crudo, h: firma === null ? {} : { 'x-firma': firma } })
}
async function estadoDe(c: Cliente, id: unknown): Promise<string> {
  const r = await verPedido(c, id)
  previo(bien(r) && typeof r.j?.estado === 'string', t('comprobar-negocio.tienda.ver-pedido-propio', { r: ve(r) }))
  return r.j.estado
}
/** Espera a que el pedido llegue a un estado (el aviso puede trabajarse en segundo plano). */
async function llegaA(c: Cliente, id: unknown, re: RegExp, ms = 4000): Promise<string> {
  const fin = Date.now() + ms
  for (;;) {
    const e = await estadoDe(c, id)
    if (re.test(e) || Date.now() > fin) return e
    await esperar(80)
  }
}
async function comprado(a: App, c: Cliente, productoId: string | number, cantidad = 1, mas: Record<string, unknown> = {}) {
  await alCarrito(c, productoId, cantidad)
  const p = await pedido(c, mas)
  const cobro = cobroDe(a.serv, p.id)
  previo(cobro, t('comprobar-negocio.tienda.sin-cobro-crear'))
  const r = await aviso(a, cobro)
  previo(bien(r), t('comprobar-negocio.tienda.aviso-valido', { r: ve(r) }))
  previo((await llegaA(c, p.id, /^pagado$/)) === 'pagado', t('comprobar-negocio.tienda.pago-no-pagado'))
  return { ...p, cobro }
}
const tienda = async ({ app }: Ctx, d?: Parameters<typeof producto>[1]) => {
  const a = await app()
  const admin = await a.admin()
  return { a, admin, id: await producto(admin, d) }
}
const unSegundo = () => esperar(300)

export const TIENDA: Record<number, Sonda> = {
  // ── permisos ──
  12: async (x) => {
    const { a, id } = await tienda(x)
    const [ana, beto] = [await a.cuenta('ana'), await a.cuenta('beto')]
    await alCarrito(ana, id)
    const p = await pedido(ana)
    previo(bien(await ana.get(`/api/pedidos/${p.id}`)), t('comprobar-negocio.tienda.duena-no-ve-pedido'))
    const ver = await beto.get(`/api/pedidos/${p.id}`)
    exige([401, 403, 404].includes(ver.s), t('comprobar-negocio.tienda.otro-ve-pedido', { s: ver.s }))
    const cancelar = await beto.post(`/api/pedidos/${p.id}/cancelar`)
    exige(!bien(cancelar), t('comprobar-negocio.tienda.otro-cancela'))
    const dir = await beto.patch(`/api/pedidos/${p.id}/direccion`, { ...DIRECCION, calle: 'Otra 1' })
    exige(!bien(dir), t('comprobar-negocio.tienda.otro-cambia-direccion'))
    const anonimo = await a.cliente().get(`/api/pedidos/${p.id}`)
    exige(!bien(anonimo), t('comprobar-negocio.tienda.anonimo-ve-pedido'))
    const lista = await beto.get('/api/pedidos')
    exige(!lista.t.includes(DIRECCION.calle), t('comprobar-negocio.tienda.lista-ajena'))
  },
  // ── pagos ──
  36: async (x) => {
    const { a, id } = await tienda(x, { precio: 12_990 })
    const c = await a.cuenta()
    await c.post('/api/carrito/items', { productoId: id, cantidad: 2, precio: 1, precioUnitario: 1 })
    const carro = await c.get('/api/carrito')
    const r = await pedir(c, { total: 1, subtotal: 1, envio: 0, monto: 1, items: [{ productoId: id, cantidad: 2, precio: 1 }] })
    if (!bien(r)) {
      exige(r.s >= 400 && r.s < 500, t('comprobar-negocio.tienda.precios-falsos', { s: r.s }))
      if (!((await c.get('/api/carrito')).j?.items ?? []).length) await alCarrito(c, id, 2)
      await pedido(c) // lo rechazó por los campos de más: el pedido normal tiene que funcionar
      exige(a.serv.cobros.at(-1)?.monto === undefined || a.serv.cobros.at(-1)!.monto >= 25_980, t('comprobar-negocio.tienda.precio-nav-guardado'))
      return
    }
    const cobro = cobroDe(a.serv, r.j?.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro'))
    exige(cobro.monto >= 25_980, t('comprobar-negocio.tienda.cobro-monto-alto', { monto: cobro.monto }))
    previo(bien(carro), t('comprobar-negocio.tienda.ver-carrito', { r: ve(carro) }))
  },
  218: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro-crear'))
    await aviso(a, cobro, 'pago.aprobado', { monto: 1 })
    await unSegundo()
    exige(!/pagado/.test(await estadoDe(c, p.id)), t('comprobar-negocio.tienda.pago-1-pedido-completo'))
    await aviso(a, cobro)
    previo(/pagado/.test(await llegaA(c, p.id, /pagado/)), t('comprobar-negocio.tienda.pago-total-no-pagado'))
  },
  37: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const llave = randomUUID()
    const rs = await Promise.all([1, 2, 3, 4, 5].map(() => pedir(c, {}, { 'idempotency-key': llave })))
    previo(rs.some(bien), t('comprobar-negocio.tienda.crear-pedido-responde', { r: ve(rs[0]!) }))
    await unSegundo()
    exige(a.serv.cobros.length === 1, t('comprobar-negocio.tienda.pedido-5-veces', { n: a.serv.cobros.length }))
    const ids = new Set(rs.filter(bien).map((r) => String(r.j?.id)))
    exige(ids.size === 1, t('comprobar-negocio.tienda.envio-repetido-pedidos', { n: ids.size }))
    const otra = await pedir(c, {}, { 'idempotency-key': llave })
    exige(a.serv.cobros.length === 1 && (!bien(otra) || ids.has(String(otra.j?.id))), t('comprobar-negocio.tienda.repetir-llave-crea-pedido'))
  },
  38: async (x) => {
    const { a, admin, id } = await tienda(x)
    const otro = await producto(admin, { precio: 99_990 })
    const c = await a.cuenta()
    const llave = randomUUID()
    await alCarrito(c, id)
    previo(bien(await pedir(c, {}, { 'idempotency-key': llave })), t('comprobar-negocio.tienda.primer-pedido-falla'))
    await alCarrito(c, otro)
    const r = await pedir(c, { direccion: { ...DIRECCION, calle: 'Distinta 999' } }, { 'idempotency-key': llave })
    exige(r.s >= 400 && r.s < 500, t('comprobar-negocio.tienda.llave-otros-datos', { s: r.s }))
    exige(a.serv.cobros.length === 1, t('comprobar-negocio.tienda.llave-genera-cobro'))
  },
  39: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro'))
    for (const [que, firma] of [[t('comprobar-negocio.tienda.firma-sin'), null], [t('comprobar-negocio.tienda.firma-inventada'), 'a'.repeat(64)], [t('comprobar-negocio.tienda.firma-otra-clave'), a.serv.firmar('x', 'otro')]] as const) {
      const r = await aviso(a, cobro, 'pago.aprobado', { firma })
      await unSegundo()
      exige((await estadoDe(c, p.id)) !== 'pagado', t('comprobar-negocio.tienda.aviso-firma-deja-pagado', { que }))
      exige(r.s >= 400 && r.s < 500, t('comprobar-negocio.tienda.aviso-responde-rechazo', { que, s: r.s }))
    }
    const ok = await aviso(a, cobro)
    previo(bien(ok) && (await llegaA(c, p.id, /^pagado$/)) === 'pagado', t('comprobar-negocio.tienda.aviso-firma-no-funciona', { r: ve(ok) }))
  },
  40: async (x) => {
    const { a, id } = await tienda(x, { stock: 5 })
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro'))
    const ev = 'ev_repetido'
    await Promise.all([1, 2, 3].map(() => aviso(a, cobro, 'pago.aprobado', { id: ev })))
    previo((await llegaA(c, p.id, /^pagado$/)) === 'pagado', t('comprobar-negocio.tienda.aviso-no-paga'))
    const r = await aviso(a, cobro, 'pago.aprobado', { id: ev })
    exige(bien(r), t('comprobar-negocio.tienda.repetir-aviso-respond', { s: r.s }))
    await esperar(900)
    const correos = a.serv.correos.filter((m) => m.para === c.email && !/token=/.test(m.texto))
    exige(correos.length <= 1, t('comprobar-negocio.tienda.aviso-repetido-correos', { n: correos.length }))
    const s = await stockDe(c, id)
    exige(s === 4, t('comprobar-negocio.tienda.aviso-repetido-stock', { s }))
    exige(a.serv.reembolsos.length === 0, t('comprobar-negocio.tienda.aviso-repetido-devolucion'))
  },
  41: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro'))
    const creado = Date.now()
    await aviso(a, cobro, 'pago.aprobado', { creado })
    previo((await llegaA(c, p.id, /^pagado$/)) === 'pagado', t('comprobar-negocio.tienda.aviso-no-paga'))
    await aviso(a, cobro, 'pago.rechazado', { creado: creado - 60_000 })
    await unSegundo()
    const e = await estadoDe(c, p.id)
    exige(e === 'pagado', t('comprobar-negocio.tienda.aviso-antiguo-estado', { e }))
  },
  42: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro'))
    a.serv.modo.correo = 'cuelga'
    const r = await aviso(a, cobro)
    exige(r.s !== 0 && r.ms < 2000, t('comprobar-negocio.tienda.correo-caido-tarda', { s: Math.round(r.ms / 1000) }))
    exige(bien(r), t('comprobar-negocio.tienda.correo-caido-responde', { s: r.s }))
    exige((await llegaA(c, p.id, /^pagado$/)) === 'pagado', t('comprobar-negocio.tienda.correo-caido-no-pagado'))
  },
  43: async (x) => {
    const { a, admin } = await tienda(x)
    const c = await a.cuenta()
    const id = await producto(admin, { precio: 1990, stock: 50 })
    const cup = await admin.post('/api/admin/cupones', { codigo: 'RARO', descuento: 15, usosMaximos: 100 })
    previo(bien(cup), t('comprobar-negocio.tienda.crear-cupon', { r: ve(cup) }))
    await alCarrito(c, id, 3)
    const p = await pedido(c, { cupon: 'RARO' })
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro'))
    exige(Number.isInteger(cobro.monto), t('comprobar-negocio.tienda.cobro-decimales', { monto: cobro.monto }))
    exige(cobro.monto === p.total, t('comprobar-negocio.tienda.pedido-vs-cobro', { total: p.total, monto: cobro.monto }))
    const malo = await admin.post('/api/admin/productos', { nombre: 'Raro', precio: 10.5, stock: 1, categoria: 'Granos' })
    exige(!bien(malo) || Number.isInteger(malo.j?.precio), t('comprobar-negocio.tienda.precio-10-5'))
  },
  44: async (x) => {
    const { a, admin, id } = await tienda(x, { precio: 5000 })
    const c = await a.cuenta()
    const p = await comprado(a, c, id)
    const antes = (await verPedido(c, p.id)).j
    previo(bien(await admin.patch(`/api/admin/productos/${id}`, { precio: 50_000, nombre: 'Otro nombre' })), t('comprobar-negocio.tienda.cambiar-precio-falla'))
    const r = await verPedido(c, p.id)
    exige(r.j?.total === antes.total, t('comprobar-negocio.tienda.pedido-pagado-cambia-precio', { antes: antes.total, despues: r.j?.total }))
    exige(!r.t.includes('50000'), t('comprobar-negocio.tienda.detalle-muestra-precio-nuevo'))
    exige(!r.t.includes('Otro nombre'), t('comprobar-negocio.tienda.detalle-cambia-renombrado'))
  },
  45: async (x) => {
    const { a, id } = await tienda(x, { stock: 1 })
    const [ana, beto] = [await a.cuenta('ana'), await a.cuenta('beto')]
    await alCarrito(ana, id)
    const p = await pedido(ana)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro'))
    const can = await ana.post(`/api/pedidos/${p.id}/cancelar`)
    previo(bien(can), t('comprobar-negocio.tienda.cancelar-sin-pagar', { r: ve(can) }))
    await comprado(a, beto, id)
    // el banco aprueba tarde el pago del pedido que ya no existe
    await aviso(a, cobro)
    const fin = Date.now() + 5000
    while (!a.serv.reembolsos.some((r) => r.cobroId === cobro.id) && Date.now() < fin) await esperar(100)
    exige((await estadoDe(ana, p.id)) !== 'pagado', t('comprobar-negocio.tienda.pago-pedido-cancelado'))
    exige(a.serv.reembolsos.some((r) => r.cobroId === cobro.id), t('comprobar-negocio.tienda.pago-cancelado-sin-devolucion'))
    exige(a.serv.reembolsos.find((r) => r.cobroId === cobro.id)!.monto === cobro.monto, t('comprobar-negocio.tienda.devolucion-monto-distinto'))
  },
  46: async (x) => {
    const { a, admin, id } = await tienda(x, { precio: 10_000 })
    const c = await a.cuenta()
    const p = await comprado(a, c, id)
    const media = Math.floor(p.total * 0.6)
    const devolver = (monto: number) => admin.post(`/api/admin/pedidos/${p.id}/reembolsos`, { monto })
    const rs = await Promise.all([devolver(media), devolver(media)])
    previo(rs.some(bien), t('comprobar-negocio.tienda.devolver-parte', { r: ve(rs[0]!) }))
    await unSegundo()
    const suma = () => a.serv.reembolsos.reduce((s, r) => s + r.monto, 0)
    exige(suma() <= p.total, t('comprobar-negocio.tienda.dos-devoluciones', { devuelto: suma(), total: p.total }))
    await devolver(p.total)
    for (const raro of [-1000, 0]) exige(!bien(await devolver(raro)), t('comprobar-negocio.tienda.acepta-devolver', { monto: raro }))
    await unSegundo()
    exige(suma() <= p.total, t('comprobar-negocio.tienda.se-devolvieron', { devuelto: suma(), total: p.total }))
    // de un pedido sin pagar lo pagado es 0
    await alCarrito(c, id, 1)
    const sinPagar = await pedido(c)
    const antes = suma()
    const r = await admin.post(`/api/admin/pedidos/${sinPagar.id}/reembolsos`, { monto: 1000 })
    await unSegundo()
    exige(!bien(r) && suma() === antes, t('comprobar-negocio.tienda.devuelve-no-pagado'))
  },
  47: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro'))
    // la persona pagó, pero el aviso nunca llegó
    cobro.estado = 'aprobado'
    await a.reiniciar({ adelanto: 20 * 60 })
    const c2 = Object.assign(a.cliente(), { cookies: c.cookies })
    const e = await llegaA(c2, p.id, /^pagado$/, 8000)
    exige(e === 'pagado', t('comprobar-negocio.tienda.aviso-perdido', { e }))
  },
  48: async (x) => {
    const { a, admin, id } = await tienda(x)
    const c = await a.cuenta()
    const p = await comprado(a, c, id)
    const r = await aviso(a, p.cobro, 'pago.contracargo')
    exige(bien(r), t('comprobar-negocio.tienda.aviso-contracargo', { s: r.s }))
    const e = await llegaA(c, p.id, /disputa/)
    exige(/disputa/.test(e), t('comprobar-negocio.tienda.contracargo-estado', { e }))
    exige(!bien(await admin.post(`/api/admin/pedidos/${p.id}/despachar`)), t('comprobar-negocio.tienda.despacha-contracargo'))
  },
  49: async ({ dir, app }) => {
    const mal = codigoDe(dir).find(({ texto }) => /\b(cvv|cvc|card_?number|numero_?(de_?)?tarjeta|numeroTarjeta)\b/i.test(texto.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')))
    exige(!mal, t('comprobar-negocio.tienda.codigo-datos-tarjeta', { archivo: mal?.archivo }))
    const { a, id } = await tienda({ app } as Ctx)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const r = await pedir(c)
    previo(bien(r), t('comprobar-negocio.tienda.crear-un-pedido', { r: ve(r) }))
    exige(r.t.includes('/pagar/'), t('comprobar-negocio.tienda.sin-url-pago'))
  },
  // ── datos ──
  50: async (x) => {
    const { a, admin, id } = await tienda(x, { stock: 5 })
    const escaso = await producto(admin, { stock: 1 })
    const c = await a.cuenta()
    await alCarrito(c, id, 2)
    await alCarrito(c, escaso, 1)
    previo(bien(await admin.patch(`/api/admin/productos/${escaso}`, { stock: 0 })), t('comprobar-negocio.tienda.cambiar-stock-falla'))
    const r = await pedir(c)
    exige(!bien(r), t('comprobar-negocio.tienda.pedido-agotado'))
    exige((await stockDe(c, id)) === 5, t('comprobar-negocio.tienda.stock-descontado-a-medias'))
    const l = await c.get('/api/pedidos')
    const pedidos = Array.isArray(l.j) ? l.j : (l.j?.pedidos ?? [])
    exige(pedidos.length === 0, t('comprobar-negocio.tienda.pedido-a-medias'))
    exige(a.serv.cobros.length === 0, t('comprobar-negocio.tienda.cobro-a-pesar-fallo'))
  },
  52: async (x) => {
    const { a, id } = await tienda(x, { stock: 1 })
    const gente = await Promise.all(['a', 'b', 'c', 'd', 'e', 'f'].map((n) => a.cuenta(n)))
    for (const c of gente) await alCarrito(c, id)
    const rs = await Promise.all(gente.map((c) => pedir(c)))
    const ok = rs.filter(bien).length
    previo(ok > 0 || rs.some((r) => r.s < 500), t('comprobar-negocio.tienda.crear-un-pedido', { r: ve(rs[0]!) }))
    exige(ok >= 1, t('comprobar-negocio.tienda.ultima-unidad-nadie', { estados: rs.map((r) => r.s).join(', ') }))
    exige(ok === 1, t('comprobar-negocio.tienda.ultima-unidad-vendio', { n: ok }))
    exige(rs.every((r) => r.s < 500), t('comprobar-negocio.tienda.error-al-agotarse'))
  },
  // ── tienda ──
  121: async (x) => {
    const { a, id } = await tienda(x, { stock: 1 })
    const [ana, beto] = [await a.cuenta('ana'), await a.cuenta('beto')]
    await alCarrito(ana, id)
    await pedido(ana)
    exige((await stockDe(beto, id)) === 0, t('comprobar-negocio.tienda.ultima-unidad-disponible'))
    const car = await beto.post('/api/carrito/items', { productoId: id, cantidad: 1 })
    const r = bien(car) ? await pedir(beto) : car
    exige(!bien(r), t('comprobar-negocio.tienda.otra-compra-ultima'))
  },
  122: async (x) => {
    const { a, id } = await tienda(x, { stock: 1 })
    const [ana, beto] = [await a.cuenta('ana'), await a.cuenta('beto')]
    await alCarrito(ana, id)
    const p = await pedido(ana)
    if ((await stockDe(beto, id)) !== 0) throw new Falta(t('comprobar-negocio.tienda.sin-apartar-stock'))
    await a.reiniciar({ adelanto: 26 * 3600 })
    const b2 = a.cliente()
    const fin = Date.now() + 6000
    let s = 0
    while ((s = await stockDe(b2, id)) === 0 && Date.now() < fin) await esperar(150)
    exige(s === 1, t('comprobar-negocio.tienda.unidad-apartada-un-dia'))
    void p
  },
  123: async (x) => {
    const { a, admin, id } = await tienda(x, { stock: 3 })
    const c = await a.cuenta('z')
    for (const cantidad of [-5, 0, 1.5, 'x']) {
      const r = await c.post('/api/carrito/items', { productoId: id, cantidad })
      const carro = await c.get('/api/carrito')
      exige(!bien(r) || !(carro.j?.items ?? []).some((i: { cantidad: number }) => !(Number.isInteger(i.cantidad) && i.cantidad > 0)), t('comprobar-negocio.tienda.acepta-cantidad', { cantidad }))
      exige(r.s < 500, t('comprobar-negocio.tienda.agregar-error-interno', { cantidad }))
    }
    const neg = await admin.patch(`/api/admin/productos/${id}`, { stock: -4 })
    exige(!bien(neg), t('comprobar-negocio.tienda.stock-negativo-admin'))
    const gente = await Promise.all(['a', 'b', 'c', 'd', 'e'].map((n) => a.cuenta(n)))
    for (const g of gente) await alCarrito(g, id)
    const rs = await Promise.all(gente.map((g) => pedir(g)))
    const ok = rs.filter(bien).length
    previo(ok > 0, t('comprobar-negocio.tienda.crear-un-pedido', { r: ve(rs[0]!) }))
    exige(ok <= 3, t('comprobar-negocio.tienda.tres-unidades-vendidas', { n: ok }))
    exige((await stockDe(c, id)) >= 0, t('comprobar-negocio.tienda.stock-negativo'))
  },
  124: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta('eva')
    const visita = a.cliente()
    await alCarrito(visita, id, 2)
    const e = await visita.post('/api/cuentas/entrar', { email: c.email, clave: CLAVE })
    previo(bien(e), t('comprobar-negocio.tienda.entrar-responde', { r: ve(e) }))
    const items = async (k: Cliente) => ((await k.get('/api/carrito')).j?.items ?? []).reduce((s: number, i: { cantidad: number }) => s + i.cantidad, 0)
    exige((await items(visita)) === 2, t('comprobar-negocio.tienda.carrito-se-pierde'))
    await a.reiniciar()
    const otro = a.cliente()
    previo(bien(await otro.post('/api/cuentas/entrar', { email: c.email, clave: CLAVE })), t('comprobar-negocio.tienda.no-vuelve-entrar'))
    exige((await items(otro)) === 2, t('comprobar-negocio.tienda.carrito-vacio-otro-equipo'))
  },
  125: async (x) => {
    const { a, admin, id } = await tienda(x, { precio: 5000 })
    const c = await a.cuenta()
    await alCarrito(c, id, 2)
    previo(bien(await admin.patch(`/api/admin/productos/${id}`, { precio: 8000 })), t('comprobar-negocio.tienda.cambiar-precio-falla'))
    const carro = await c.get('/api/carrito')
    exige(carro.j?.subtotal === 16_000, t('comprobar-negocio.tienda.subtotal-carrito-precio', { subtotal: carro.j?.subtotal }))
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro'))
    exige(cobro.monto >= 16_000, t('comprobar-negocio.tienda.cobro-precio-antiguo', { monto: cobro.monto }))
  },
  126: async (x) => {
    const { a, admin, id } = await tienda(x, { precio: 10_000, stock: 20 })
    const cup = await admin.post('/api/admin/cupones', { codigo: 'UNICO', descuento: 50, usosMaximos: 1 })
    previo(bien(cup), t('comprobar-negocio.tienda.crear-cupon', { r: ve(cup) }))
    const gente = await Promise.all(['a', 'b', 'c', 'd'].map((n) => a.cuenta(n)))
    for (const c of gente) await alCarrito(c, id)
    const rs = await Promise.all(gente.map((c) => pedir(c, { cupon: 'UNICO' })))
    const con = rs.filter((r) => bien(r) && cobroDe(a.serv, r.j?.id)!?.monto < 10_000).length
    previo(con > 0 || rs.some((r) => r.s < 500), t('comprobar-negocio.tienda.pedir-cupon', { r: ve(rs[0]!) }))
    exige(con >= 1, t('comprobar-negocio.tienda.cupon-no-descuenta'))
    exige(con === 1, t('comprobar-negocio.tienda.cupon-un-uso', { n: con }))
    const falso = await a.cuenta('g')
    await alCarrito(falso, id)
    const r = await pedir(falso, { cupon: 'NO-EXISTE' })
    exige(!bien(r) || cobroDe(a.serv, r.j?.id)!.monto >= 10_000, t('comprobar-negocio.tienda.cupon-inventado'))
  },
  127: async (x) => {
    const { a, id } = await tienda(x, { precio: 7000 })
    const c = await a.cuenta()
    await alCarrito(c, id, 3)
    const j = (await c.get('/api/carrito')).j
    exige(typeof j?.subtotal === 'number' && typeof j?.envio === 'number' && typeof j?.total === 'number', t('comprobar-negocio.tienda.carrito-sin-totales', { j: JSON.stringify(j)?.slice(0, 140) }))
    exige(j.subtotal === 21_000 && j.total === j.subtotal + j.envio, t('comprobar-negocio.tienda.cuentas-carrito', { subtotal: j.subtotal, envio: j.envio, total: j.total }))
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, t('comprobar-negocio.tienda.sin-cobro'))
    exige(cobro.monto === j.total, t('comprobar-negocio.tienda.carrito-vs-cobro', { total: j.total, monto: cobro.monto }))
  },
  128: async (x) => {
    const { a, id } = await tienda(x)
    const v = a.cliente()
    await alCarrito(v, id)
    const r = await pedir(v, { email: 'visita@prueba.cl' })
    exige(bien(r), t('comprobar-negocio.tienda.comprar-sin-cuenta', { r: ve(r) }))
    previo(cobroDe(a.serv, r.j?.id), t('comprobar-negocio.tienda.sin-cobro'))
    const sin = a.cliente()
    await alCarrito(sin, id)
    exige(!bien(await pedir(sin)), t('comprobar-negocio.tienda.visita-sin-correo'))
  },
  129: async (x) => {
    const { a, admin, id } = await tienda(x)
    const c = await a.cuenta()
    const p = await comprado(a, c, id)
    const nueva = { ...DIRECCION, calle: 'Nueva 456' }
    const antes = await c.patch(`/api/pedidos/${p.id}/direccion`, nueva)
    previo(bien(antes), t('comprobar-negocio.tienda.cambiar-direccion-antes', { r: ve(antes) }))
    const d = await admin.post(`/api/admin/pedidos/${p.id}/despachar`)
    previo(bien(d), t('comprobar-negocio.tienda.despachar-pagado', { r: ve(d) }))
    const r = await c.patch(`/api/pedidos/${p.id}/direccion`, { ...DIRECCION, calle: 'Tarde 789' })
    exige(!bien(r), t('comprobar-negocio.tienda.cambia-direccion-despachado'))
    exige(!(await c.get(`/api/pedidos/${p.id}`)).t.includes('Tarde 789'), t('comprobar-negocio.tienda.direccion-despachado-cambio'))
  },
  130: async (x) => {
    const { a, admin, id } = await tienda(x, { stock: 5 })
    const c = await a.cuenta()
    const p = await comprado(a, c, id, 2)
    const r = await c.post(`/api/pedidos/${p.id}/cancelar`)
    previo(bien(r), t('comprobar-negocio.tienda.cancelar-pagado', { r: ve(r) }))
    const fin = Date.now() + 4000
    while (!a.serv.reembolsos.length && Date.now() < fin) await esperar(100)
    exige(a.serv.reembolsos.reduce((s, y) => s + y.monto, 0) === p.total, t('comprobar-negocio.tienda.cancelar-no-devuelve'))
    exige((await stockDe(c, id)) === 5, t('comprobar-negocio.tienda.cancelar-no-vuelve-stock'))
    await c.post(`/api/pedidos/${p.id}/cancelar`)
    await unSegundo()
    exige((await stockDe(c, id)) === 5 && a.serv.reembolsos.length === 1, t('comprobar-negocio.tienda.cancelar-dos-veces'))
    const q = await comprado(a, c, id)
    previo(bien(await admin.post(`/api/admin/pedidos/${q.id}/despachar`)), t('comprobar-negocio.tienda.despachar-falla'))
    exige(!bien(await c.post(`/api/pedidos/${q.id}/cancelar`)), t('comprobar-negocio.tienda.cancela-despachado'))
  },
}
