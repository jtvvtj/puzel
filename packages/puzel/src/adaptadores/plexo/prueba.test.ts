import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { LLAVES_FALSAS, montarFalso } from './falso'
import { configPlexo, consultarPago, crearPago, leerAviso, primeraVez } from './modulo'

describe('adaptador Plexo', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const pago = { orden: 'pedido-12', monto: 1490.5, moneda: 'UYU' as const, avisarEn: 'https://mi.app/api/plexo/aviso', volverA: 'https://mi.app/gracias', cancelarA: 'https://mi.app/carrito' }

  it('seguridad: el ambiente es obligatorio; faltan claves = error; la dirección de prueba solo local y nunca en producción', () => {
    const claves = { PLEXO_CLIENT_ID: 'c', PLEXO_API_KEY: 'k', PLEXO_MERCHANT_ID: '1' }
    expect(() => configPlexo(claves)).toThrow(/falta PLEXO_AMBIENTE/)
    expect(() => configPlexo({ ...claves, PLEXO_AMBIENTE: 'sandbox' })).toThrow(/testing/)
    expect(() => configPlexo({ ...claves, PLEXO_AMBIENTE: 'testing', PLEXO_API_KEY: '' })).toThrow(/falta PLEXO_API_KEY/)
    expect(() => configPlexo({ ...claves, PLEXO_AMBIENTE: 'testing', PLEXO_MERCHANT_ID: 'abc' })).toThrow(/números/)
    expect(configPlexo({ ...claves, PLEXO_AMBIENTE: 'testing' }).url).toBe('https://api.testing.plexo.com.uy')
    expect(configPlexo({ ...claves, PLEXO_AMBIENTE: 'testing', PLEXO_URL: 'https://otro.example' }).url).toBe('https://api.testing.plexo.com.uy')
    expect(configPlexo({ ...claves, PLEXO_AMBIENTE: 'produccion', PLEXO_URL: 'http://127.0.0.1:9' })).toMatchObject({ url: 'https://api.plexo.com.uy', produccion: true })
  })

  it('pago completo: sesión con autenticación básica, aviso leído una vez y pago confirmado con lo esperado', async () => {
    const p = await crearPago(pago, f.env)
    expect(p.irA).toMatch(new RegExp(`^https://checkout\\.plexo\\.com\\.uy/${p.id}\\?t=`))
    expect(p.pruebas).toBe(true)
    const ll = s.llamadas.at(-1)!
    expect(ll.h.authorization).toBe(`Basic ${Buffer.from('cliente-falso:api-key-falsa-para-pruebas').toString('base64')}`)
    expect(ll.cuerpo).toMatchObject({ merchantId: 12345, referenceId: 'pedido-12', type: 'checkout', paymentRequest: { referenceId: 'pedido-12', invoiceNumber: 'pedido-12', amount: { total: 1490.5, currency: 'UYU' } }, settings: { callbacks: { paymentCallbackUrl: pago.avisarEn }, redirects: { defaultUrl: pago.volverA, cancelUrl: pago.cancelarA } } })
    const av = f.pagar(p.id)
    const a = leerAviso(av.crudo)
    expect(a.idPago).toBe(av.pago.id)
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    const r = await consultarPago(a.idPago, { orden: 'pedido-12', monto: 1490.5, moneda: 'UYU' }, f.env)
    expect(r).toMatchObject({ pagado: true, estado: 'approved', orden: 'pedido-12', monto: 1490.5, moneda: 'UYU', pruebas: true })
  })

  it('seguridad: el aviso no firmado no basta; lo que vale es lo que responde Plexo', async () => {
    const p = await crearPago({ ...pago, orden: 'pedido-13' }, f.env)
    const av = f.pagar(p.id, 'denied')
    // alguien cambia el aviso para que diga approved: el pago real sigue rechazado
    const falso = leerAviso(av.crudo.replace('"status":"denied"', '"status":"approved"'))
    expect((await consultarPago(falso.idPago, {}, f.env)).pagado).toBe(false)
    // un aviso inventado con un id que no existe no pasa
    await expect(consultarPago(leerAviso(JSON.stringify({ id: 'a'.repeat(32), status: 'approved' })).idPago, {}, f.env)).rejects.toThrow(/404/)
    expect(() => leerAviso('{"id":"../../v1/otra"}')).toThrow(/formato/)
    expect(() => leerAviso('nada')).toThrow(/JSON/)
  })

  it('seguridad: avisos inventados con otro «status» para un pago ya cobrado no entregan dos veces', async () => {
    const p = await crearPago({ ...pago, orden: 'pedido-20' }, f.env)
    const av = f.pagar(p.id)
    let entregas = 0
    // el aviso no viene firmado: quien pagó lo reenvía cambiando el status para que cada uno parezca nuevo
    for (const estado of ['approved', 'x1', 'x2', 'x3']) {
      const a = leerAviso(av.crudo.replace('"status":"approved"', `"status":"${estado}"`))
      const r = await consultarPago(a.idPago, { orden: 'pedido-20', monto: 1490.5, moneda: 'UYU' }, f.env)
      expect(r.clave).toBe(`plexo:${av.pago.id}`)
      if (r.pagado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('seguridad: con lo esperado, un pago de otra orden, monto, moneda o comercio no se da por pagado', async () => {
    const p = await crearPago({ ...pago, orden: 'pedido-14', monto: 100 }, f.env)
    const { pago: x } = f.pagar(p.id, 'approved', { monto: 1 })
    await expect(consultarPago(x.id, { orden: 'pedido-99' }, f.env)).rejects.toThrow(/otra orden/)
    await expect(consultarPago(x.id, { monto: 100 }, f.env)).rejects.toThrow(/monto/)
    await expect(consultarPago(x.id, { moneda: 'USD' }, f.env)).rejects.toThrow(/moneda/)
    const q = await crearPago({ ...pago, orden: 'pedido-15' }, f.env)
    const { pago: y } = f.pagar(q.id, 'approved', { comercio: 999 })
    await expect(consultarPago(y.id, {}, f.env)).rejects.toThrow(/otro comercio/)
  })

  it('validaciones, orden repetida y errores sin mostrar la apiKey', async () => {
    await expect(crearPago({ ...pago, orden: 'con espacio' }, f.env)).rejects.toThrow(/sin espacios/)
    await expect(crearPago({ ...pago, monto: 10.555 }, f.env)).rejects.toThrow(/2 decimales/)
    await expect(crearPago({ ...pago, moneda: 'ARS' as 'UYU' }, f.env)).rejects.toThrow(/UYU/)
    await expect(crearPago({ ...pago, avisarEn: 'http://mi.app/aviso' }, f.env)).rejects.toThrow(/https/)
    await expect(crearPago(pago, f.env)).rejects.toThrow(/duplicated-reference-id/)
    const antes = s.llamadas.length
    await expect(consultarPago('../../v1/otra', {}, f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(antes)
    const e = await crearPago({ ...pago, orden: 'pedido-16' }, { ...f.env, PLEXO_API_KEY: 'api-key-mala-123' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó/)
    expect(String(e)).not.toContain('api-key-mala-123')
    await expect(crearPago({ ...pago, orden: 'pedido-17' }, { ...f.env, PLEXO_MERCHANT_ID: '777' })).rejects.toThrow(/403/)
    s.modo.v1 = 'falla'
    await expect(consultarPago('b'.repeat(32), {}, f.env)).rejects.toThrow(/503/)
    s.modo.v1 = 'normal'
    expect(LLAVES_FALSAS.PLEXO_AMBIENTE).toBe('testing')
  })
})
