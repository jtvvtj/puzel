import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { firmarAviso, montarFalso } from './falso'
import { configShopify, crearProducto, listarPedidos, listarProductos, primeraVez, verificarAviso } from './modulo'

describe('adaptador Shopify', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('arma la dirección de la tienda y solo acepta una dirección local para probar', () => {
    expect(() => configShopify({})).toThrow(/SHOPIFY_TIENDA/)
    expect(configShopify({ SHOPIFY_TIENDA: 'https://Mi-Tienda.myshopify.com/' })).toEqual({ tienda: 'mi-tienda', base: 'https://mi-tienda.myshopify.com', version: '2026-10' })
    expect(() => configShopify({ SHOPIFY_TIENDA: 'otra.com/../x' })).toThrow(/solo con el nombre/)
    expect(configShopify({ SHOPIFY_TIENDA: 'x', SHOPIFY_URL: 'https://malo.example' }).base).toBe('https://x.myshopify.com')
    expect(() => configShopify({ SHOPIFY_TIENDA: 'x', SHOPIFY_API_VERSION: 'latest' })).toThrow(/2026-10/)
  })

  it('pide el token de la app una vez y lo manda en la cabecera', async () => {
    const r = await listarProductos({ cantidad: 2 }, f.env)
    expect(r.productos[0]).toEqual({ id: 'gid://shopify/Product/1', titulo: 'Polera azul', handle: 'polera-azul', estado: 'ACTIVE', inventario: 12, precioDesde: { monto: '15990.0', moneda: 'CLP' } })
    expect(r.siguiente).toBeTruthy()
    const tokenPedido = s.llamadas.find((x) => x.ruta === '/admin/oauth/access_token')!
    expect(new URLSearchParams(String(tokenPedido.cuerpo)).get('grant_type')).toBe('client_credentials')
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/admin/api/2026-10/graphql.json')
    expect(String(ll.h['x-shopify-access-token'])).toMatch(/^shpat_/)
    const otra = await listarProductos({ cantidad: 2, despuesDe: r.siguiente! }, f.env)
    expect(otra.productos.map((x) => x.titulo)).toEqual(['Bufanda'])
    expect(otra.siguiente).toBeNull()
    expect(f.estado.pedidosToken).toBe(1)
  })

  it('crea productos como borrador y lista pedidos', async () => {
    expect(await crearProducto({ titulo: 'Calcetines' }, f.env)).toEqual({ id: 'gid://shopify/Product/4', titulo: 'Calcetines', estado: 'DRAFT' })
    expect((s.llamadas.at(-1)!.cuerpo as { variables: unknown }).variables).toEqual({ product: { title: 'Calcetines', status: 'DRAFT' } })
    const { pedidos } = await listarPedidos({}, f.env)
    expect(pedidos[0]).toEqual({ id: 'gid://shopify/Order/1002', nombre: '#1002', creado: '2026-12-20T15:00:00Z', estadoPago: 'PAID', estadoEnvio: 'UNFULFILLED', total: { monto: '24980.0', moneda: 'CLP' }, correo: 'ana@correo.cl' })
  })

  it('avisos: firma buena, mala, cuerpo cambiado y sin secreto; no procesa dos veces', () => {
    const crudo = JSON.stringify({ id: 820982911946154500, name: '#1003', total_price: '403.00' })
    const h = { 'x-shopify-hmac-sha256': firmarAviso(crudo), 'x-shopify-topic': 'orders/create', 'x-shopify-shop-domain': 'tienda-de-prueba.myshopify.com', 'x-shopify-webhook-id': 'b54557e4-bdd9-4b37-8a5f-bf7d70bcd043' }
    const a = verificarAviso(crudo, h, f.env)
    expect(a).toMatchObject({ id: 'b54557e4-bdd9-4b37-8a5f-bf7d70bcd043', tema: 'orders/create', tienda: 'tienda-de-prueba.myshopify.com', datos: { name: '#1003' } })
    expect(verificarAviso(Buffer.from(crudo), new Headers(h), f.env).tema).toBe('orders/create')
    expect(primeraVez(a.id)).toBe(true)
    expect(primeraVez(a.id)).toBe(false)
    expect(() => verificarAviso(crudo, { ...h, 'x-shopify-hmac-sha256': firmarAviso(crudo, 'otro') }, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(crudo.replace('403', '1'), h, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(crudo, { 'x-shopify-topic': 'orders/create' }, f.env)).toThrow(/firma/)
    expect(() => verificarAviso(crudo, { 'x-shopify-hmac-sha256': 'corta' }, f.env)).toThrow(/firma/)
    expect(() => verificarAviso(crudo, h, {})).toThrow(/SHOPIFY_CLIENT_SECRET/)
    expect(() => verificarAviso('[1]', { 'x-shopify-hmac-sha256': firmarAviso('[1]') }, f.env)).toThrow(/objeto JSON/)
  })

  it('valida antes de llamar y explica los errores de Shopify', async () => {
    const antes = s.llamadas.length
    await expect(listarProductos({ cantidad: 500 }, f.env)).rejects.toThrow(/entre 1 y 100/)
    await expect(crearProducto({ titulo: '  ' }, f.env)).rejects.toThrow(/título/)
    await expect(crearProducto({ titulo: 'x', estado: 'BORRADO' as 'DRAFT' }, f.env)).rejects.toThrow(/DRAFT/)
    expect(s.llamadas.length).toBe(antes)
    await expect(listarProductos({}, { SHOPIFY_TIENDA: 'x', SHOPIFY_URL: s.url })).rejects.toThrow(/SHOPIFY_CLIENT_ID/)
    await expect(listarProductos({}, { ...f.env, SHOPIFY_URL: s.url.replace('127.0.0.1', 'localhost'), SHOPIFY_CLIENT_SECRET: 'malo' })).rejects.toThrow(/no entregó el token.*Client authentication failed/)
    await expect(listarProductos({}, { ...f.env, SHOPIFY_ACCESS_TOKEN: 'shpat_inventado' })).rejects.toThrow(/Invalid API key/)
    f.estado.sinPermiso = true
    await expect(crearProducto({ titulo: 'x' }, f.env)).rejects.toThrow(/falta un permiso/)
    f.estado.sinPermiso = false
  })

  it('al pasarse del límite o si Shopify está caído, lo dice sin mostrar el secreto', async () => {
    f.estado.saturado = true
    await expect(listarPedidos({}, f.env)).rejects.toThrow(/límite de consultas/)
    f.estado.saturado = false
    s.modo.admin = 'falla'
    const e = await listarPedidos({}, f.env).catch((x: Error) => x)
    expect(String(e)).toMatch(/503/)
    expect(String(e)).not.toContain(f.env.SHOPIFY_CLIENT_SECRET)
    s.modo.admin = 'normal'
  })
})
