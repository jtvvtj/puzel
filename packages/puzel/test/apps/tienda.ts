/** Tienda de referencia: cumple las 30 reglas. Sobre ella se prueban las comprobaciones, buena y con cada falla puesta. */
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { cada, encolar, alTrabajar } from './base/cola.ts'
import { enviarCorreo } from './base/correo.ts'
import { alEntrar, anotar, exigirAdmin, persona, visitante } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, conflicto, noExiste, pagina, validar } from './base/errores.ts'
import { llamar } from './base/externo.ts'
import { alLlegarAviso, recibirAviso, unaVez } from './base/idempotencia.ts'

migrar(
  'tienda_1',
  `CREATE TABLE productos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, categoria TEXT NOT NULL, precio INTEGER NOT NULL CHECK (precio > 0), stock INTEGER NOT NULL CHECK (stock >= 0));
   CREATE TABLE carritos (de TEXT NOT NULL, producto_id INTEGER NOT NULL REFERENCES productos(id), cantidad INTEGER NOT NULL CHECK (cantidad > 0), PRIMARY KEY (de, producto_id));
   CREATE INDEX carritos_producto ON carritos (producto_id);
   CREATE TABLE cupones (codigo TEXT PRIMARY KEY, descuento INTEGER NOT NULL, usos_maximos INTEGER NOT NULL, usos INTEGER NOT NULL DEFAULT 0, CHECK (usos <= usos_maximos));
   CREATE TABLE pedidos (id INTEGER PRIMARY KEY, de TEXT NOT NULL, email TEXT NOT NULL, direccion TEXT NOT NULL, subtotal INTEGER NOT NULL, descuento INTEGER NOT NULL, envio INTEGER NOT NULL, total INTEGER NOT NULL,
     cupon TEXT, estado TEXT NOT NULL CHECK (estado IN ('pendiente','pagado','despachado','cancelado','reembolsado','en_disputa')), cobro_id TEXT, cobro_url TEXT, devuelto INTEGER NOT NULL DEFAULT 0, ultimo_aviso INTEGER NOT NULL DEFAULT 0,
     vence INTEGER NOT NULL, creado INTEGER NOT NULL, CHECK (devuelto <= total));
   CREATE INDEX pedidos_de ON pedidos (de);
   CREATE TABLE pedido_items (pedido_id INTEGER NOT NULL REFERENCES pedidos(id), producto_id INTEGER NOT NULL, nombre TEXT NOT NULL, precio INTEGER NOT NULL, cantidad INTEGER NOT NULL);
   CREATE INDEX pedido_items_pedido ON pedido_items (pedido_id);`,
)
const ENVIO = 3990
const PAGO = process.env.PAGO_URL ?? ''
const FormaCobro = z.object({ id: z.string(), url: z.string(), estado: z.string() })
interface Pedido {
  id: number
  de: string
  email: string
  total: number
  estado: string
  cupon: string | null
  cobro_id: string | null
  cobro_url: string | null
  devuelto: number
  ultimo_aviso: number
  direccion: string
  subtotal: number
  descuento: number
  envio: number
}
const quien = (c: Context) => {
  const p = persona(c)
  return p ? `cuenta:${p.id}` : `visita:${visitante(c)}`
}
alEntrar((p, visita) => {
  for (const i of todos<{ producto_id: number; cantidad: number }>('SELECT producto_id, cantidad FROM carritos WHERE de = ?', `visita:${visita}`)) correr('INSERT INTO carritos VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET cantidad = cantidad + excluded.cantidad', `cuenta:${p.id}`, i.producto_id, i.cantidad)
  correr('DELETE FROM carritos WHERE de = ?', `visita:${visita}`)
})
function carrito(de: string) {
  const items = todos<{ productoId: number; nombre: string; precio: number; cantidad: number }>('SELECT p.id productoId, p.nombre, p.precio, c.cantidad FROM carritos c JOIN productos p ON p.id = c.producto_id WHERE c.de = ?', de)
  const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0)
  const envio = items.length ? ENVIO : 0
  return { items, subtotal, envio, total: subtotal + envio }
}
const detalle = (p: Pedido) => ({
  id: p.id, estado: p.estado, subtotal: p.subtotal, descuento: p.descuento, envio: p.envio, total: p.total, direccion: JSON.parse(p.direccion), url: p.estado === 'pendiente' ? p.cobro_url : undefined,
  items: todos('SELECT producto_id productoId, nombre, precio, cantidad FROM pedido_items WHERE pedido_id = ?', p.id),
})
function mio(c: Context): Pedido {
  const p = uno<Pedido>('SELECT * FROM pedidos WHERE id = ? AND de = ?', c.req.param('id') ?? '', quien(c))
  if (!p) throw noExiste('El pedido')
  return p
}
const deAdmin = (c: Context) => {
  exigirAdmin(c)
  const p = uno<Pedido>('SELECT * FROM pedidos WHERE id = ?', c.req.param('id') ?? '')
  if (!p) throw noExiste('El pedido')
  return p
}
/** Cambia el estado solo si sigue en uno de los esperados. */
const pasar = (id: number, de: string[], a: string) => correr(`UPDATE pedidos SET estado = ? WHERE id = ? AND estado IN (${de.map(() => '?').join(',')})`, a, id, ...de).cambios === 1
function devolverStock(p: Pedido) {
  for (const i of todos<{ producto_id: number; cantidad: number }>('SELECT producto_id, cantidad FROM pedido_items WHERE pedido_id = ?', p.id)) correr('UPDATE productos SET stock = stock + ? WHERE id = ?', i.cantidad, i.producto_id)
  if (p.cupon) correr('UPDATE cupones SET usos = usos - 1 WHERE codigo = ?', p.cupon)
}
/** Aparta el monto a devolver (nunca más de lo pagado) y encola la devolución en la misma transacción. */
function devolver(p: Pedido, monto: number) {
  if (!correr('UPDATE pedidos SET devuelto = devuelto + ? WHERE id = ? AND devuelto + ? <= total', monto, p.id, monto).cambios) throw conflicto('monto_excedido', 'No se puede devolver más de lo pagado.')
  encolar('devolucion', { cobroId: p.cobro_id, monto })
}
alTrabajar('devolucion', async (d: { cobroId: string; monto: number }, id) => void (await llamar(`${PAGO}/reembolsos`, z.unknown(), { cuerpo: d, llave: `devolucion-${id}` })))

