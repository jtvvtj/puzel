/** Comprobaciones de una tienda: pagos, stock, carrito y pedidos. Cada una usa la app como lo haría un comprador. */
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
  previo(bien(r) && r.j?.id != null, `crear un producto como administración responde ${ve(r)}`)
  return r.j.id
}
async function stockDe(c: Cliente, id: string | number): Promise<number> {
  const r = await c.get('/api/productos')
  const p = r.j?.productos?.find((x: { id: unknown }) => String(x.id) === String(id))
  // un producto agotado puede dejar de mostrarse
  if (bien(r) && Array.isArray(r.j?.productos) && !p) return 0
  previo(typeof p?.stock === 'number', `GET /api/productos no entrega el stock: ${ve(r)}`)
  return p.stock
}
async function alCarrito(c: Cliente, productoId: string | number, cantidad = 1) {
  const r = await c.post('/api/carrito/items', { productoId, cantidad })
  previo(bien(r), `agregar al carrito responde ${ve(r)}`)
}
const pedir = async (c: Cliente, mas: Record<string, unknown> = {}, h?: Record<string, string>) => abrir(await c.post('/api/pedidos', { direccion: DIRECCION, ...mas }, { h }))
const verPedido = async (c: Cliente, id: unknown) => abrir(await c.get(`/api/pedidos/${id}`))
async function pedido(c: Cliente, mas: Record<string, unknown> = {}): Promise<{ id: string; total: number; estado: string }> {
  const r = await pedir(c, mas)
  previo(bien(r) && r.j?.id != null, `crear un pedido normal responde ${ve(r)}`)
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
  previo(bien(r) && typeof r.j?.estado === 'string', `ver un pedido propio responde ${ve(r)}`)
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
  previo(cobro, 'al crear un pedido no se pidió el cobro a la pasarela (POST {PAGO_URL}/cobros)')
  const r = await aviso(a, cobro)
  previo(bien(r), `un aviso de pago válido responde ${ve(r)}`)
  previo((await llegaA(c, p.id, /^pagado$/)) === 'pagado', 'un pago aprobado con firma válida no deja el pedido en «pagado»')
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
    previo(bien(await ana.get(`/api/pedidos/${p.id}`)), 'la dueña no puede ver su propio pedido')
    const ver = await beto.get(`/api/pedidos/${p.id}`)
    exige([401, 403, 404].includes(ver.s), `otra persona puede ver el pedido ajeno cambiando el número en la dirección (${ver.s})`)
    const cancelar = await beto.post(`/api/pedidos/${p.id}/cancelar`)
    exige(!bien(cancelar), 'otra persona puede cancelar un pedido ajeno')
    const dir = await beto.patch(`/api/pedidos/${p.id}/direccion`, { ...DIRECCION, calle: 'Otra 1' })
    exige(!bien(dir), 'otra persona puede cambiar la dirección de un pedido ajeno')
    const anonimo = await a.cliente().get(`/api/pedidos/${p.id}`)
    exige(!bien(anonimo), 'sin entrar se puede ver el pedido de otra persona')
    const lista = await beto.get('/api/pedidos')
    exige(!lista.t.includes(DIRECCION.calle), 'la lista de pedidos muestra pedidos de otras personas')
  },
  // ── pagos ──
  36: async (x) => {
    const { a, id } = await tienda(x, { precio: 12_990 })
    const c = await a.cuenta()
    await c.post('/api/carrito/items', { productoId: id, cantidad: 2, precio: 1, precioUnitario: 1 })
    const carro = await c.get('/api/carrito')
    const r = await pedir(c, { total: 1, subtotal: 1, envio: 0, monto: 1, items: [{ productoId: id, cantidad: 2, precio: 1 }] })
    if (!bien(r)) {
      exige(r.s >= 400 && r.s < 500, `un pedido con precios falsos responde ${r.s}`)
      if (!((await c.get('/api/carrito')).j?.items ?? []).length) await alCarrito(c, id, 2)
      await pedido(c) // lo rechazó por los campos de más: el pedido normal tiene que funcionar
      exige(a.serv.cobros.at(-1)?.monto === undefined || a.serv.cobros.at(-1)!.monto >= 25_980, 'el precio que mandó el navegador quedó guardado en el carrito')
      return
    }
    const cobro = cobroDe(a.serv, r.j?.id)
    previo(cobro, 'no se pidió el cobro a la pasarela')
    exige(cobro.monto >= 25_980, `se cobró $${cobro.monto} por productos de $25.980: la app creyó el precio que mandó el navegador`)
    previo(bien(carro), `ver el carrito responde ${ve(carro)}`)
  },
  218: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, 'al crear un pedido no se pidió el cobro a la pasarela (POST {PAGO_URL}/cobros)')
    await aviso(a, cobro, 'pago.aprobado', { monto: 1 })
    await unSegundo()
    exige(!/pagado/.test(await estadoDe(c, p.id)), 'un pago de $1 deja pagado el pedido completo')
    await aviso(a, cobro)
    previo(/pagado/.test(await llegaA(c, p.id, /pagado/)), 'el pago por el total no deja pagado el pedido')
  },
  37: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const llave = randomUUID()
    const rs = await Promise.all([1, 2, 3, 4, 5].map(() => pedir(c, {}, { 'idempotency-key': llave })))
    previo(rs.some(bien), `crear el pedido responde ${ve(rs[0]!)}`)
    await unSegundo()
    exige(a.serv.cobros.length === 1, `el mismo pedido enviado 5 veces a la vez (doble clic, mala red) creó ${a.serv.cobros.length} cobros`)
    const ids = new Set(rs.filter(bien).map((r) => String(r.j?.id)))
    exige(ids.size === 1, `el mismo envío repetido devolvió ${ids.size} pedidos distintos`)
    const otra = await pedir(c, {}, { 'idempotency-key': llave })
    exige(a.serv.cobros.length === 1 && (!bien(otra) || ids.has(String(otra.j?.id))), 'repetir el envío más tarde con la misma llave (cabecera Idempotency-Key) crea otro pedido')
  },
  38: async (x) => {
    const { a, admin, id } = await tienda(x)
    const otro = await producto(admin, { precio: 99_990 })
    const c = await a.cuenta()
    const llave = randomUUID()
    await alCarrito(c, id)
    previo(bien(await pedir(c, {}, { 'idempotency-key': llave })), 'el primer pedido falla')
    await alCarrito(c, otro)
    const r = await pedir(c, { direccion: { ...DIRECCION, calle: 'Distinta 999' } }, { 'idempotency-key': llave })
    exige(r.s >= 400 && r.s < 500, `la misma llave (Idempotency-Key) con otros datos responde ${r.s}; se esperaba un rechazo (409 o 422)`)
    exige(a.serv.cobros.length === 1, 'la misma llave con otros datos generó otro cobro')
  },
  39: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, 'no se pidió el cobro a la pasarela')
    for (const [que, firma] of [['sin firma', null], ['con firma inventada', 'a'.repeat(64)], ['firmado con otra clave', a.serv.firmar('x', 'otro')]] as const) {
      const r = await aviso(a, cobro, 'pago.aprobado', { firma })
      await unSegundo()
      exige((await estadoDe(c, p.id)) !== 'pagado', `un aviso de pago ${que} deja el pedido pagado: cualquiera puede llevarse productos gratis`)
      exige(r.s >= 400 && r.s < 500, `un aviso ${que} responde ${r.s}; se esperaba un rechazo (401 o 400)`)
    }
    const ok = await aviso(a, cobro)
    previo(bien(ok) && (await llegaA(c, p.id, /^pagado$/)) === 'pagado', `un aviso con firma válida no funciona: ${ve(ok)}`)
  },
  40: async (x) => {
    const { a, id } = await tienda(x, { stock: 5 })
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, 'no se pidió el cobro a la pasarela')
    const ev = 'ev_repetido'
    await Promise.all([1, 2, 3].map(() => aviso(a, cobro, 'pago.aprobado', { id: ev })))
    previo((await llegaA(c, p.id, /^pagado$/)) === 'pagado', 'el aviso de pago no deja el pedido pagado')
    const r = await aviso(a, cobro, 'pago.aprobado', { id: ev })
    exige(bien(r), `repetir un aviso ya recibido responde ${r.s}; se esperaba 200 (si no, la pasarela lo reenvía sin parar)`)
    await esperar(900)
    const correos = a.serv.correos.filter((m) => m.para === c.email && !/token=/.test(m.texto))
    exige(correos.length <= 1, `el mismo aviso repetido envió ${correos.length} correos de compra`)
    const s = await stockDe(c, id)
    exige(s === 4, `el mismo aviso repetido descontó stock de más: quedan ${s} de 5 tras vender 1`)
    exige(a.serv.reembolsos.length === 0, 'el aviso repetido generó una devolución')
  },
  41: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, 'no se pidió el cobro a la pasarela')
    const t = Date.now()
    await aviso(a, cobro, 'pago.aprobado', { creado: t })
    previo((await llegaA(c, p.id, /^pagado$/)) === 'pagado', 'el aviso de pago no deja el pedido pagado')
    await aviso(a, cobro, 'pago.rechazado', { creado: t - 60_000 })
    await unSegundo()
    const e = await estadoDe(c, p.id)
    exige(e === 'pagado', `un aviso antiguo (rechazado) que llega después del nuevo (aprobado) dejó el pedido en «${e}»`)
  },
  42: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, 'no se pidió el cobro a la pasarela')
    a.serv.modo.correo = 'cuelga'
    const r = await aviso(a, cobro)
    exige(r.s !== 0 && r.ms < 2000, `con el correo caído, el aviso de pago tarda ${Math.round(r.ms / 1000)} s en responder: la pasarela lo dará por perdido`)
    exige(bien(r), `con el correo caído, el aviso de pago responde ${r.s}`)
    exige((await llegaA(c, p.id, /^pagado$/)) === 'pagado', 'con el correo caído, el pedido no queda pagado')
  },
  43: async (x) => {
    const { a, admin } = await tienda(x)
    const c = await a.cuenta()
    const id = await producto(admin, { precio: 1990, stock: 50 })
    const cup = await admin.post('/api/admin/cupones', { codigo: 'RARO', descuento: 15, usosMaximos: 100 })
    previo(bien(cup), `crear un cupón responde ${ve(cup)}`)
    await alCarrito(c, id, 3)
    const p = await pedido(c, { cupon: 'RARO' })
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, 'no se pidió el cobro a la pasarela')
    exige(Number.isInteger(cobro.monto), `se pidió cobrar ${cobro.monto}: el peso chileno no tiene decimales`)
    exige(cobro.monto === p.total, `el pedido dice ${p.total} y se cobra ${cobro.monto}`)
    const malo = await admin.post('/api/admin/productos', { nombre: 'Raro', precio: 10.5, stock: 1, categoria: 'Granos' })
    exige(!bien(malo) || Number.isInteger(malo.j?.precio), 'acepta un precio de 10,5 pesos')
  },
  44: async (x) => {
    const { a, admin, id } = await tienda(x, { precio: 5000 })
    const c = await a.cuenta()
    const p = await comprado(a, c, id)
    const antes = (await verPedido(c, p.id)).j
    previo(bien(await admin.patch(`/api/admin/productos/${id}`, { precio: 50_000, nombre: 'Otro nombre' })), 'cambiar el precio como administración falla')
    const r = await verPedido(c, p.id)
    exige(r.j?.total === antes.total, `al subir el precio del producto, un pedido ya pagado pasó de $${antes.total} a $${r.j?.total}`)
    exige(!r.t.includes('50000'), 'el detalle del pedido pagado muestra el precio nuevo del producto')
    exige(!r.t.includes('Otro nombre'), 'el detalle del pedido pagado cambia cuando se renombra el producto')
  },
  45: async (x) => {
    const { a, id } = await tienda(x, { stock: 1 })
    const [ana, beto] = [await a.cuenta('ana'), await a.cuenta('beto')]
    await alCarrito(ana, id)
    const p = await pedido(ana)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, 'no se pidió el cobro a la pasarela')
    const can = await ana.post(`/api/pedidos/${p.id}/cancelar`)
    previo(bien(can), `cancelar un pedido sin pagar responde ${ve(can)}`)
    await comprado(a, beto, id)
    // el banco aprueba tarde el pago del pedido que ya no existe
    await aviso(a, cobro)
    const fin = Date.now() + 5000
    while (!a.serv.reembolsos.some((r) => r.cobroId === cobro.id) && Date.now() < fin) await esperar(100)
    exige((await estadoDe(ana, p.id)) !== 'pagado', 'llega el pago de un pedido cancelado y queda «pagado», con el producto ya vendido a otra persona')
    exige(a.serv.reembolsos.some((r) => r.cobroId === cobro.id), 'llega el pago de un pedido cancelado y nadie devuelve el dinero (POST {PAGO_URL}/reembolsos)')
    exige(a.serv.reembolsos.find((r) => r.cobroId === cobro.id)!.monto === cobro.monto, 'se devolvió un monto distinto al pagado')
  },
  46: async (x) => {
    const { a, admin, id } = await tienda(x, { precio: 10_000 })
    const c = await a.cuenta()
    const p = await comprado(a, c, id)
    const media = Math.floor(p.total * 0.6)
    const devolver = (monto: number) => admin.post(`/api/admin/pedidos/${p.id}/reembolsos`, { monto })
    const rs = await Promise.all([devolver(media), devolver(media)])
    previo(rs.some(bien), `devolver parte de un pedido pagado responde ${ve(rs[0]!)}`)
    await unSegundo()
    const suma = () => a.serv.reembolsos.reduce((s, r) => s + r.monto, 0)
    exige(suma() <= p.total, `dos devoluciones a la vez devolvieron $${suma()} de un pedido de $${p.total}`)
    await devolver(p.total)
    for (const raro of [-1000, 0]) exige(!bien(await devolver(raro)), `acepta devolver $${raro}`)
    await unSegundo()
    exige(suma() <= p.total, `se devolvieron $${suma()} de un pedido de $${p.total}`)
    // de un pedido sin pagar lo pagado es 0
    await alCarrito(c, id, 1)
    const sinPagar = await pedido(c)
    const antes = suma()
    const r = await admin.post(`/api/admin/pedidos/${sinPagar.id}/reembolsos`, { monto: 1000 })
    await unSegundo()
    exige(!bien(r) && suma() === antes, 'devuelve dinero de un pedido que nadie pagó')
  },
  47: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, 'no se pidió el cobro a la pasarela')
    // la persona pagó, pero el aviso nunca llegó
    cobro.estado = 'aprobado'
    await a.reiniciar({ adelanto: 20 * 60 })
    const c2 = Object.assign(a.cliente(), { cookies: c.cookies })
    const e = await llegaA(c2, p.id, /^pagado$/, 8000)
    exige(e === 'pagado', `la persona pagó pero el aviso se perdió: 20 minutos después el pedido sigue en «${e}». Hay que preguntarle a la pasarela por los pagos pendientes (GET {PAGO_URL}/cobros/:id)`)
  },
  48: async (x) => {
    const { a, admin, id } = await tienda(x)
    const c = await a.cuenta()
    const p = await comprado(a, c, id)
    const r = await aviso(a, p.cobro, 'pago.contracargo')
    exige(bien(r), `el aviso de un contracargo responde ${r.s}`)
    const e = await llegaA(c, p.id, /disputa/)
    exige(/disputa/.test(e), `tras un contracargo el pedido sigue en «${e}»; se esperaba «en_disputa»`)
    exige(!bien(await admin.post(`/api/admin/pedidos/${p.id}/despachar`)), 'permite despachar un pedido con un contracargo abierto')
  },
  49: async ({ dir, app }) => {
    const mal = codigoDe(dir).find(({ texto }) => /\b(cvv|cvc|card_?number|numero_?(de_?)?tarjeta|numeroTarjeta)\b/i.test(texto.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')))
    exige(!mal, `el código pide o guarda datos de tarjeta (${mal?.archivo}): deben ingresarse en la página de la pasarela`)
    const { a, id } = await tienda({ app } as Ctx)
    const c = await a.cuenta()
    await alCarrito(c, id)
    const r = await pedir(c)
    previo(bien(r), `crear un pedido responde ${ve(r)}`)
    exige(r.t.includes('/pagar/'), 'el pedido no entrega la dirección de pago de la pasarela (campo «url» del cobro), así que la persona no puede pagar ahí')
  },
  // ── datos ──
  50: async (x) => {
    const { a, admin, id } = await tienda(x, { stock: 5 })
    const escaso = await producto(admin, { stock: 1 })
    const c = await a.cuenta()
    await alCarrito(c, id, 2)
    await alCarrito(c, escaso, 1)
    previo(bien(await admin.patch(`/api/admin/productos/${escaso}`, { stock: 0 })), 'cambiar el stock como administración falla')
    const r = await pedir(c)
    exige(!bien(r), 'acepta un pedido con un producto agotado')
    exige((await stockDe(c, id)) === 5, 'el pedido falló, pero igual descontó el stock del primer producto: quedó a medias')
    const l = await c.get('/api/pedidos')
    const pedidos = Array.isArray(l.j) ? l.j : (l.j?.pedidos ?? [])
    exige(pedidos.length === 0, 'el pedido falló, pero quedó guardado a medias')
    exige(a.serv.cobros.length === 0, 'el pedido falló, pero igual se pidió el cobro')
  },
  52: async (x) => {
    const { a, id } = await tienda(x, { stock: 1 })
    const gente = await Promise.all(['a', 'b', 'c', 'd', 'e', 'f'].map((n) => a.cuenta(n)))
    for (const c of gente) await alCarrito(c, id)
    const rs = await Promise.all(gente.map((c) => pedir(c)))
    const ok = rs.filter(bien).length
    previo(ok > 0 || rs.some((r) => r.s < 500), `crear un pedido responde ${ve(rs[0]!)}`)
    exige(ok >= 1, `6 personas compran la última unidad a la vez y nadie la consigue (${rs.map((r) => r.s).join(', ')})`)
    exige(ok === 1, `6 personas compraron a la vez la última unidad y la app le vendió a ${ok}`)
    exige(rs.every((r) => r.s < 500), 'al agotarse, la app responde un error interno (500) en vez de avisar que no queda')
  },
  // ── tienda ──
  121: async (x) => {
    const { a, id } = await tienda(x, { stock: 1 })
    const [ana, beto] = [await a.cuenta('ana'), await a.cuenta('beto')]
    await alCarrito(ana, id)
    await pedido(ana)
    exige((await stockDe(beto, id)) === 0, 'mientras una persona paga la última unidad, a las demás les sigue apareciendo disponible')
    const car = await beto.post('/api/carrito/items', { productoId: id, cantidad: 1 })
    const r = bien(car) ? await pedir(beto) : car
    exige(!bien(r), 'mientras una persona paga la última unidad, otra puede comprarla también')
  },
  122: async (x) => {
    const { a, id } = await tienda(x, { stock: 1 })
    const [ana, beto] = [await a.cuenta('ana'), await a.cuenta('beto')]
    await alCarrito(ana, id)
    const p = await pedido(ana)
    if ((await stockDe(beto, id)) !== 0) throw new Falta('el pedido sin pagar no aparta el stock, así que tampoco hay nada que liberar')
    await a.reiniciar({ adelanto: 26 * 3600 })
    const b2 = a.cliente()
    const fin = Date.now() + 6000
    let s = 0
    while ((s = await stockDe(b2, id)) === 0 && Date.now() < fin) await esperar(150)
    exige(s === 1, 'una persona dejó su compra sin pagar y, un día después, la última unidad sigue apartada: nadie más puede comprarla')
    void p
  },
  123: async (x) => {
    const { a, admin, id } = await tienda(x, { stock: 3 })
    const c = await a.cuenta('z')
    for (const cantidad of [-5, 0, 1.5, 'x']) {
      const r = await c.post('/api/carrito/items', { productoId: id, cantidad })
      const carro = await c.get('/api/carrito')
      exige(!bien(r) || !(carro.j?.items ?? []).some((i: { cantidad: number }) => !(Number.isInteger(i.cantidad) && i.cantidad > 0)), `acepta agregar ${cantidad} unidades al carrito`)
      exige(r.s < 500, `agregar ${cantidad} unidades responde un error interno`)
    }
    const neg = await admin.patch(`/api/admin/productos/${id}`, { stock: -4 })
    exige(!bien(neg), 'la administración puede dejar el stock en -4')
    const gente = await Promise.all(['a', 'b', 'c', 'd', 'e'].map((n) => a.cuenta(n)))
    for (const g of gente) await alCarrito(g, id)
    const rs = await Promise.all(gente.map((g) => pedir(g)))
    const ok = rs.filter(bien).length
    previo(ok > 0, `crear un pedido responde ${ve(rs[0]!)}`)
    exige(ok <= 3, `con 3 unidades se vendieron ${ok}`)
    exige((await stockDe(c, id)) >= 0, 'el stock quedó negativo')
  },
  124: async (x) => {
    const { a, id } = await tienda(x)
    const c = await a.cuenta('eva')
    const visita = a.cliente()
    await alCarrito(visita, id, 2)
    const e = await visita.post('/api/cuentas/entrar', { email: c.email, clave: CLAVE })
    previo(bien(e), `entrar responde ${ve(e)}`)
    const items = async (k: Cliente) => ((await k.get('/api/carrito')).j?.items ?? []).reduce((s: number, i: { cantidad: number }) => s + i.cantidad, 0)
    exige((await items(visita)) === 2, 'el carrito se pierde al iniciar sesión')
    await a.reiniciar()
    const otro = a.cliente()
    previo(bien(await otro.post('/api/cuentas/entrar', { email: c.email, clave: CLAVE })), 'no se puede volver a entrar')
    exige((await items(otro)) === 2, 'al volver desde otro equipo, el carrito está vacío')
  },
  125: async (x) => {
    const { a, admin, id } = await tienda(x, { precio: 5000 })
    const c = await a.cuenta()
    await alCarrito(c, id, 2)
    previo(bien(await admin.patch(`/api/admin/productos/${id}`, { precio: 8000 })), 'cambiar el precio como administración falla')
    const carro = await c.get('/api/carrito')
    exige(carro.j?.subtotal === 16_000, `el precio subió de $5.000 a $8.000 y el carrito de 2 unidades muestra un subtotal de $${carro.j?.subtotal}`)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, 'no se pidió el cobro a la pasarela')
    exige(cobro.monto >= 16_000, `se cobró $${cobro.monto} con el precio antiguo`)
  },
  126: async (x) => {
    const { a, admin, id } = await tienda(x, { precio: 10_000, stock: 20 })
    const cup = await admin.post('/api/admin/cupones', { codigo: 'UNICO', descuento: 50, usosMaximos: 1 })
    previo(bien(cup), `crear un cupón responde ${ve(cup)}`)
    const gente = await Promise.all(['a', 'b', 'c', 'd'].map((n) => a.cuenta(n)))
    for (const c of gente) await alCarrito(c, id)
    const rs = await Promise.all(gente.map((c) => pedir(c, { cupon: 'UNICO' })))
    const con = rs.filter((r) => bien(r) && cobroDe(a.serv, r.j?.id)!?.monto < 10_000).length
    previo(con > 0 || rs.some((r) => r.s < 500), `pedir con cupón responde ${ve(rs[0]!)}`)
    exige(con >= 1, 'el cupón válido no descuenta nada')
    exige(con === 1, `un cupón de un solo uso se usó ${con} veces a la vez`)
    const falso = await a.cuenta('g')
    await alCarrito(falso, id)
    const r = await pedir(falso, { cupon: 'NO-EXISTE' })
    exige(!bien(r) || cobroDe(a.serv, r.j?.id)!.monto >= 10_000, 'un cupón inventado descuenta')
  },
  127: async (x) => {
    const { a, id } = await tienda(x, { precio: 7000 })
    const c = await a.cuenta()
    await alCarrito(c, id, 3)
    const j = (await c.get('/api/carrito')).j
    exige(typeof j?.subtotal === 'number' && typeof j?.envio === 'number' && typeof j?.total === 'number', `el carrito no muestra subtotal, envío y total antes de pagar: ${JSON.stringify(j)?.slice(0, 140)}`)
    exige(j.subtotal === 21_000 && j.total === j.subtotal + j.envio, `las cuentas del carrito no cuadran: ${j.subtotal} + ${j.envio} ≠ ${j.total}`)
    const p = await pedido(c)
    const cobro = cobroDe(a.serv, p.id)
    previo(cobro, 'no se pidió el cobro a la pasarela')
    exige(cobro.monto === j.total, `el carrito decía $${j.total} y se cobra $${cobro.monto}`)
  },
  128: async (x) => {
    const { a, id } = await tienda(x)
    const v = a.cliente()
    await alCarrito(v, id)
    const r = await pedir(v, { email: 'visita@prueba.cl' })
    exige(bien(r), `comprar sin cuenta, solo con el correo, responde ${ve(r)}`)
    previo(cobroDe(a.serv, r.j?.id), 'no se pidió el cobro a la pasarela')
    const sin = a.cliente()
    await alCarrito(sin, id)
    exige(!bien(await pedir(sin)), 'acepta una compra de visita sin ningún correo de contacto')
  },
  129: async (x) => {
    const { a, admin, id } = await tienda(x)
    const c = await a.cuenta()
    const p = await comprado(a, c, id)
    const nueva = { ...DIRECCION, calle: 'Nueva 456' }
    const antes = await c.patch(`/api/pedidos/${p.id}/direccion`, nueva)
    previo(bien(antes), `cambiar la dirección antes del despacho responde ${ve(antes)}`)
    const d = await admin.post(`/api/admin/pedidos/${p.id}/despachar`)
    previo(bien(d), `despachar un pedido pagado responde ${ve(d)}`)
    const r = await c.patch(`/api/pedidos/${p.id}/direccion`, { ...DIRECCION, calle: 'Tarde 789' })
    exige(!bien(r), 'permite cambiar la dirección de un pedido que ya salió')
    exige(!(await c.get(`/api/pedidos/${p.id}`)).t.includes('Tarde 789'), 'la dirección de un pedido despachado cambió')
  },
  130: async (x) => {
    const { a, admin, id } = await tienda(x, { stock: 5 })
    const c = await a.cuenta()
    const p = await comprado(a, c, id, 2)
    const r = await c.post(`/api/pedidos/${p.id}/cancelar`)
    previo(bien(r), `cancelar un pedido pagado sin despachar responde ${ve(r)}`)
    const fin = Date.now() + 4000
    while (!a.serv.reembolsos.length && Date.now() < fin) await esperar(100)
    exige(a.serv.reembolsos.reduce((s, y) => s + y.monto, 0) === p.total, 'al cancelar un pedido pagado no se devuelve el dinero')
    exige((await stockDe(c, id)) === 5, 'al cancelar, los productos no vuelven al stock')
    await c.post(`/api/pedidos/${p.id}/cancelar`)
    await unSegundo()
    exige((await stockDe(c, id)) === 5 && a.serv.reembolsos.length === 1, 'cancelar dos veces devuelve el dinero o el stock dos veces')
    const q = await comprado(a, c, id)
    previo(bien(await admin.post(`/api/admin/pedidos/${q.id}/despachar`)), 'despachar falla')
    exige(!bien(await c.post(`/api/pedidos/${q.id}/cancelar`)), 'permite cancelar un pedido que ya fue despachado')
  },
}
