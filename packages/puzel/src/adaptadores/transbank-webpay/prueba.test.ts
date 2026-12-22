import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { configWebpay, confirmarPago, crearPago, devolver, estadoPago, leerVuelta, primeraVez } from './modulo'

describe('adaptador Transbank Webpay Plus', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const pedido = (orden = 'pedido-12') => ({ ordenCompra: orden, sesion: 'visita-abc', monto: 15990, volverA: 'https://mi.app/api/webpay/vuelta' })

  it('sin claves usa la integración pública; en producción exige las propias y no acepta otra dirección', () => {
    expect(configWebpay({})).toMatchObject({ codigo: '597055555532', url: 'https://webpay3gint.transbank.cl', produccion: false })
    expect(() => configWebpay({ WEBPAY_AMBIENTE: 'produccion' })).toThrow(/WEBPAY_CODIGO_COMERCIO/)
    expect(configWebpay({ WEBPAY_AMBIENTE: 'produccion', WEBPAY_CODIGO_COMERCIO: '5970', WEBPAY_LLAVE_SECRETA: 'x', WEBPAY_URL: 'http://127.0.0.1:9' }).url).toBe('https://webpay3g.transbank.cl')
    expect(configWebpay({ WEBPAY_URL: 'https://otro.example' }).url).toBe('https://webpay3gint.transbank.cl')
  })
  it('pago aprobado: crear, pagar, volver, confirmar', async () => {
    const p = await crearPago(pedido(), f.env)
    expect(p.irA).toBe(`${p.url}?token_ws=${p.token}`)
    const ll = s.llamadas.at(-1)!
    expect(ll.h['tbk-api-key-id']).toBe('597055555532')
    expect(ll.cuerpo).toEqual({ buy_order: 'pedido-12', session_id: 'visita-abc', amount: 15990, return_url: 'https://mi.app/api/webpay/vuelta' })
    f.pagar(p.token, true)
    const v = leerVuelta(new URLSearchParams(`token_ws=${p.token}`))
    expect(v).toEqual({ tipo: 'confirmar', token: p.token })
    const r = await confirmarPago(p.token, f.env)
    expect(r).toMatchObject({ aprobado: true, estado: 'AUTHORIZED', monto: 15990, ordenCompra: 'pedido-12', codigoRespuesta: 0, pruebas: true })
    // confirmar dos veces es un error de Transbank: no se cobra dos veces
    await expect(confirmarPago(p.token, f.env)).rejects.toThrow(/already locked/)
    expect((await estadoPago(p.token, f.env)).aprobado).toBe(true)
    expect(await devolver(p.token, 5000, f.env)).toEqual({ tipo: 'NULLIFIED', monto: 5000 })
    await expect(devolver(p.token, 20000, f.env)).rejects.toThrow(/exceeds/)
  })
  it('seguridad: confirmar en la vuelta y luego consultar el mismo pago entrega una sola vez', async () => {
    const p = await crearPago(pedido('pedido-40'), f.env)
    f.pagar(p.token, true)
    const esperado = { ordenCompra: 'pedido-40', monto: 15990 }
    let entregas = 0
    const r1 = await confirmarPago(p.token, f.env, esperado)
    expect(r1.clave).toBe('webpay:pedido-40')
    if (r1.aprobado && primeraVez(r1.clave)) entregas++
    // la persona recarga la vuelta o se consulta de nuevo (p. ej. si se cortó la conexión): mismo pago, misma clave
    for (let i = 0; i < 2; i++) {
      const r = await estadoPago(p.token, f.env, esperado)
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.aprobado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })
  it('tarjeta rechazada: confirma pero no queda aprobado', async () => {
    const p = await crearPago(pedido('pedido-13'), f.env)
    f.pagar(p.token, false)
    expect((await confirmarPago(p.token, f.env)).aprobado).toBe(false)
  })
  it('lee las vueltas sin pago: anulado, tiempo agotado y error de formulario', () => {
    expect(leerVuelta({ TBK_TOKEN: 'x', TBK_ORDEN_COMPRA: 'pedido-1', TBK_ID_SESION: 's' })).toEqual({ tipo: 'anulado', ordenCompra: 'pedido-1' })
    expect(leerVuelta({ TBK_ORDEN_COMPRA: 'pedido-1', TBK_ID_SESION: 's' })).toEqual({ tipo: 'tiempo', ordenCompra: 'pedido-1' })
    expect(leerVuelta({ token_ws: 'abc', TBK_TOKEN: 'abc' }).tipo).toBe('error')
  })
  it('valida antes de llamar y reconoce los errores de Transbank', async () => {
    await expect(crearPago({ ...pedido(), monto: 10.5 }, f.env)).rejects.toThrow(/entero/)
    await expect(crearPago({ ...pedido(), ordenCompra: 'x'.repeat(27) }, f.env)).rejects.toThrow(/26/)
    await expect(confirmarPago('../../otra-cosa', f.env)).rejects.toThrow(/token/)
    await expect(crearPago(pedido('pedido-14'), { ...f.env, WEBPAY_CODIGO_COMERCIO: '111' })).rejects.toThrow(/Not Authorized/)
  })
  it('seguridad: un ambiente mal escrito o sin poner con claves de verdad no deja la tienda en pruebas', () => {
    expect(() => configWebpay({ WEBPAY_AMBIENTE: 'producción', WEBPAY_CODIGO_COMERCIO: '5970123', WEBPAY_LLAVE_SECRETA: 'x' })).toThrow(/sin tildes/)
    expect(() => configWebpay({ WEBPAY_AMBIENTE: 'production', WEBPAY_CODIGO_COMERCIO: '5970123', WEBPAY_LLAVE_SECRETA: 'x' })).toThrow(/sin tildes/)
    expect(() => configWebpay({ WEBPAY_CODIGO_COMERCIO: '5970123', WEBPAY_LLAVE_SECRETA: 'x' })).toThrow(/WEBPAY_AMBIENTE=produccion/)
    expect(configWebpay({ WEBPAY_AMBIENTE: 'integracion' }).produccion).toBe(false)
  })
  it('seguridad: con lo esperado, un token de otra orden o de otro monto no se da por pagado', async () => {
    const p = await crearPago(pedido('pedido-20'), f.env)
    f.pagar(p.token, true)
    await expect(confirmarPago(p.token, f.env, { ordenCompra: 'pedido-99', monto: 15990 })).rejects.toThrow(/otra orden/)
    await expect(estadoPago(p.token, f.env, { ordenCompra: 'pedido-20', monto: 99990 })).rejects.toThrow(/monto pagado/)
    expect((await estadoPago(p.token, f.env, { ordenCompra: 'pedido-20', monto: 15990 })).ordenCompra).toBe('pedido-20')
  })
  it('seguridad: una orden de compra ya pagada no se puede reusar para otro pago (la clave contra entregas dobles sale de ahí)', async () => {
    const p = await crearPago(pedido('pedido-60'), f.env)
    f.pagar(p.token, true)
    expect((await confirmarPago(p.token, f.env)).aprobado).toBe(true)
    const n = s.llamadas.length
    await expect(crearPago({ ...pedido('pedido-60'), monto: 990 }, f.env)).rejects.toThrow(/ya se pagó/)
    expect(s.llamadas.length).toBe(n)
    // también si la entrega quedó anotada con primeraVez
    expect(primeraVez('webpay:pedido-61')).toBe(true)
    await expect(crearPago(pedido('pedido-61'), f.env)).rejects.toThrow(/ya se pagó/)
    // una orden rechazada sí se puede reintentar
    const q = await crearPago(pedido('pedido-62'), f.env)
    f.pagar(q.token, false)
    expect((await confirmarPago(q.token, f.env)).aprobado).toBe(false)
    await expect(crearPago(pedido('pedido-62'), f.env)).resolves.toMatchObject({ token: expect.any(String) })
  })
  it('si Webpay está caído lo dice', async () => {
    s.modo.rswebpaytransaction = 'falla'
    await expect(crearPago(pedido('pedido-15'), f.env)).rejects.toThrow(/503/)
    s.modo.rswebpaytransaction = 'normal'
  })
})
