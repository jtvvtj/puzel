import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso, SECRETO_FALSO } from './falso'
import { aEntero, aTexto, capturarPago, configPaypal, consultarPedido, crearPedido, primeraVez, verificarAviso } from './modulo'

describe('adaptador PayPal (Orders v2)', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const pedido = (extra: Partial<Parameters<typeof crearPedido>[0]> = {}) => ({ monto: 1500, moneda: 'USD', referencia: 'pedido-12', volverA: 'https://mi.app/paypal/vuelta', cancelarA: 'https://mi.app/carrito', ...extra })

  it('seguridad: el ambiente es obligatorio y explícito; la dirección local nunca en producción', () => {
    const claves = { PAYPAL_CLIENT_ID: 'a', PAYPAL_CLIENT_SECRET: 'b' }
    expect(() => configPaypal(claves)).toThrow(/PAYPAL_AMBIENTE/)
    expect(() => configPaypal({ ...claves, PAYPAL_AMBIENTE: 'producción' })).toThrow(/sin tildes/)
    expect(() => configPaypal({ ...claves, PAYPAL_AMBIENTE: 'live' })).toThrow(/sin tildes/)
    expect(() => configPaypal({ PAYPAL_AMBIENTE: 'sandbox' })).toThrow(/PAYPAL_CLIENT_ID/)
    expect(configPaypal({ ...claves, PAYPAL_AMBIENTE: 'sandbox' })).toMatchObject({ url: 'https://api-m.sandbox.paypal.com', produccion: false })
    expect(configPaypal({ ...claves, PAYPAL_AMBIENTE: 'produccion', PAYPAL_URL: 'http://127.0.0.1:9' }).url).toBe('https://api-m.paypal.com')
    expect(configPaypal({ ...claves, PAYPAL_AMBIENTE: 'sandbox', PAYPAL_URL: 'https://otro.example' }).url).toBe('https://api-m.sandbox.paypal.com')
  })

  it('montos en la unidad correcta de cada moneda', () => {
    expect(aTexto(1500, 'USD')).toBe('15.00')
    expect(aTexto(5, 'EUR')).toBe('0.05')
    expect(aTexto(500, 'JPY')).toBe('500')
    expect(() => aTexto(10.5, 'USD')).toThrow(/entero/)
    expect(() => aTexto(100, 'CLP')).toThrow(/no está entre/)
    expect(aEntero('15.00', 'USD')).toBe(1500)
    expect(aEntero('15.5', 'USD')).toBe(1550)
    expect(aEntero('500', 'JPY')).toBe(500)
    expect(aEntero('1e3', 'USD')).toBeNaN()
  })

  it('cobro completo: crear, aprobar, capturar (sin cobrar dos veces), aviso verificado', async () => {
    const p = await crearPedido(pedido({ llave: 'pedido-12', descripcion: 'Polera' }), f.env)
    expect(p.irA).toContain(`token=${p.id}`)
    const ll = s.llamadas.at(-1)!
    expect(ll.h.authorization).toMatch(/^Bearer A21AA/)
    expect(ll.h['paypal-request-id']).toBe('pedido-12')
    expect(ll.cuerpo).toMatchObject({ intent: 'CAPTURE', purchase_units: [{ custom_id: 'pedido-12', amount: { currency_code: 'USD', value: '15.00' } }] })
    // misma llave = mismo pedido
    expect((await crearPedido(pedido({ llave: 'pedido-12', descripcion: 'Polera' }), f.env)).id).toBe(p.id)

    await expect(capturarPago(p.id, {}, f.env)).rejects.toThrow(/todavía no aprueba/)
    f.aprobar(p.id)
    const r = await capturarPago(p.id, { referencia: 'pedido-12', monto: 1500, moneda: 'USD' }, f.env)
    expect(r).toMatchObject({ aprobado: true, estado: 'COMPLETED', estadoCaptura: 'COMPLETED', monto: 1500, moneda: 'USD', referencia: 'pedido-12', pruebas: true })
    expect(s.llamadas.at(-1)!.h['paypal-request-id']).toBe(`captura-${p.id}`)
    // capturar de nuevo devuelve lo mismo (misma PayPal-Request-Id), no cobra otra vez
    expect((await capturarPago(p.id, {}, f.env)).idCaptura).toBe(r.idCaptura)

    const a = f.aviso(p.id)
    const v = await verificarAviso(a.crudo, a.cabeceras, f.env)
    expect(v).toMatchObject({ tipo: 'PAYMENT.CAPTURE.COMPLETED', recursoId: r.idCaptura })
    expect(primeraVez(v.clave)).toBe(true)
    expect(primeraVez(v.clave)).toBe(false)
    expect((await consultarPedido(p.id, f.env)).aprobado).toBe(true)
  })

  it('seguridad: la vuelta (captura) y el aviso del mismo pago entregan una sola vez', async () => {
    const p = await crearPedido(pedido({ referencia: 'pedido-40', llave: 'pedido-40' }), f.env)
    f.aprobar(p.id)
    let entregas = 0
    const esperado = { referencia: 'pedido-40', monto: 1500, moneda: 'USD' }
    const r1 = await capturarPago(p.id, esperado, f.env)
    expect(r1.clave).toBe(`paypal:${p.id}`)
    if (r1.aprobado && primeraVez(r1.clave)) entregas++
    const a = f.aviso(p.id)
    for (let i = 0; i < 2; i++) {
      const v = await verificarAviso(a.crudo, a.cabeceras, f.env)
      expect(v.pedidoId).toBe(p.id)
      const r = await consultarPedido(v.pedidoId!, f.env, esperado)
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.aprobado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })
  it('seguridad: con lo esperado, un pedido de otra referencia o de otro monto no se da por pagado', async () => {
    const p = await crearPedido(pedido({ referencia: 'pedido-20' }), f.env)
    f.aprobar(p.id)
    await expect(capturarPago(p.id, { referencia: 'pedido-99' }, f.env)).rejects.toThrow(/otro pedido/)
    await expect(consultarPedido(p.id, f.env, { referencia: 'pedido-20', monto: 99999 })).rejects.toThrow(/monto pagado/)
    await expect(consultarPedido(p.id, f.env, { moneda: 'EUR' })).rejects.toThrow(/en USD/)
  })

  it('seguridad: avisos con el cuerpo cambiado, sin cabeceras o sin PAYPAL_WEBHOOK_ID se rechazan', async () => {
    const p = await crearPedido(pedido({ referencia: 'pedido-30' }), f.env)
    f.aprobar(p.id)
    await capturarPago(p.id, {}, f.env)
    const a = f.aviso(p.id)
    await expect(verificarAviso(a.crudo.replace('"COMPLETED"', '"PENDING"'), a.cabeceras, f.env)).rejects.toThrow(/FAILURE/)
    await expect(verificarAviso(a.crudo, {}, f.env)).rejects.toThrow(/PAYPAL-TRANSMISSION/)
    await expect(verificarAviso(a.crudo, a.cabeceras, { ...f.env, PAYPAL_WEBHOOK_ID: '' })).rejects.toThrow(/PAYPAL_WEBHOOK_ID/)
    await expect(verificarAviso(a.crudo, a.cabeceras, { ...f.env, PAYPAL_WEBHOOK_ID: 'OTROWEBHOOK1' })).rejects.toThrow(/FAILURE/)
    await expect(verificarAviso('no es json', a.cabeceras, f.env)).rejects.toThrow(/JSON/)
    // funciona con Headers y con el cuerpo como Buffer
    expect((await verificarAviso(Buffer.from(a.crudo), new Headers(a.cabeceras), f.env)).tipo).toBe('PAYMENT.CAPTURE.COMPLETED')
  })

  it('tarjeta rechazada, validaciones y errores sin mostrar el secreto', async () => {
    const p = await crearPedido(pedido({ referencia: 'pedido-40' }), f.env)
    f.aprobar(p.id)
    f.rechazarTarjeta(true)
    await expect(capturarPago(p.id, {}, f.env)).rejects.toThrow(/rechazó el medio de pago/)
    f.rechazarTarjeta(false)
    const antes = s.llamadas.length
    await expect(crearPedido(pedido({ monto: 0 }), f.env)).rejects.toThrow(/mayor que cero/)
    await expect(crearPedido(pedido({ volverA: 'javascript:alert(1)' }), f.env)).rejects.toThrow(/http/)
    await expect(crearPedido(pedido({ referencia: '' }), f.env)).rejects.toThrow(/referencia/)
    await expect(consultarPedido('../../v1/otra', f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(antes)
    const e = await crearPedido(pedido(), { ...f.env, PAYPAL_CLIENT_SECRET: 'otro' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó PAYPAL_CLIENT_ID/)
    expect(String(e)).not.toContain(SECRETO_FALSO)
  })

  it('si PayPal está caído lo dice', async () => {
    s.modo.v2 = 'falla'
    await expect(crearPedido(pedido(), f.env)).rejects.toThrow(/503/)
    s.modo.v2 = 'normal'
  })
})
