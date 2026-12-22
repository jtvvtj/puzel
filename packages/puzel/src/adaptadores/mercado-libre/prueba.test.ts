import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { canjearCodigo, configMl, crearUsuarioPrueba, estadoCalza, leerPedido, leerPedidos, listarArticulos, publicarArticulo, renovarToken, TITULO_PRUEBA, urlAutorizacion } from './modulo'

describe('adaptador Mercado Libre', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const conectar = async (env = f.env) => {
    const a = urlAutorizacion({}, env)
    const v = f.autorizar(a.irA)
    expect(estadoCalza(a.estado, v.state)).toBe(true)
    return canjearCodigo(v.code, a.verificador, env)
  }
  const articulo = { titulo: TITULO_PRUEBA, categoria: 'MLC3530', precio: 3500, moneda: 'CLP', cantidad: 10, tipoPublicacion: 'gold_special', condicion: 'new' as const }

  it('arma la dirección de permiso del país, con state al azar', () => {
    const a = urlAutorizacion({ permisos: ['offline_access', 'read', 'write'] }, { ...f.env, ML_URL: undefined })
    const u = new URL(a.irA)
    expect(u.origin + u.pathname).toBe('https://auth.mercadolibre.cl/authorization')
    expect(Object.fromEntries(u.searchParams)).toEqual({ response_type: 'code', client_id: f.env.ML_APP_ID, redirect_uri: 'https://mi.app/ml/vuelta', state: a.estado, scope: 'offline_access read write' })
    expect(a.estado.length).toBeGreaterThanOrEqual(32)
    expect(urlAutorizacion({}, f.env).estado).not.toBe(a.estado)
    expect(new URL(urlAutorizacion({}, { ...f.env, ML_PAIS: 'BR' }).irA).host).toBe('auth.mercadolivre.com.br')
    expect(estadoCalza(a.estado, 'otro')).toBe(false)
    expect(estadoCalza(undefined, '')).toBe(false)
  })
  it('conecta la cuenta: canjea el code (con el secreto en el cuerpo del formulario, no en la dirección)', async () => {
    const t = await conectar()
    expect(t).toMatchObject({ usuario: f.vendedor, permisos: 'offline_access read write' })
    expect(t.venceEn).toBeGreaterThan(Date.now() + 5 * 3600_000)
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/oauth/token')
    expect(ll.h['content-type']).toBe('application/x-www-form-urlencoded')
    expect(f.estado.formularios.at(-1)!.get('grant_type')).toBe('authorization_code')
  })
  it('con PKCE manda el reto y el verificador; sin el verificador correcto no entra', async () => {
    const env = { ...f.env, ML_PKCE: 'si' }
    const a = urlAutorizacion({}, env)
    expect(new URL(a.irA).searchParams.get('code_challenge_method')).toBe('S256')
    const v = f.autorizar(a.irA)
    await expect(canjearCodigo(v.code, 'otro-verificador-cualquiera', env)).rejects.toThrow(/ya se usó, venció/)
    await expect(canjearCodigo(v.code, undefined, env)).rejects.toThrow(/verificador/)
    expect((await canjearCodigo(v.code, a.verificador, env)).usuario).toBe(f.vendedor)
  })
  it('renueva el token; el refresco viejo ya no sirve (un solo uso)', async () => {
    const t = await conectar()
    const t2 = await renovarToken(t.refresco, f.env)
    expect(t2.refresco).not.toBe(t.refresco)
    expect(t2.acceso).not.toBe(t.acceso)
    await expect(renovarToken(t.refresco, f.env)).rejects.toThrow(/ya se usó, venció/)
    await expect(renovarToken(t2.refresco, { ...f.env, ML_CLIENT_SECRET: 'otro' })).rejects.toThrow(/ML_CLIENT_SECRET/)
  })
  it('publica solo artículos de prueba mientras no se elija producción, y los lista', async () => {
    const t = await conectar()
    await expect(publicarArticulo(t.acceso, { ...articulo, titulo: 'Zapatillas nuevas' }, f.env)).rejects.toThrow(/no tiene ambiente de pruebas/)
    await expect(publicarArticulo(t.acceso, { ...articulo, tipoPublicacion: 'gold_premium' }, f.env)).rejects.toThrow(/gold_premium/)
    const p = await publicarArticulo(t.acceso, articulo, f.env)
    expect(p).toMatchObject({ id: expect.stringMatching(/^MLC\d+$/), estado: 'active' })
    const ll = s.llamadas.at(-1)!
    expect(ll.h.authorization).toBe(`Bearer ${t.acceso}`)
    expect(ll.cuerpo).toMatchObject({ title: TITULO_PRUEBA, category_id: 'MLC3530', price: 3500, currency_id: 'CLP', available_quantity: 10, buying_mode: 'buy_it_now', listing_type_id: 'gold_special', condition: 'new' })
    expect(await listarArticulos(t.acceso, t.usuario, { estado: 'active' }, f.env)).toEqual({ ids: [p.id], total: 1 })
    expect(s.llamadas.at(-1)!.ruta).toBe(`/users/${f.vendedor}/items/search?offset=0&limit=50&status=active`)
  })
  it('lee los pedidos pagados y uno por su número', async () => {
    const t = await conectar()
    const p = await publicarArticulo(t.acceso, articulo, f.env)
    const venta = f.vender(p.id, 2)
    const r = await leerPedidos(t.acceso, t.usuario, { estado: 'paid' }, f.env)
    expect(r.pedidos[0]).toMatchObject({ id: venta.id, estado: 'paid', total: 7000, moneda: 'CLP', productos: [{ id: p.id, titulo: TITULO_PRUEBA, cantidad: 2, precio: 3500 }], pagos: [{ estado: 'approved', monto: 7000 }] })
    expect(s.llamadas.at(-1)!.ruta).toContain('sort=date_desc')
    expect((await leerPedido(t.acceso, venta.id, f.env)).id).toBe(venta.id)
    await expect(leerPedido(t.acceso, 1, f.env)).rejects.toThrow(/404/)
  })
  it('crea usuarios de prueba del país elegido', async () => {
    const t = await conectar()
    expect(await crearUsuarioPrueba(t.acceso, f.env)).toEqual({ id: 120506781, apodo: 'TESTMLC0548', clave: 'qatest328' })
    expect(s.llamadas.at(-1)!.cuerpo).toEqual({ site_id: 'MLC' })
  })
  it('valida antes de llamar y explica lo que falta', async () => {
    const n = s.llamadas.length
    expect(() => urlAutorizacion({}, {})).toThrow(/ML_APP_ID/)
    expect(() => urlAutorizacion({}, { ...f.env, ML_REDIRECT_URI: 'http://localhost/x' })).toThrow(/ML_REDIRECT_URI/)
    expect(() => configMl({ ML_PAIS: 'ES' })).toThrow(/ML_PAIS/)
    await expect(listarArticulos('APP_USR-12345-prueba', '../orders', {}, f.env)).rejects.toThrow(/dígitos/)
    await expect(listarArticulos('', 1, {}, f.env)).rejects.toThrow(/conectar la cuenta/)
    await expect(publicarArticulo('APP_USR-12345-prueba', { ...articulo, cantidad: 0 }, f.env)).rejects.toThrow(/cantidad/)
    await expect(leerPedidos('APP_USR-12345-prueba', 1, { estado: 'paid&seller=2' }, f.env)).rejects.toThrow(/estado/)
    expect(s.llamadas.length).toBe(n)
  })
  it('reconoce token vencido, cuenta ajena, límite 429 y servicio caído', async () => {
    const t = await conectar()
    await expect(listarArticulos('APP_USR-token-que-no-existe', t.usuario, {}, f.env)).rejects.toThrow(/venció o no sirve/)
    await expect(listarArticulos(t.acceso, 999, {}, f.env)).rejects.toThrow(/403/)
    f.estado.limite = true
    await expect(listarArticulos(t.acceso, t.usuario, {}, f.env)).rejects.toThrow(/429/)
    f.estado.limite = false
    s.modo.orders = 'falla'
    await expect(leerPedidos(t.acceso, t.usuario, {}, f.env)).rejects.toThrow(/503/)
    s.modo.orders = 'normal'
  })
  it('la dirección del servicio solo cambia a una local, y nunca en producción', () => {
    expect(configMl({ ML_URL: 'https://otro.example' }).url).toBe('https://api.mercadolibre.com')
    expect(configMl({ ML_URL: 'http://127.0.0.1:9', ML_AMBIENTE: 'produccion' }).url).toBe('https://api.mercadolibre.com')
    expect(configMl(f.env).url).toBe(s.url)
  })
})
