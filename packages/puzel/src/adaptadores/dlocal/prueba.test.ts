import { createHmac } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { LLAVES_FALSAS, montarFalso } from './falso'
import { configDlocal, consultarPago, crearPago, firmarDlocal, primeraVez, verificarAviso } from './modulo'

describe('adaptador dLocal', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const pago = {
    orden: 'pedido-12',
    monto: 120.5,
    moneda: 'BRL',
    pais: 'BR',
    pagador: { nombre: 'Ana Souza', correo: 'ana@correo.com', documento: '53033315550' },
    avisarEn: 'https://mi.app/api/dlocal/aviso',
    volverA: 'https://mi.app/gracias',
  }

  it('seguridad: el ambiente es obligatorio; faltan claves = error; la dirección de prueba solo local y nunca en producción', () => {
    const claves = { DLOCAL_X_LOGIN: 'l', DLOCAL_X_TRANS_KEY: 't', DLOCAL_SECRET_KEY: 's' }
    expect(() => configDlocal(claves)).toThrow(/falta DLOCAL_AMBIENTE/)
    expect(() => configDlocal({ ...claves, DLOCAL_AMBIENTE: 'producción' })).toThrow(/sin tildes/)
    expect(() => configDlocal({ ...claves, DLOCAL_AMBIENTE: 'sandbox', DLOCAL_SECRET_KEY: '' })).toThrow(/falta DLOCAL_SECRET_KEY/)
    expect(configDlocal({ ...claves, DLOCAL_AMBIENTE: 'sandbox' }).url).toBe('https://sandbox.dlocal.com')
    expect(configDlocal({ ...claves, DLOCAL_AMBIENTE: 'sandbox', DLOCAL_URL: 'https://otro.example' }).url).toBe('https://sandbox.dlocal.com')
    expect(configDlocal({ ...claves, DLOCAL_AMBIENTE: 'produccion', DLOCAL_URL: 'http://127.0.0.1:9' })).toMatchObject({ url: 'https://api.dlocal.com', produccion: true })
  })

  it('firma con la receta de la documentación: HMAC-SHA256 de X-Login + X-Date + cuerpo', () => {
    const fecha = '2018-07-12T13:46:28.629Z'
    expect(firmarDlocal('mi-login', fecha, '{"a":1}', 'mi-secreto')).toBe(createHmac('sha256', 'mi-secreto').update(`mi-login${fecha}{"a":1}`).digest('hex'))
  })

  it('pago completo: firmado, con la página de dLocal, aviso verificado una vez y pago confirmado con lo esperado', async () => {
    const p = await crearPago({ ...pago, descripcion: '200' }, f.env)
    expect(p).toMatchObject({ estado: 'PENDING', pruebas: true })
    expect(p.irA).toMatch(/^https:\/\/pay\.dlocal\.com\//)
    const ll = s.llamadas.at(-1)!
    expect(ll.h['x-login']).toBe(LLAVES_FALSAS.DLOCAL_X_LOGIN)
    expect(ll.h['x-idempotency-key']).toBe('pedido-12')
    expect(ll.cuerpo).toMatchObject({ amount: 120.5, currency: 'BRL', country: 'BR', payment_method_flow: 'REDIRECT', order_id: 'pedido-12', description: '200', notification_url: pago.avisarEn, callback_url: pago.volverA, payer: { name: 'Ana Souza', document: '53033315550' } })
    // reintentar con la misma orden no crea otro pago
    expect((await crearPago({ ...pago, descripcion: '200' }, f.env)).id).toBe(p.id)
    expect((await consultarPago(p.id, {}, f.env)).pagado).toBe(false)
    const av = f.pagar(p.id)
    const a = verificarAviso(av.crudo, av.cabeceras, f.env)
    expect(a).toMatchObject({ id: p.id, estado: 'PAID', orden: 'pedido-12', pruebas: true })
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    const r = await consultarPago(a.id, { orden: 'pedido-12', monto: 120.5, moneda: 'BRL' }, f.env)
    expect(r).toMatchObject({ pagado: true, estado: 'PAID', codigo: '200', orden: 'pedido-12', monto: 120.5, moneda: 'BRL', pruebas: true })
    // también acepta las cabeceras como Headers (fetch/Request)
    expect(verificarAviso(Buffer.from(av.crudo), new Headers(av.cabeceras), f.env).id).toBe(p.id)
  })

  it('seguridad: la vuelta y el aviso del mismo pago entregan una sola vez', async () => {
    const p = await crearPago({ ...pago, orden: 'pedido-40' }, f.env)
    const av = f.pagar(p.id)
    const esperado = { orden: 'pedido-40', monto: 120.5, moneda: 'BRL' }
    let entregas = 0
    const r1 = await consultarPago(p.id, esperado, f.env)
    expect(r1.clave).toBe(`dlocal:${p.id}`)
    if (r1.pagado && primeraVez(r1.clave)) entregas++
    for (let i = 0; i < 2; i++) {
      const a = verificarAviso(av.crudo, av.cabeceras, f.env)
      const r = await consultarPago(a.id, esperado, f.env)
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.pagado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('seguridad: aviso cambiado, con otra fecha, sin firma o con otro secreto se rechaza', async () => {
    const p = await crearPago({ ...pago, orden: 'pedido-13' }, f.env)
    const av = f.pagar(p.id, 'REJECTED')
    expect(() => verificarAviso(av.crudo.replace('"REJECTED"', '"PAID"'), av.cabeceras, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(av.crudo, { ...av.cabeceras, 'x-date': '2020-01-01T00:00:00.000Z' }, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(av.crudo, { ...av.cabeceras, authorization: `V2-HMAC-SHA256, Signature: ${'a'.repeat(64)}` }, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(av.crudo, { 'x-date': av.cabeceras['x-date'] }, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(av.crudo, { authorization: av.cabeceras.authorization }, f.env)).toThrow(/X-Date/)
    expect(() => verificarAviso(av.crudo, av.cabeceras, { ...f.env, DLOCAL_SECRET_KEY: 'otro' })).toThrow(/no calza/)
    expect((await consultarPago(p.id, {}, f.env)).pagado).toBe(false)
  })

  it('seguridad: un aviso firmado de hace más de 7 días (o del futuro) se rechaza; los reintentos de días anteriores pasan', async () => {
    const p = await crearPago({ ...pago, orden: 'pedido-15' }, f.env)
    const dia = 24 * 60 * 60_000
    const reintento = f.pagar(p.id, 'PAID', { fecha: new Date(Date.now() - 6 * dia).toISOString() })
    expect(verificarAviso(reintento.crudo, reintento.cabeceras, f.env).id).toBe(p.id)
    const desfasado = f.pagar(p.id, 'PAID', { fecha: new Date(Date.now() + 60_000).toISOString() })
    expect(verificarAviso(desfasado.crudo, desfasado.cabeceras, f.env).id).toBe(p.id)
    const viejo = f.pagar(p.id, 'PAID', { fecha: new Date(Date.now() - 8 * dia).toISOString() })
    expect(() => verificarAviso(viejo.crudo, viejo.cabeceras, f.env)).toThrow(/7 días/)
    const futuro = f.pagar(p.id, 'PAID', { fecha: new Date(Date.now() + dia).toISOString() })
    expect(() => verificarAviso(futuro.crudo, futuro.cabeceras, f.env)).toThrow(/futuro/)
    const raro = f.pagar(p.id, 'PAID', { fecha: 'ayer' })
    expect(() => verificarAviso(raro.crudo, raro.cabeceras, f.env)).toThrow(/no se entiende/)
  })

  it('seguridad: con lo esperado, un pago de otra orden, monto o moneda no se da por pagado', async () => {
    const p = await crearPago({ ...pago, orden: 'pedido-14', monto: 50 }, f.env)
    f.pagar(p.id, 'PAID', { monto: 0.5 })
    await expect(consultarPago(p.id, { orden: 'pedido-99' }, f.env)).rejects.toThrow(/otra orden/)
    await expect(consultarPago(p.id, { monto: 50 }, f.env)).rejects.toThrow(/monto pagado/)
    await expect(consultarPago(p.id, { moneda: 'USD' }, f.env)).rejects.toThrow(/moneda/)
  })

  it('validaciones, orden repetida y errores sin mostrar las claves', async () => {
    await expect(crearPago({ ...pago, orden: 'con espacio' }, f.env)).rejects.toThrow(/sin espacios/)
    await expect(crearPago({ ...pago, monto: 10.555 }, f.env)).rejects.toThrow(/2 decimales/)
    await expect(crearPago({ ...pago, moneda: 'brl' }, f.env)).rejects.toThrow(/3 letras/)
    await expect(crearPago({ ...pago, pagador: { ...pago.pagador, documento: '' } }, f.env)).rejects.toThrow(/documento/)
    await expect(crearPago({ ...pago, avisarEn: 'http://mi.app/aviso' }, f.env)).rejects.toThrow(/https/)
    const antes = s.llamadas.length
    await expect(consultarPago('../../otra', {}, f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(antes)
    await expect(crearPago({ ...pago, orden: 'pedido-12', llave: 'otra-llave' }, f.env)).rejects.toThrow(/5009/)
    const e = await consultarPago('D-4-no-existe', {}, { ...f.env, DLOCAL_SECRET_KEY: 'secreto-malo-123' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó tus credenciales/)
    expect(String(e)).not.toContain('secreto-malo-123')
    await expect(consultarPago('D-4-no-existe', {}, f.env)).rejects.toThrow(/404/)
    s.modo.payments = 'falla'
    await expect(consultarPago('D-4-no-existe', {}, f.env)).rejects.toThrow(/503/)
    s.modo.payments = 'normal'
  })
})