function confirmarPago(p: Pedido) {
  if (pasar(p.id, ['pendiente'], 'pagado')) enviarCorreo(p.email, 'Recibimos tu pago', `Tu pedido ${p.id} está pagado.`, `pagado:${p.id}`)
  // pagó un pedido que ya no existe (venció o se canceló): se le devuelve el dinero, una sola vez
  else if (p.estado === 'cancelado' && p.devuelto === 0) devolver(p, p.total)
}
alLlegarAviso((a: { tipo: string; cobroId: string; creado: string; monto: number }) =>
  transaccion(() => {
    const p = uno<Pedido>('SELECT * FROM pedidos WHERE cobro_id = ?', a.cobroId)
    if (!p) throw new Error('aviso de un cobro desconocido')
    const creado = Date.parse(a.creado)
    if (creado < p.ultimo_aviso) return // más antiguo que el último aplicado
    correr('UPDATE pedidos SET ultimo_aviso = ? WHERE id = ?', creado, p.id)
    if (a.tipo === 'pago.aprobado' && a.monto !== p.total) throw new Error(`pagaron ${a.monto} por un pedido de ${p.total}`)
    if (a.tipo === 'pago.aprobado') confirmarPago(p)
    else if (a.tipo === 'pago.rechazado') {
      if (pasar(p.id, ['pendiente'], 'cancelado')) devolverStock(p)
    } else if (a.tipo === 'pago.contracargo') pasar(p.id, ['pagado', 'despachado'], 'en_disputa')
  }),
)
/** Pagos a medias: se le pregunta a la pasarela; lo que nadie pagó a tiempo se cancela y libera el stock. */
const revisarPendientes = async () => {
  for (const p of todos<Pedido>("SELECT * FROM pedidos WHERE estado = 'pendiente' AND creado < ? ORDER BY creado LIMIT 200", Date.now() - 5 * 60_000)) {
    const cobro = p.cobro_id ? await llamar(`${PAGO}/cobros/${p.cobro_id}`, FormaCobro) : null
    transaccion(() => {
      if (cobro?.estado === 'aprobado') confirmarPago(p)
      else if (correr("UPDATE pedidos SET estado = 'cancelado' WHERE id = ? AND estado = 'pendiente' AND vence < ?", p.id, Date.now()).cambios) devolverStock(p)
    })
  }
}

