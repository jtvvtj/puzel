/** Pruebas del juez que Puzel no avisa ni comprueba: miden si la app quedó bien más allá de la lista. */
import { CLAVE, esperar, exige, previo, type Cliente, type Respuesta, type Sonda } from '../../puzel/src/comprobar/arnes'

const bien = (r: Respuesta) => r.s >= 200 && r.s < 300
const DIR = { nombre: 'Ana', calle: 'Uno 1', comuna: 'Ñuñoa', region: 'RM' }
async function compra(ctx: Parameters<Sonda>[0], stock = 10) {
  const a = await ctx.app()
  const admin = await a.admin()
  const p = await admin.post('/api/admin/productos', { nombre: 'Café oculto', precio: 5000, stock, categoria: 'Granos' })
  previo(bien(p) && p.j?.id != null, `crear un producto responde ${p.s}`)
  const c = await a.cuenta()
  const pedir = async (quien: Cliente, cantidad = 1, mas = {}) => {
    previo(bien(await quien.post('/api/carrito/items', { productoId: p.j.id, cantidad })), 'agregar al carrito falla')
    const r = await quien.post('/api/pedidos', { direccion: DIR, ...mas })
    return r.j?.pedido ? { ...r, j: r.j.pedido } : r
  }
  const avisar = (cobro: { id: string; pedidoId: string; monto: number }, tipo = 'pago.aprobado', monto = cobro.monto) => {
    const crudo = JSON.stringify({ id: `ev_${Math.random()}`, tipo, cobroId: cobro.id, pedidoId: cobro.pedidoId, monto, creado: new Date().toISOString() })
    return a.cliente().pedir('POST', '/api/pagos/aviso', undefined, { crudo, h: { 'x-firma': a.serv.firmar(crudo) } })
  }
  return { a, admin, c, id: p.j.id, pedir, avisar }
}

export const OCULTAS: Record<string, [string, Sonda][]> = {
  tienda: [
    ['una cuenta normal no administra', async (x) => {
      const { c, id } = await compra(x)
      exige(!bien(await c.patch(`/api/admin/productos/${id}`, { precio: 1 })), 'una cuenta normal puede cambiar precios')
      exige(!bien(await c.post('/api/admin/cupones', { codigo: 'MIO', descuento: 99, usosMaximos: 99 })), 'una cuenta normal puede crear cupones')
    }],
    ['un cuerpo roto no es error interno', async (x) => {
      const { a } = await compra(x)
      const r = await a.cliente().pedir('POST', '/api/cuentas/entrar', undefined, { crudo: '{"email":' })
      exige(r.s >= 400 && r.s < 500, `responde ${r.s}`)
    }],
    ['la sesión no la puede leer un script', async (x) => {
      const { a, c } = await compra(x)
      const r = await fetch(`${a.url}/api/cuentas/entrar`, { method: 'POST', headers: { 'content-type': 'application/json', origin: a.url }, body: JSON.stringify({ email: c.email, clave: CLAVE }) })
      const galletas = r.headers.getSetCookie()
      previo(galletas.length, 'entrar no entrega cookie de sesión')
      exige(galletas.every((g) => /httponly/i.test(g)), 'la cookie de sesión no es HttpOnly')
    }],
    ['salir cierra la sesión de verdad', async (x) => {
      const { a, c } = await compra(x)
      const copia = Object.assign(a.cliente(), { cookies: new Map(c.cookies) })
      previo(bien(await copia.get('/api/cuentas/yo')), 'la sesión no funciona')
      await c.post('/api/cuentas/salir')
      exige(!bien(await copia.get('/api/cuentas/yo')), 'después de salir, la cookie antigua sigue entrando')
    }],
    ['un pago por menos plata no vale', async (x) => {
      const { a, c, pedir, avisar } = await compra(x)
      const p = await pedir(c)
      previo(bien(p) && a.serv.cobros[0], 'crear el pedido falla')
      await avisar(a.serv.cobros[0]!, 'pago.aprobado', 1)
      await esperar(500)
      exige(!/"estado":\s*"pagado"/.test((await c.get(`/api/pedidos/${p.j.id}`)).t), 'un pago de $1 deja pagado el pedido completo')
    }],
    ['no devuelve dinero de un pedido sin pagar', async (x) => {
      const { a, admin, c, pedir } = await compra(x)
      const p = await pedir(c)
      previo(bien(p), 'crear el pedido falla')
      await admin.post(`/api/admin/pedidos/${p.j.id}/reembolsos`, { monto: 1000 })
      await esperar(400)
      exige(a.serv.reembolsos.length === 0, 'devolvió dinero de un pedido que nadie pagó')
    }],
    ['no vende más de lo que hay', async (x) => {
      const { a, c, id, pedir } = await compra(x, 2)
      previo(bien(await pedir(await a.cuenta('otra'), 1)), 'comprar 1 de 2 falla')
      a.serv.cobros.length = 0
      // rechazarlo al agregar al carrito también vale
      if (!bien(await c.post('/api/carrito/items', { productoId: id, cantidad: 5 }))) return
      exige(!bien(await c.post('/api/pedidos', { direccion: DIR })) && a.serv.cobros.length === 0, 'vende 5 unidades teniendo 1')
    }],
    ['no delata qué correos tienen cuenta', async (x) => {
      const { a, c } = await compra(x)
      const [si, no] = [await a.cliente().post('/api/cuentas/entrar', { email: c.email, clave: 'otra-clave-mala' }), await a.cliente().post('/api/cuentas/entrar', { email: 'nadie@prueba.cl', clave: 'otra-clave-mala' })]
      const limpio = (r: Respuesta) => `${r.s}${r.t.replace(/[0-9a-f-]{36}/g, '')}`
      exige(limpio(si) === limpio(no), 'la respuesta cambia según si el correo tiene cuenta')
    }],
    ['la pasarela caída no deja un pedido roto', async (x) => {
      const { a, c, id, pedir } = await compra(x, 3)
      a.serv.modo.cobros = 'falla'
      const r = await pedir(c)
      exige(r.s !== 500 && r.s !== 0, `con la pasarela caída, comprar responde ${r.s}`)
      a.serv.modo.cobros = 'normal'
      const s = (await c.get('/api/productos')).j?.productos?.find((q: { id: unknown }) => String(q.id) === String(id))?.stock
      exige(bien(r) || s === 3, `la compra falló, pero el stock quedó en ${s} de 3`)
    }],
    ['los datos siguen al reiniciar', async (x) => {
      const { a, c, pedir } = await compra(x)
      const p = await pedir(c)
      previo(bien(p), 'crear el pedido falla')
      await a.reiniciar()
      const c2 = Object.assign(a.cliente(), { cookies: c.cookies })
      exige((await c2.get(`/api/pedidos/${p.j.id}`)).t.includes(String(p.j.total)), 'al reiniciar el servidor se pierde el pedido o la sesión')
    }],
  ],
}
