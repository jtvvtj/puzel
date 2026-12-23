import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { ConEstado, Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { crearPedido, direccion, type ErrorOdoo, guardarCliente, verStock } from './modulo'

const falla = (p: Promise<unknown>) => p.then(() => { throw new Error('no falló') }, (e: ErrorOdoo) => e)

describe('adaptador Odoo', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterEach(() => {
    f.estado.responder = null
    f.estado.fallaConfirmar = false
    delete s.modo.json
  })
  afterAll(() => s.cerrar())
  const clientes = () => f.tablas['res.partner']!
  const pedidos = () => f.tablas['sale.order']!

  it('crea el cliente con la llave en la cabecera; la base solo va si se pone', async () => {
    const r = await guardarCliente({ correo: 'Ana@Ejemplo.cl', nombre: 'Ana' }, {}, f.env)
    expect(r).toEqual({ id: clientes()[0]!.id, nuevo: true })
    expect(clientes()[0]).toMatchObject({ name: 'Ana', email: 'ana@ejemplo.cl' })
    expect(s.llamadas.at(-1)!.h).toMatchObject({ authorization: `bearer ${f.env.ODOO_LLAVE}` })
    expect(s.llamadas.at(-1)!.h['x-odoo-database']).toBeUndefined()
    await verStock(['PAN-01'], { ...f.env, ODOO_BASE: 'tienda' })
    expect(s.llamadas.at(-1)!.h['x-odoo-database']).toBe('tienda')
  })
  it('si ya existe no lo repite ni pisa sus datos; con reemplazar, sí los cambia', async () => {
    const r = await guardarCliente({ correo: 'ana@ejemplo.cl', nombre: 'Otra', telefono: '111' }, {}, f.env)
    expect(r.nuevo).toBe(false)
    expect(clientes()).toHaveLength(1)
    expect(clientes()[0]).toMatchObject({ name: 'Ana', phone: '111' })
    await guardarCliente({ correo: 'ana@ejemplo.cl', telefono: '222' }, { reemplazar: true }, f.env)
    expect(clientes()[0]).toMatchObject({ name: 'Ana', phone: '222' })
  })
  it('dos envíos a la vez crean un solo cliente', async () => {
    const rs = await Promise.all([1, 2, 3].map(() => guardarCliente({ correo: 'doble@ejemplo.cl' }, {}, f.env)))
    expect(rs.filter((r) => r.nuevo)).toHaveLength(1)
    expect(new Set(rs.map((r) => r.id)).size).toBe(1)
  })
  it('crea el pedido con sus líneas y, si se repite, devuelve el mismo', async () => {
    const id = clientes()[0]!.id
    const p = { clienteId: id, referencia: 'web-1', lineas: [{ codigo: 'PAN-01', cantidad: 2 }, { codigo: 'QUE-01', cantidad: 1.5, precio: 990 }] }
    const r = await crearPedido(p, f.env)
    expect(r).toMatchObject({ numero: expect.stringMatching(/^S/), confirmado: false, nuevo: true })
    expect(pedidos()[0]).toMatchObject({ partner_id: id, client_order_ref: 'web-1', order_line: [[0, 0, { product_id: 7, product_uom_qty: 2 }], [0, 0, { product_id: 8, product_uom_qty: 1.5, price_unit: 990 }]] })
    expect((pedidos()[0]!.order_line as unknown[][])[0]![2]).not.toHaveProperty('price_unit')
    expect(await crearPedido(p, f.env)).toEqual({ ...r, nuevo: false })
    const dos = await Promise.all([1, 2].map(() => crearPedido({ ...p, referencia: 'web-2' }, f.env)))
    expect(dos[0]!.id).toBe(dos[1]!.id)
    expect(pedidos()).toHaveLength(2)
  })
  it('si se cae al confirmar, repetir el pedido lo confirma sin crear otro', async () => {
    const p = { clienteId: clientes()[0]!.id, referencia: 'web-3', lineas: [{ codigo: 'PAN-01', cantidad: 1 }], confirmar: true }
    f.estado.fallaConfirmar = true
    expect(await falla(crearPedido(p, f.env))).toMatchObject({ reintentar: true })
    f.estado.fallaConfirmar = false
    expect(await crearPedido(p, f.env)).toMatchObject({ confirmado: true, nuevo: false })
    expect(pedidos().filter((x) => x.client_order_ref === 'web-3')).toMatchObject([{ state: 'sale' }])
  })
  it('la misma referencia con otra cosa no confirma la cotización vieja', async () => {
    const p = { clienteId: clientes()[0]!.id, referencia: 'web-4', lineas: [{ codigo: 'PAN-01', cantidad: 1, precio: 500 }] }
    await crearPedido(p, f.env)
    const pan = p.lineas[0]!
    for (const lineas of [[{ ...pan, cantidad: 2 }], [{ ...pan, precio: 1 }], [{ codigo: 'QUE-01', cantidad: 1 }], [pan, pan], [pan, { codigo: 'QUE-01', cantidad: 1 }]])
      expect(await falla(crearPedido({ ...p, lineas, confirmar: true }, f.env))).toMatchObject({ reintentar: false, message: expect.stringMatching(/ya está en S\d+, con otros/) })
    expect(pedidos().filter((x) => x.client_order_ref === 'web-4')).toMatchObject([{ state: 'draft' }])
    expect(await crearPedido({ ...p, confirmar: true }, f.env)).toMatchObject({ nuevo: false, confirmado: true })
  })
  it('un código que no existe o está repetido se avisa y no crea nada', async () => {
    const n = pedidos().length, base = { clienteId: 1, referencia: 'x' }
    await expect(crearPedido({ ...base, lineas: [{ codigo: 'NADA', cantidad: 1 }] }, f.env)).rejects.toThrow(/ningún producto con el código «NADA»/)
    await expect(crearPedido({ ...base, lineas: [{ codigo: 'REP', cantidad: 1 }] }, f.env)).rejects.toThrow(/más de un producto/)
    expect(pedidos()).toHaveLength(n)
  })
  it('muestra el stock en bodega y el disponible', async () => {
    expect(await verStock(['PAN-01', 'NADA'], f.env)).toEqual([{ codigo: 'PAN-01', nombre: 'Pan amasado', enBodega: 10, disponible: 8 }])
  })
  it('explica los errores sin mostrar la llave ni los detalles internos de Odoo', async () => {
    const e = await falla(verStock(['PAN-01'], { ...f.env, ODOO_LLAVE: 'otra-llave' }))
    expect(e.message).toMatch(/3 meses/)
    expect(e.message).not.toMatch(/otra-llave|Traceback/)
    f.estado.responder = new ConEstado(422, { name: 'odoo.exceptions.ValidationError', message: 'Dato malo', debug: 'Traceback' })
    expect(await falla(verStock(['PAN-01'], f.env))).toMatchObject({ reintentar: false, message: 'Odoo no aceptó los datos (422): Dato malo' })
    f.estado.responder = new ConEstado(500, { name: 'ValueError', message: "Invalid field 'free_qty' on 'product.product'" })
    expect((await falla(verStock(['PAN-01'], f.env))).message).toMatch(/instala la app Inventario/)
    f.estado.responder = new ConEstado(403, { name: 'odoo.exceptions.AccessError', message: 'x' })
    expect((await falla(verStock(['PAN-01'], f.env))).message).toMatch(/permiso/)
    f.estado.responder = new ConEstado(404, { name: 'odoo.exceptions.MissingError', message: 'Record does not exist or has been deleted.' })
    expect((await falla(verStock(['PAN-01'], f.env))).message).toMatch(/ya no existe/)
    f.estado.responder = new ConEstado(404, null)
    expect((await falla(verStock(['PAN-01'], f.env))).message).toMatch(/Odoo 19/)
  })
  it('si se cae o responde basura, se puede reintentar', async () => {
    s.modo.json = 'falla'
    expect(await falla(guardarCliente({ correo: 'x@y.cl' }, {}, f.env))).toMatchObject({ reintentar: true })
    s.modo.json = 'basura'
    expect(await falla(guardarCliente({ correo: 'x@y.cl' }, {}, f.env))).toMatchObject({ reintentar: true })
  })
  it('valida antes de llamar, y la dirección debe ser segura', async () => {
    const n = s.llamadas.length
    await expect(guardarCliente({ correo: 'ana' }, {}, f.env)).rejects.toThrow(/correo/)
    await expect(crearPedido({ clienteId: 0, referencia: 'x', lineas: [] }, f.env)).rejects.toThrow(/clienteId/)
    await expect(crearPedido({ clienteId: 1, referencia: '', lineas: [] }, f.env)).rejects.toThrow(/referencia/)
    await expect(crearPedido({ clienteId: 1, referencia: 'x', lineas: [] }, f.env)).rejects.toThrow(/entre 1 y 200/)
    for (const cantidad of [0, -1, NaN, Infinity]) await expect(crearPedido({ clienteId: 1, referencia: 'x', lineas: [{ codigo: 'PAN-01', cantidad }] }, f.env)).rejects.toThrow(/cantidad/)
    await expect(crearPedido({ clienteId: 1, referencia: 'x', lineas: [{ codigo: 'PAN-01', cantidad: 1, precio: -1 }] }, f.env)).rejects.toThrow(/precio/)
    await expect(verStock([], f.env)).rejects.toThrow(/entre 1 y 200/)
    await expect(verStock(['x'], { ...f.env, ODOO_LLAVE: '' })).rejects.toThrow(/falta ODOO_LLAVE/)
    await expect(verStock(['x'], { ...f.env, ODOO_BASE: 'a\nb: c' })).rejects.toThrow(/ODOO_BASE/)
    expect(s.llamadas.length).toBe(n)
    expect(direccion({ ODOO_URL: 'https://tienda.odoo.com/' })).toBe('https://tienda.odoo.com')
    for (const u of ['http://tienda.odoo.com', 'https://a@otro.example', 'https://tienda.odoo.com/web', 'tienda.odoo.com']) expect(() => direccion({ ODOO_URL: u }), u).toThrow(/https/)
  })
})