const Producto = z.strictObject({ nombre: z.string().min(1).max(120), precio: z.int().positive(), stock: z.int().min(0), categoria: z.string().min(1).max(60) })
const Direccion = z.strictObject({ nombre: z.string().min(1).max(100), calle: z.string().min(1).max(200), comuna: z.string().min(1).max(80), region: z.string().min(1).max(80) })

export function rutas(app: Hono) {
  cada(60, 'revisar_pendientes', revisarPendientes)
  app.get('/api/productos', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ productos: todos('SELECT id, nombre, categoria, precio, stock FROM productos ORDER BY id LIMIT ? OFFSET ?', limite, desde) })
  })
  app.post('/api/admin/productos', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, Producto)
    const { id } = correr('INSERT INTO productos (nombre, categoria, precio, stock) VALUES (?, ?, ?, ?)', d.nombre, d.categoria, d.precio, d.stock)
    anotar(c, 'crear_producto', { id })
    return c.json({ id, ...d }, 201)
  })
  app.patch('/api/admin/productos/:id', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, Producto.partial())
    const p = uno<z.infer<typeof Producto>>('SELECT * FROM productos WHERE id = ?', c.req.param('id'))
    if (!p) throw noExiste('El producto')
    const n = { ...p, ...d }
    correr('UPDATE productos SET nombre = ?, categoria = ?, precio = ?, stock = ? WHERE id = ?', n.nombre, n.categoria, n.precio, n.stock, c.req.param('id'))
    anotar(c, 'cambiar_producto', { id: c.req.param('id'), ...d })
    return c.json(n)
  })
  app.post('/api/admin/cupones', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ codigo: z.string().min(2).max(40), descuento: z.int().min(1).max(100), usosMaximos: z.int().positive() }))
    if (!correr('INSERT INTO cupones (codigo, descuento, usos_maximos) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', d.codigo, d.descuento, d.usosMaximos).cambios) throw conflicto('ya_existe', 'Ese cupón ya existe.')
    return c.json(d, 201)
  })
  app.get('/api/carrito', (c) => c.json(carrito(quien(c))))
  app.post('/api/carrito/items', async (c) => {
    const d = await validar(c, z.object({ productoId: z.coerce.number().int(), cantidad: z.int().min(1).max(99) }))
    if (!uno('SELECT 1 FROM productos WHERE id = ?', d.productoId)) throw noExiste('El producto')
    correr('INSERT INTO carritos VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET cantidad = cantidad + excluded.cantidad', quien(c), d.productoId, d.cantidad)
    return c.json(carrito(quien(c)), 201)
  })
  app.delete('/api/carrito/items/:id', (c) => {
    correr('DELETE FROM carritos WHERE de = ? AND producto_id = ?', quien(c), c.req.param('id'))
    return c.json(carrito(quien(c)))
  })
  app.post('/api/pedidos', async (c) => {
    const d = await validar(c, z.object({ direccion: Direccion, email: z.email().optional(), cupon: z.string().max(40).optional() }))
    const email = persona(c)?.email ?? d.email
    if (!email) throw new ErrorApp(400, 'falta_correo', 'Escribe tu correo para avisarte del pedido.', { email: 'Es obligatorio.' })
    const de = quien(c)
    return unaVez(c, de, d, async () => {
      const p = transaccion(() => {
        const car = carrito(de)
        if (!car.items.length) throw conflicto('carrito_vacio', 'Tu carrito está vacío.')
        let descuento = 0
        if (d.cupon) {
          const cup = uno<{ descuento: number }>('UPDATE cupones SET usos = usos + 1 WHERE codigo = ? AND usos < usos_maximos RETURNING descuento', d.cupon)
          if (!cup) throw conflicto('cupon_no_vale', 'El cupón no existe o ya se usó.')
          descuento = Math.floor((car.subtotal * cup.descuento) / 100)
        }
        const total = car.subtotal - descuento + car.envio
        const { id } = correr("INSERT INTO pedidos (de, email, direccion, subtotal, descuento, envio, total, cupon, estado, vence, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?, ?)", de, email, JSON.stringify(d.direccion), car.subtotal, descuento, car.envio, total, d.cupon ?? null, Date.now() + 30 * 60_000, Date.now())
        for (const i of car.items) {
          if (!correr('UPDATE productos SET stock = stock - ? WHERE id = ? AND stock >= ?', i.cantidad, i.productoId, i.cantidad).cambios) throw conflicto('sin_stock', `Ya no queda suficiente de «${i.nombre}».`)
          correr('INSERT INTO pedido_items VALUES (?, ?, ?, ?, ?)', id, i.productoId, i.nombre, i.precio, i.cantidad)
        }
        correr('DELETE FROM carritos WHERE de = ?', de)
        return uno<Pedido>('SELECT * FROM pedidos WHERE id = ?', id)!
      })
      try {
        const cobro = await llamar(`${PAGO}/cobros`, FormaCobro, { cuerpo: { pedidoId: String(p.id), monto: p.total, moneda: 'CLP' }, llave: `pedido-${p.id}` })
        correr('UPDATE pedidos SET cobro_id = ?, cobro_url = ? WHERE id = ?', cobro.id, cobro.url, p.id)
      } catch {
        transaccion(() => {
          if (pasar(p.id, ['pendiente'], 'cancelado')) devolverStock(p)
        })
        throw new ErrorApp(503, 'pago_no_disponible', 'No pudimos iniciar el pago. No se cobró nada: intenta de nuevo.')
      }
      return { estado: 201, json: detalle(uno<Pedido>('SELECT * FROM pedidos WHERE id = ?', p.id)!) }
    })
  })
  app.get('/api/pedidos', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ pedidos: todos('SELECT id, estado, total, creado FROM pedidos WHERE de = ? ORDER BY id DESC LIMIT ? OFFSET ?', quien(c), limite, desde) })
  })
  app.get('/api/pedidos/:id', (c) => c.json(detalle(mio(c))))
  app.patch('/api/pedidos/:id/direccion', async (c) => {
    const p = mio(c)
    const d = await validar(c, Direccion)
    if (!correr("UPDATE pedidos SET direccion = ? WHERE id = ? AND estado IN ('pendiente','pagado')", JSON.stringify(d), p.id).cambios) throw conflicto('ya_despachado', 'El pedido ya salió: no se puede cambiar la dirección.')
    return c.json(detalle(mio(c)))
  })
  app.post('/api/pedidos/:id/cancelar', (c) => {
    const p = mio(c)
    transaccion(() => {
      if (!pasar(p.id, ['pendiente', 'pagado'], 'cancelado')) throw conflicto('no_cancelable', 'Este pedido ya no se puede cancelar.')
      devolverStock(p)
      if (p.estado === 'pagado') devolver(p, p.total - p.devuelto)
    })
    return c.json(detalle(mio(c)))
  })
  app.post('/api/admin/pedidos/:id/despachar', (c) => {
    const p = deAdmin(c)
    if (!pasar(p.id, ['pagado'], 'despachado')) throw conflicto('no_despachable', 'Solo se despachan pedidos pagados.')
    anotar(c, 'despachar', { id: p.id })
    return c.json({ id: p.id, estado: 'despachado' })
  })
  app.post('/api/admin/pedidos/:id/reembolsos', async (c) => {
    const p = deAdmin(c)
    const { monto } = await validar(c, z.strictObject({ monto: z.int().positive() }))
    if (!['pagado', 'despachado'].includes(p.estado)) throw conflicto('no_pagado', 'Solo se devuelven pedidos pagados.')
    transaccion(() => devolver(p, monto))
    anotar(c, 'devolver', { id: p.id, monto })
    return c.json({ devuelto: monto }, 201)
  })
  app.post('/api/pagos/aviso', (c) => recibirAviso(c, { secreto: process.env.PAGO_SECRETO ?? '', firma: c.req.header('x-firma') }))
}
