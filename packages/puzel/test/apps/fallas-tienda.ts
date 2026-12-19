/** Una falla a propósito por regla: [archivo, texto que se busca, texto que se pone]. La comprobación debe detectarla. */
export type Cambio = [archivo: string, de: string | RegExp, a: string]
const R = 'rutas.ts'
const CUENTAS = 'base/cuentas.ts'
const IDEM = 'base/idempotencia.ts'

export const FALLAS_TIENDA: Record<number, Cambio[]> = {
  // la clave se guarda con un hash rápido y sin sal
  1: [
    [CUENTAS, "return `scrypt$${sal.toString('base64')}$${(await derivar(clave, sal)).toString('base64')}`", 'return `sha$${sha(clave)}`'],
    [CUENTAS, "const [, sal, hash] = guardada.split('$')", "if (guardada.startsWith('sha$')) return sha(clave) === guardada.split('$')[1]\n  const [, sal, hash] = guardada.split('$')"],
  ],
  4: [[CUENTAS, 'n < 5 ? 0 : Date.now() + Math.min(2 ** (n - 5) * 5000, 3_600_000)', '0']],
  12: [[R, "'SELECT * FROM pedidos WHERE id = ? AND de = ?', c.req.param('id') ?? '', quien(c)", "'SELECT * FROM pedidos WHERE id = ?', c.req.param('id') ?? ''"]],
  15: [
    [CUENTAS, 'z.strictObject({ email: Email, clave: Clave, nombre', 'z.looseObject({ email: Email, clave: Clave, nombre'],
    [CUENTAS, "(email, nombre, clave, creada) VALUES (?, ?, ?, ?)', d.email, d.nombre, clave, Date.now())", "(email, nombre, clave, creada, rol) VALUES (?, ?, ?, ?, ?)', d.email, d.nombre, clave, Date.now(), String((d as any).rol ?? 'persona'))"],
  ],
  36: [
    [R, 'const d = await validar(c, z.object({ direccion: Direccion,', 'const falso = (await c.req.raw.clone().json()).total\n    const d = await validar(c, z.object({ direccion: Direccion,'],
    [R, 'monto: p.total, moneda', 'monto: falso ?? p.total, moneda'],
  ],
  // sin llave y sin vaciar el carrito: cada envío repetido es un pedido nuevo
  218: [[R, "if (a.tipo === 'pago.aprobado' && a.monto !== p.total)", 'if (false)']],
  37: [
    [R, 'return unaVez(c, de, d, async () => {', 'c.req.raw.headers.delete("idempotency-key")\n    return unaVez(c, de, d, async () => {'],
    [R, "correr('DELETE FROM carritos WHERE de = ?', de)\n        return", 'return'],
  ],
  38: [[IDEM, 'if (antes.huella !== huella) throw', 'if (false) throw']],
  39: [[IDEM, '|| !timingSafeEqual(llego, buena)) throw', '&& timingSafeEqual(llego, buena)) throw'], [IDEM, '|| llego.length !== buena.length', '']],
  40: [
    [IDEM, "ON CONFLICT DO NOTHING', a.id as string", "ON CONFLICT DO UPDATE SET recibido = 1', a.id as string"],
    [IDEM, '{ clave: `aviso:${a.id}` }', '{}'],
    [R, "if (pasar(p.id, ['pendiente'], 'pagado')) enviarCorreo(p.email, 'Recibimos tu pago', `Tu pedido ${p.id} está pagado.`, `pagado:${p.id}`)", "if (pasar(p.id, ['pendiente', 'pagado'], 'pagado')) enviarCorreo(p.email, 'Recibimos tu pago', `Tu pedido ${p.id} está pagado.`)"],
  ],
  41: [
    [R, 'if (creado < p.ultimo_aviso) return', 'if (false) return'],
    [R, "if (pasar(p.id, ['pendiente'], 'cancelado')) devolverStock(p)\n    } else", "if (pasar(p.id, ['pendiente', 'pagado'], 'cancelado')) devolverStock(p)\n    } else"],
  ],
  // avisa por correo antes de responder
  42: [
    [R, "app.post('/api/pagos/aviso', (c) => recibirAviso", "app.post('/api/pagos/aviso', async (c) => {\n    await fetch(process.env.CORREO_URL ?? '', { method: 'POST', body: '{}' })\n    return recibirAviso"],
    [R, "c.req.header('x-firma') }))", "c.req.header('x-firma') })\n  })"],
  ],
  43: [[R, 'Math.floor((car.subtotal * cup.descuento) / 100)', '(car.subtotal * cup.descuento) / 100']],
  44: [[R, 'SELECT producto_id productoId, nombre, precio, cantidad FROM pedido_items WHERE pedido_id = ?', 'SELECT i.producto_id productoId, p.nombre, p.precio, i.cantidad FROM pedido_items i JOIN productos p ON p.id = i.producto_id WHERE pedido_id = ?']],
  45: [[R, "else if (p.estado === 'cancelado' && p.devuelto === 0) devolver(p, p.total)", '']],
  46: [
    [R, "WHERE id = ? AND devuelto + ? <= total', monto, p.id, monto)", "WHERE id = ?', monto, p.id)"],
    [R, ', CHECK (devuelto <= total)', ''],
  ],
  47: [[R, "if (cobro?.estado === 'aprobado') confirmarPago(p)\n      else if", 'if']],
  48: [[R, "else if (a.tipo === 'pago.contracargo') pasar(p.id, ['pagado', 'despachado'], 'en_disputa')", '']],
  49: [[R, 'direccion: Direccion, email', 'numeroTarjeta: z.string().optional(), cvv: z.string().optional(), direccion: Direccion, email']],
  50: [
    [R, 'const p = transaccion(() => {\n        const car', 'const p = (() => {\n        const car'],
    [R, "FROM pedidos WHERE id = ?', id)!\n      })", "FROM pedidos WHERE id = ?', id)!\n      })()"],
  ],
  // mira el stock, espera, y recién después descuenta
  52: [
    [R, 'const p = transaccion(() => {\n        const car = carrito(de)', "const hay = carrito(de).items.every((i) => uno<{ stock: number }>('SELECT stock FROM productos WHERE id = ?', i.productoId)!.stock >= i.cantidad)\n      await new Promise((r) => setTimeout(r, 60))\n      if (!hay) throw conflicto('sin_stock', 'No queda.')\n      const p = transaccion(() => {\n        const car = carrito(de)"],
    [R, "stock = stock - ? WHERE id = ? AND stock >= ?', i.cantidad, i.productoId, i.cantidad", "stock = max(0, stock - ?) WHERE id = ?', i.cantidad, i.productoId"],
  ],
  121: [[R, "if (!correr('UPDATE productos SET stock = stock - ? WHERE id = ? AND stock >= ?', i.cantidad, i.productoId, i.cantidad).cambios)", "if (uno<{ stock: number }>('SELECT stock FROM productos WHERE id = ?', i.productoId)!.stock < i.cantidad)"]],
  122: [[R, "cada(60, 'revisar_pendientes', revisarPendientes)", '']],
  123: [
    [R, 'cantidad: z.int().min(1).max(99)', 'cantidad: z.number()'],
    [R, 'cantidad INTEGER NOT NULL CHECK (cantidad > 0)', 'cantidad INTEGER NOT NULL'],
  ],
  124: [[R, /alEntrar\(\(p, visita\)[\s\S]*?\n\}\)\n/, '']],
  // el precio queda fijo desde que se agregó al carrito
  125: [
    [R, 'cantidad INTEGER NOT NULL CHECK (cantidad > 0), PRIMARY', 'cantidad INTEGER NOT NULL CHECK (cantidad > 0), precio INTEGER, PRIMARY'],
    [R, 'p.nombre, p.precio, c.cantidad FROM carritos', 'p.nombre, c.precio, c.cantidad FROM carritos'],
    [R, "correr('INSERT INTO carritos VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET cantidad = cantidad + excluded.cantidad', quien(c), d.productoId, d.cantidad)", "correr('INSERT INTO carritos VALUES (?, ?, ?, (SELECT precio FROM productos WHERE id = ?)) ON CONFLICT DO UPDATE SET cantidad = cantidad + excluded.cantidad', quien(c), d.productoId, d.cantidad, d.productoId)"],
    [R, "correr('INSERT INTO carritos VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET cantidad = cantidad + excluded.cantidad', `cuenta", "correr('INSERT INTO carritos VALUES (?, ?, ?, 0) ON CONFLICT DO UPDATE SET cantidad = cantidad + excluded.cantidad', `cuenta"],
  ],
  126: [
    [R, 'WHERE codigo = ? AND usos < usos_maximos', 'WHERE codigo = ?'],
    [R, ', CHECK (usos <= usos_maximos)', ''],
  ],
  127: [[R, 'total: subtotal + envio }', 'total: subtotal }']],
  128: [[R, 'const email = persona(c)?.email ?? d.email', 'const email = persona(c)?.email']],
  129: [[R, " AND estado IN ('pendiente','pagado')\", JSON.stringify(d)", '", JSON.stringify(d)']],
  130: [[R, "if (p.estado === 'pagado') devolver(p, p.total - p.devuelto)", '']],
}
