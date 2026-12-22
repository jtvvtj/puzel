import { createHmac } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { KEY_ID_FALSA, SECRETO_FALSO, montarFalso } from './falso'
import { configRazorpay, confirmarPago, consultarPago, crearOrden, primeraVez, verificarAviso } from './modulo'

describe('adaptador Razorpay', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('seguridad: el ambiente es obligatorio y explícito; la dirección local nunca en producción', () => {
    const base = { RAZORPAY_KEY_ID: KEY_ID_FALSA, RAZORPAY_KEY_SECRET: SECRETO_FALSO }
    expect(() => configRazorpay(base)).toThrow(/RAZORPAY_AMBIENTE/)
    expect(() => configRazorpay({ ...base, RAZORPAY_AMBIENTE: 'test' })).toThrow(/sin tildes/)
    expect(() => configRazorpay({ ...base, RAZORPAY_AMBIENTE: 'producción' })).toThrow(/sin tildes/)
    expect(() => configRazorpay({ RAZORPAY_AMBIENTE: 'pruebas', RAZORPAY_KEY_ID: KEY_ID_FALSA })).toThrow(/RAZORPAY_KEY_SECRET/)
    expect(() => configRazorpay({ RAZORPAY_AMBIENTE: 'pruebas', RAZORPAY_KEY_SECRET: 'x' })).toThrow(/RAZORPAY_KEY_ID/)
    expect(configRazorpay({ ...base, RAZORPAY_AMBIENTE: 'produccion', RAZORPAY_URL: 'http://127.0.0.1:9' }).url).toBe('https://api.razorpay.com')
    expect(configRazorpay({ ...base, RAZORPAY_AMBIENTE: 'pruebas', RAZORPAY_URL: 'https://otro.example' }).url).toBe('https://api.razorpay.com')
  })

  it('orden, pago en Checkout con firma, consulta con lo esperado y aviso firmado', async () => {
    const o = await crearOrden({ monto: 29900, recibo: 'pedido-12', notas: { pedido: '12' } }, f.env)
    expect(o).toMatchObject({ monto: 29900, moneda: 'INR', recibo: 'pedido-12', estado: 'created', keyId: KEY_ID_FALSA, pruebas: true })
    const ll = s.llamadas.at(-1)!
    expect(ll.h.authorization).toBe(`Basic ${Buffer.from(`${KEY_ID_FALSA}:${SECRETO_FALSO}`).toString('base64')}`)
    expect(ll.cuerpo).toEqual({ amount: 29900, currency: 'INR', receipt: 'pedido-12', notes: { pedido: '12' } })

    const { navegador, aviso } = f.pagar(o.id)
    const r = await confirmarPago({ ordenId: o.id, pagoId: navegador.razorpay_payment_id, firma: navegador.razorpay_signature }, { monto: 29900, moneda: 'INR', recibo: 'pedido-12' }, f.env)
    expect(r).toMatchObject({ aprobado: true, estado: 'captured', ordenId: o.id, monto: 29900, moneda: 'INR', metodo: 'upi', pruebas: true })

    const a = verificarAviso(aviso.crudo, aviso.firma, aviso.eventoId, f.env)
    expect(a).toMatchObject({ tipo: 'order.paid', ordenId: o.id, pagoId: navegador.razorpay_payment_id, clave: aviso.eventoId })
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    // sin x-razorpay-event-id la clave sale del tipo y el pago
    expect(verificarAviso(Buffer.from(aviso.crudo), [aviso.firma], undefined, f.env).clave).toBe(`order.paid:${navegador.razorpay_payment_id}`)
  })

  it('seguridad: la vuelta del navegador, el aviso y el aviso reenviado con otro event-id entregan una sola vez', async () => {
    const o = await crearOrden({ monto: 29900, recibo: 'pedido-30' }, f.env)
    const { navegador, aviso } = f.pagar(o.id)
    let entregas = 0
    const r1 = await confirmarPago({ ordenId: o.id, pagoId: navegador.razorpay_payment_id, firma: navegador.razorpay_signature }, { monto: 29900 }, f.env)
    expect(r1.clave).toBe(`razorpay:${o.id}`)
    if (r1.aprobado && primeraVez(r1.clave)) entregas++
    // el mismo cuerpo firmado, reenviado con un x-razorpay-event-id nuevo (esa cabecera no va firmada)
    for (const eventoId of [aviso.eventoId, 'evt_otro0001', 'evt_otro0002']) {
      const a = verificarAviso(aviso.crudo, aviso.firma, eventoId, f.env)
      const r = await consultarPago(a.pagoId!, { ordenId: o.id, monto: 29900 }, f.env)
      expect(r.clave).toBe(`razorpay:${o.id}`)
      if (r.aprobado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('seguridad: firma del pago mala, de otra orden o con la orden que manda el navegador se rechaza', async () => {
    const o = await crearOrden({ monto: 5000, recibo: 'pedido-13' }, f.env)
    const otra = await crearOrden({ monto: 100, recibo: 'pedido-14' }, f.env)
    const { navegador } = f.pagar(otra.id)
    // alguien paga una orden barata y manda su firma (válida) diciendo que es la cara
    await expect(confirmarPago({ ordenId: o.id, pagoId: navegador.razorpay_payment_id, firma: navegador.razorpay_signature }, {}, f.env)).rejects.toThrow(/no calza/)
    await expect(confirmarPago({ ordenId: otra.id, pagoId: navegador.razorpay_payment_id, firma: '0'.repeat(64) }, {}, f.env)).rejects.toThrow(/no calza/)
    await expect(confirmarPago({ ordenId: otra.id, pagoId: navegador.razorpay_payment_id, firma: 'abc' }, {}, f.env)).rejects.toThrow(/firma del pago/)
    // firma bien hecha pero con otro secreto
    const ajena = createHmac('sha256', 'otro').update(`${otra.id}|${navegador.razorpay_payment_id}`).digest('hex')
    await expect(confirmarPago({ ordenId: otra.id, pagoId: navegador.razorpay_payment_id, firma: ajena }, {}, f.env)).rejects.toThrow(/no calza/)
    // firma válida pero monto, recibo o moneda que no son los del pedido
    const v = { ordenId: otra.id, pagoId: navegador.razorpay_payment_id, firma: navegador.razorpay_signature }
    await expect(confirmarPago(v, { monto: 5000 }, f.env)).rejects.toThrow(/monto pagado/)
    await expect(confirmarPago(v, { recibo: 'pedido-13' }, f.env)).rejects.toThrow(/otro recibo/)
    await expect(confirmarPago(v, { moneda: 'USD' }, f.env)).rejects.toThrow(/no en USD/)
    await expect(consultarPago(navegador.razorpay_payment_id, { ordenId: o.id }, f.env)).rejects.toThrow(/otra orden/)
  })

  it('un pago solo autorizado o fallido no se da por aprobado', async () => {
    const o = await crearOrden({ monto: 1000, recibo: 'pedido-15' }, f.env)
    const { navegador } = f.pagar(o.id, { estado: 'failed' })
    expect((await confirmarPago({ ordenId: o.id, pagoId: navegador.razorpay_payment_id, firma: navegador.razorpay_signature }, {}, f.env)).aprobado).toBe(false)
  })

  it('seguridad: aviso con firma mala, cuerpo cambiado, sin firma o sin secreto se rechaza', async () => {
    const o = await crearOrden({ monto: 2000, recibo: 'pedido-16' }, f.env)
    const { aviso } = f.pagar(o.id)
    expect(() => verificarAviso(aviso.crudo.replace('"captured"', '"capturex"'), aviso.firma, null, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(aviso.crudo, f.firmar(aviso.crudo, 'otro'), null, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(aviso.crudo, undefined, null, f.env)).toThrow(/X-Razorpay-Signature/)
    expect(() => verificarAviso(aviso.crudo, aviso.firma, null, { ...f.env, RAZORPAY_WEBHOOK_SECRET: '' })).toThrow(/RAZORPAY_WEBHOOK_SECRET/)
    const raro = JSON.stringify({ hola: 1 })
    expect(() => verificarAviso(raro, f.firmar(raro), null, f.env)).toThrow(/forma de un evento/)
  })

  it('valida antes de llamar y reconoce los errores de Razorpay sin mostrar el secreto', async () => {
    const antes = s.llamadas.length
    await expect(crearOrden({ monto: 299.5, recibo: 'p1' }, f.env)).rejects.toThrow(/entero/)
    await expect(crearOrden({ monto: 50, recibo: 'p1' }, f.env)).rejects.toThrow(/mínimo/)
    await expect(crearOrden({ monto: 500, recibo: 'con espacios' }, f.env)).rejects.toThrow(/recibo/)
    await expect(crearOrden({ monto: 500, recibo: 'x'.repeat(41) }, f.env)).rejects.toThrow(/40/)
    await expect(crearOrden({ monto: 500, recibo: 'p1', moneda: 'rupias' }, f.env)).rejects.toThrow(/3 letras/)
    await expect(consultarPago('../orders', {}, f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(antes)
    const e = await crearOrden({ monto: 500, recibo: 'p1' }, { ...f.env, RAZORPAY_KEY_SECRET: 'secretoQueNoEs123' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó/)
    expect(String(e)).not.toContain('secretoQueNoEs123')
    await expect(consultarPago('pay_noexiste0001', {}, f.env)).rejects.toThrow(/does not exist/)
    s.modo.v1 = 'falla'
    await expect(crearOrden({ monto: 500, recibo: 'p1' }, f.env)).rejects.toThrow(/503/)
    s.modo.v1 = 'normal'
  })
})
