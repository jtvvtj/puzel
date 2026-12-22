import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { configMp, crearPreferencia, firmaValida, leerAviso, obtenerPago, primeraVez } from './modulo'

describe('adaptador Mercado Pago', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const pedido = (n = '12') => ({ items: [{ titulo: 'Polera azul', cantidad: 2, precio: 7990, moneda: 'CLP' }], referencia: `pedido-${n}`, llave: `pedido-${n}`, volverA: { exito: 'https://mi.app/pago?ok', fallo: 'https://mi.app/pago?no' }, avisarA: 'https://mi.app/api/mp/aviso' })

  it('crea la preferencia con el token en la cabecera y la llave de idempotencia; en pruebas manda a la página de prueba', async () => {
    const p = await crearPreferencia(pedido(), f.env)
    const ll = s.llamadas.at(-1)!
    expect(ll.h.authorization).toBe(`Bearer ${f.env.MP_ACCESS_TOKEN}`)
    expect(ll.h['x-idempotency-key']).toBe('pedido-12')
    expect(ll.cuerpo).toMatchObject({
      items: [{ title: 'Polera azul', quantity: 2, unit_price: 7990, currency_id: 'CLP' }],
      external_reference: 'pedido-12',
      back_urls: { success: 'https://mi.app/pago?ok', failure: 'https://mi.app/pago?no' },
      auto_return: 'approved',
      notification_url: 'https://mi.app/api/mp/aviso',
    })
    expect(p.irA).toContain('sandbox.mercadopago')
    // reintento con la misma llave: la misma preferencia, no otra
    expect((await crearPreferencia(pedido(), f.env)).id).toBe(p.id)
    expect(f.preferencias.size).toBe(1)
  })
  it('pago aprobado: el aviso firmado se acepta y el estado se le pregunta a Mercado Pago', async () => {
    const p = await crearPreferencia(pedido('20'), f.env)
    const aviso = f.pagar(p.id, 'approved')
    const a = leerAviso(aviso.query, aviso.cabeceras, f.env)
    expect(a).toEqual({ tipo: 'payment', id: String(aviso.pago.id) })
    const pago = await obtenerPago(a.id, {}, f.env)
    expect(pago).toMatchObject({ aprobado: true, estado: 'approved', monto: 15980, moneda: 'CLP', referencia: 'pedido-20', pruebas: true, clave: `mp:${aviso.pago.id}` })
  })
  it('seguridad: la vuelta (?payment_id=…) y el aviso del mismo pago entregan una sola vez', async () => {
    const p = await crearPreferencia(pedido('40'), f.env)
    const aviso = f.pagar(p.id, 'approved')
    let entregas = 0
    // la vuelta trae payment_id sin firma: solo sirve para saber qué pago pedirle a Mercado Pago
    const vuelta = new URLSearchParams({ payment_id: String(aviso.pago.id), status: 'approved', external_reference: 'pedido-40' })
    const r1 = await obtenerPago(vuelta.get('payment_id')!, {}, f.env)
    expect(r1.clave).toBe(`mp:${aviso.pago.id}`)
    if (r1.aprobado && r1.referencia === 'pedido-40' && primeraVez(r1.clave)) entregas++
    for (let i = 0; i < 2; i++) {
      const a = leerAviso(aviso.query, aviso.cabeceras, f.env)
      const r = await obtenerPago(a.id, {}, f.env)
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.aprobado && r.referencia === 'pedido-40' && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('rechaza avisos con firma falsa, de otra clave, cambiados o sin firma', async () => {
    const p = await crearPreferencia(pedido('21'), f.env)
    const aviso = f.pagar(p.id, 'approved')
    const [ts] = aviso.cabeceras['x-signature'].split(',')
    expect(() => leerAviso(aviso.query, { ...aviso.cabeceras, 'x-signature': `${ts},v1=${'0'.repeat(64)}` }, f.env)).toThrow(/firma/)
    expect(() => leerAviso({ ...aviso.query, 'data.id': '999' }, aviso.cabeceras, f.env)).toThrow(/firma/)
    expect(() => leerAviso(aviso.query, { 'x-request-id': aviso.cabeceras['x-request-id'] }, f.env)).toThrow(/firma/)
    expect(() => leerAviso(aviso.query, aviso.cabeceras, { ...f.env, MP_WEBHOOK_SECRETO: 'otra' })).toThrow(/firma/)
    // mientras cambias la clave, la anterior también vale
    expect(() => leerAviso(aviso.query, aviso.cabeceras, { ...f.env, MP_WEBHOOK_SECRETO: 'nueva', MP_WEBHOOK_SECRETO_ANTERIOR: f.env.MP_WEBHOOK_SECRETO })).not.toThrow()
    expect(() => firmaValida({ firma: aviso.cabeceras['x-signature'], dataId: '1' }, { MP_ACCESS_TOKEN: 'x' })).toThrow(/MP_WEBHOOK_SECRETO/)
    // data.id con letras: la firma se calcula en minúsculas
    expect(firmaValida({ firma: f.firmar('ABC123', 'r1', '1700000000'), solicitud: 'r1', dataId: 'ABC123' }, f.env)).toBe(true)
  })
  it('pago rechazado o con otro monto: no queda aprobado y lo dice', async () => {
    const p = await crearPreferencia(pedido('22'), f.env)
    const r = await obtenerPago(f.pagar(p.id, 'rejected').pago.id, {}, f.env)
    expect(r).toMatchObject({ aprobado: false, estado: 'rejected', detalle: 'cc_rejected_other_reason' })
    expect((await obtenerPago(f.pagar(p.id, 'approved', 100).pago.id, {}, f.env)).monto).toBe(100)
  })
  it('seguridad: con `esperado`, un pago de otro pedido, otro monto u otra moneda da error', async () => {
    const p = await crearPreferencia(pedido('50'), f.env)
    const id = f.pagar(p.id, 'approved').pago.id
    expect(await obtenerPago(id, { referencia: 'pedido-50', monto: 15980, moneda: 'clp' }, f.env)).toMatchObject({ aprobado: true, referencia: 'pedido-50' })
    await expect(obtenerPago(id, { referencia: 'pedido-51' }, f.env)).rejects.toThrow(/otro pedido/)
    await expect(obtenerPago(id, { monto: 15979.99 }, f.env)).rejects.toThrow(/monto/)
    await expect(obtenerPago(id, { moneda: 'USD' }, f.env)).rejects.toThrow(/USD/)
    // un pago aprobado por menos plata no pasa aunque la referencia sea la tuya
    const barato = f.pagar(p.id, 'approved', 100).pago.id
    await expect(obtenerPago(barato, { referencia: 'pedido-50', monto: 15980 }, f.env)).rejects.toThrow(/monto/)
  })
  it('valida antes de llamar', async () => {
    const n = s.llamadas.length
    await expect(crearPreferencia({ ...pedido(), items: [{ titulo: 'x', cantidad: 1.5, precio: 10 }] }, f.env)).rejects.toThrow(/entera/)
    await expect(crearPreferencia({ ...pedido(), items: [{ titulo: 'x', cantidad: 1, precio: 10.123 }] }, f.env)).rejects.toThrow(/decimales/)
    await expect(crearPreferencia({ ...pedido(), llave: 'payment_123' }, f.env)).rejects.toThrow(/guion bajo/)
    await expect(crearPreferencia({ ...pedido(), volverA: { exito: 'http://localhost:3000/ok' } }, f.env)).rejects.toThrow(/https/)
    await expect(obtenerPago('../../users/me', {}, f.env)).rejects.toThrow(/dígitos/)
    await expect(crearPreferencia(pedido(), {})).rejects.toThrow(/falta MP_ACCESS_TOKEN/)
    expect(s.llamadas.length).toBe(n)
  })
  it('reconoce los errores de Mercado Pago: token malo, no existe, límite y caído', async () => {
    await expect(crearPreferencia(pedido('30'), { ...f.env, MP_ACCESS_TOKEN: 'APP_USR-otro' })).rejects.toThrow(/no reconoce MP_ACCESS_TOKEN/)
    await expect(obtenerPago('1', {}, f.env)).rejects.toThrow(/404/)
    f.estado.limite = true
    await expect(crearPreferencia(pedido('31'), f.env)).rejects.toThrow(/429/)
    f.estado.limite = false
    s.modo.checkout = 'falla'
    await expect(crearPreferencia(pedido('32'), f.env)).rejects.toThrow(/503/)
    s.modo.checkout = 'normal'
  })
  it('la dirección del servicio solo cambia a una local, y nunca en producción', () => {
    expect(configMp({ MP_ACCESS_TOKEN: 'x', MP_URL: 'https://otro.example' }).url).toBe('https://api.mercadopago.com')
    expect(configMp({ MP_ACCESS_TOKEN: 'x', MP_URL: 'http://127.0.0.1:9', MP_AMBIENTE: 'produccion' })).toEqual({ token: 'x', url: 'https://api.mercadopago.com', produccion: true })
    expect(configMp(f.env).produccion).toBe(false)
  })
})
