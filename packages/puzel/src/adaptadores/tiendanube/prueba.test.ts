import { createHmac } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { firmarAviso, LLAVES_FALSAS, montarFalso } from './falso'
import { cambiarCodigo, consultarPedido, crearProducto, enlaceInstalar, listarPedidos, listarProductos, primeraVez, registrarAviso, verificarAviso } from './modulo'

describe('adaptador Tiendanube', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('instalación: enlace con estado, y el código se cambia por el token y el id de la tienda', async () => {
    const estado = 'a1b2c3d4e5f6a7b8c9d0'
    expect(enlaceInstalar(estado, { TIENDANUBE_APP_ID: '123' })).toBe(`https://www.tiendanube.com/apps/123/authorize?state=${estado}`)
    expect(() => enlaceInstalar('corto', f.env)).toThrow(/al azar/)
    expect(() => enlaceInstalar(estado, { TIENDANUBE_APP_ID: 'mi-app' })).toThrow(/números/)
    const t = await cambiarCodigo(f.codigo, f.env)
    expect(t).toEqual({ token: LLAVES_FALSAS.TIENDANUBE_ACCESS_TOKEN, tiendaId: '789', permisos: ['read_orders', 'write_products'] })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/apps/authorize/token')
    expect(ll.cuerpo).toMatchObject({ client_id: '123', grant_type: 'authorization_code', code: f.codigo })
    expect(ll.h['user-agent']).toBe(LLAVES_FALSAS.TIENDANUBE_USER_AGENT)
    await expect(cambiarCodigo('codigo-viejo', f.env)).rejects.toThrow(/venció/)
    const e = await cambiarCodigo(f.codigo, { ...f.env, TIENDANUBE_CLIENT_SECRET: 'secreto-malo-123' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/TIENDANUBE_CLIENT_SECRET/)
    expect(String(e)).not.toContain('secreto-malo-123')
  })

  it('productos y pedidos con el token en la cabecera y la versión 2025-03', async () => {
    const ps = await listarProductos({ porPagina: 50 }, f.env)
    expect(ps[0]).toEqual({ id: 2435, nombre: 'Ultra Ball', publicado: true, variantes: [{ id: 101, precio: '10.00', stock: 12, sku: 'UB-1' }] })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/2025-03/789/products?page=1&per_page=50')
    expect(ll.h.authorization).toBe(`Bearer ${LLAVES_FALSAS.TIENDANUBE_ACCESS_TOKEN}`)
    const nuevo = await crearProducto({ nombre: 'Polera', precio: '9990', stock: 5, sku: 'POL-M' }, f.env)
    expect(nuevo).toMatchObject({ nombre: 'Polera', variantes: [{ precio: '9990', stock: 5, sku: 'POL-M' }] })
    expect(s.llamadas.at(-1)!.cuerpo).toEqual({ name: 'Polera', variants: [{ price: '9990', stock_management: true, stock: 5, sku: 'POL-M' }] })
    const pagados = await listarPedidos({ estadoPago: 'paid' }, f.env)
    expect(pagados.map((p) => [p.numero, p.pagado])).toEqual([[101, true]])
    expect(s.llamadas.at(-1)!.ruta).toContain('payment_status=paid')
    expect(await consultarPedido(871254204, f.env)).toMatchObject({ numero: 102, estadoPago: 'pending', pagado: false, total: '9990.00', moneda: 'CLP' })
  })

  it('avisos: se registran solo en https públicas y llegan firmados; uno repetido se aplica una vez', async () => {
    expect(await registrarAviso('order/paid', 'https://mi.app/api/tiendanube/aviso', f.env)).toMatchObject({ evento: 'order/paid', url: 'https://mi.app/api/tiendanube/aviso' })
    await expect(registrarAviso('order/paid', 'http://mi.app/aviso', f.env)).rejects.toThrow(/https/)
    await expect(registrarAviso('order/paid', 'https://localhost/aviso', f.env)).rejects.toThrow(/localhost/)
    await expect(registrarAviso('pagado', 'https://mi.app/aviso', f.env)).rejects.toThrow(/recurso\/acción/)
    const av = f.aviso('order/paid', 871254203)
    const a = verificarAviso(av.crudo, av.firma, f.env)
    expect(a).toMatchObject({ evento: 'order/paid', tiendaId: '789', id: '871254203' })
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    expect((await consultarPedido(a.id!, f.env)).pagado).toBe(true)
  })

  it('seguridad: aviso cambiado, con otro secreto, sin firma o de otra tienda se rechaza', () => {
    const av = f.aviso('order/paid', 871254204)
    // la receta de la documentación: hash_hmac('sha256', $data, APP_SECRET)
    expect(av.firma).toBe(createHmac('sha256', LLAVES_FALSAS.TIENDANUBE_CLIENT_SECRET).update(av.crudo).digest('hex'))
    expect(() => verificarAviso(av.crudo.replace('871254204', '871254203'), av.firma, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(av.crudo, firmarAviso(av.crudo, 'otro'), f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(av.crudo, undefined, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(av.crudo, 'z'.repeat(64), f.env)).toThrow(/no calza/)
    const otra = f.aviso('order/paid', 1, { tienda: 555 })
    expect(() => verificarAviso(otra.crudo, otra.firma, f.env)).toThrow(/otra tienda/)
    expect(verificarAviso(Buffer.from(av.crudo), [av.firma], f.env).id).toBe('871254204')
  })

  it('validaciones y errores sin mostrar el token', async () => {
    await expect(crearProducto({ nombre: '', precio: '10' }, f.env)).rejects.toThrow(/nombre/)
    await expect(crearProducto({ nombre: 'X', precio: '10,50' }, f.env)).rejects.toThrow(/punto decimal/)
    await expect(crearProducto({ nombre: 'X', precio: '10', stock: -1 }, f.env)).rejects.toThrow(/stock/)
    await expect(listarProductos({ porPagina: 500 }, f.env)).rejects.toThrow(/200/)
    const antes = s.llamadas.length
    await expect(consultarPedido('../../webhooks', f.env)).rejects.toThrow(/números/)
    expect(s.llamadas.length).toBe(antes)
    await expect(listarProductos({}, { ...f.env, TIENDANUBE_USER_AGENT: 'sin contacto' })).rejects.toThrow(/correo/)
    await expect(listarProductos({}, { ...f.env, TIENDANUBE_STORE_ID: '' })).rejects.toThrow(/falta TIENDANUBE_STORE_ID/)
    const e = await listarProductos({}, { ...f.env, TIENDANUBE_ACCESS_TOKEN: 'token-malo-456' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/401/)
    expect(String(e)).not.toContain('token-malo-456')
    await expect(consultarPedido(1, f.env)).rejects.toThrow(/404/)
    // una dirección de prueba que no es local no se usa (iría a la API real)
    expect(enlaceInstalar('a1b2c3d4e5f6a7b8c9d0', { ...f.env, TIENDANUBE_URL: 'https://otro.example' })).toMatch(/^https:\/\/www\.tiendanube\.com\//)
    s.modo['2025-03'] = 'falla'
    await expect(listarPedidos({}, f.env)).rejects.toThrow(/503/)
    s.modo['2025-03'] = 'normal'
  })
})
