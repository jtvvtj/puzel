import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { firmarAviso, montarFalso, SECRETO_FALSO } from './falso'
import { configStripe, consultarPago, crearPago, primeraVez, verificarAviso } from './modulo'

describe('adaptador Stripe Checkout', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const pedido = (extra: Partial<Parameters<typeof crearPago>[0]> = {}) => ({ productos: [{ nombre: 'Polera', precio: 1500, cantidad: 2 }, { nombre: 'Envío', precio: 500 }], exitoA: 'https://mi.app/gracias', referencia: 'pedido-12', ...extra })

  it('solo acepta claves de prueba salvo que se pida producción, y la dirección local nunca en producción', () => {
    expect(() => configStripe({})).toThrow(/STRIPE_SECRET_KEY.*apikeys/)
    expect(() => configStripe({ STRIPE_SECRET_KEY: 'pk_test_abc' })).toThrow(/no parece/)
    expect(() => configStripe({ STRIPE_SECRET_KEY: 'sk_live_abc' })).toThrow(/STRIPE_AMBIENTE=produccion/)
    expect(configStripe({ STRIPE_SECRET_KEY: 'sk_test_abc' })).toMatchObject({ url: 'https://api.stripe.com', produccion: false })
    expect(configStripe({ STRIPE_SECRET_KEY: 'sk_test_abc', STRIPE_URL: 'https://otro.example' }).url).toBe('https://api.stripe.com')
    expect(configStripe({ STRIPE_SECRET_KEY: 'rk_live_abc', STRIPE_AMBIENTE: 'produccion', STRIPE_URL: 'http://127.0.0.1:9' }).url).toBe('https://api.stripe.com')
  })

  it('pago completo: crear, pagar, aviso firmado, consultar', async () => {
    const p = await crearPago(pedido({ llave: 'pedido-12' }), f.env)
    expect(p.id).toMatch(/^cs_test_/)
    expect(p.url).toContain(p.id)
    const ll = s.llamadas.at(-1)!
    expect(ll.h.authorization).toBe(`Bearer ${f.env.STRIPE_SECRET_KEY}`)
    expect(ll.h['content-type']).toBe('application/x-www-form-urlencoded')
    expect(ll.h['idempotency-key']).toBe('pedido-12')
    const d = new URLSearchParams(String(ll.cuerpo))
    expect(d.get('success_url')).toBe('https://mi.app/gracias?session_id={CHECKOUT_SESSION_ID}')
    expect(d.get('line_items[0][price_data][unit_amount]')).toBe('1500')
    expect(d.get('line_items[1][quantity]')).toBe('1')
    expect(d.get('client_reference_id')).toBe('pedido-12')

    expect((await consultarPago(p.id, f.env)).pagado).toBe(false)
    const aviso = f.pagar(p.id)
    const a = verificarAviso(aviso.crudo, aviso.firma, {}, f.env)
    expect(a).toMatchObject({ tipo: 'checkout.session.completed', objetoId: p.id, clave: `checkout.session.completed:${p.id}` })
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    const r = await consultarPago(a.objetoId!, f.env)
    expect(r).toMatchObject({ pagado: true, estado: 'complete', estadoPago: 'paid', monto: 3500, moneda: 'usd', referencia: 'pedido-12', correo: 'cliente@correo.cl' })
  })

  it('seguridad: la vuelta a «gracias» y el aviso del mismo pago entregan una sola vez', async () => {
    const p = await crearPago(pedido({ referencia: 'pedido-40' }), f.env)
    const aviso = f.pagar(p.id)
    let entregas = 0
    // 1) la persona vuelve con ?session_id=…
    const r1 = await consultarPago(p.id, f.env)
    expect(r1.clave).toBe(`stripe:${p.id}`)
    if (r1.pagado && primeraVez(r1.clave)) entregas++
    // 2) llega el aviso (y además repetido)
    for (let i = 0; i < 2; i++) {
      const a = verificarAviso(aviso.crudo, aviso.firma, {}, f.env)
      const r = await consultarPago(a.objetoId!, f.env)
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.pagado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('con la misma llave no crea dos cobros; con otros datos Stripe lo rechaza', async () => {
    const a = await crearPago(pedido({ llave: 'pedido-20' }), f.env)
    const b = await crearPago(pedido({ llave: 'pedido-20' }), f.env)
    expect(a.id).toBe(b.id)
    await expect(crearPago(pedido({ llave: 'pedido-20', referencia: 'otro' }), f.env)).rejects.toThrow(/llave ya se usó/)
  })

  it('firma de avisos: rechaza firma mala, cuerpo cambiado, aviso viejo y cabecera vacía', () => {
    const crudo = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed', data: { object: { id: 'cs_test_1' } } })
    const t = Math.floor(Date.now() / 1000)
    expect(verificarAviso(crudo, firmarAviso(crudo, SECRETO_FALSO, t), {}, f.env).id).toBe('evt_1')
    // varias v1 (al cambiar el secreto Stripe firma con los dos): basta que calce una; otras entradas se ignoran
    const buena = firmarAviso(crudo, SECRETO_FALSO, t).split(',')[1]
    expect(verificarAviso(crudo, `t=${t},v1=${'0'.repeat(64)},${buena},secret=whsec_****,payload=ab12`, {}, f.env).id).toBe('evt_1')
    expect(() => verificarAviso(crudo, firmarAviso(crudo, 'whsec_otro', t), {}, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(crudo.replace('evt_1', 'evt_2'), firmarAviso(crudo, SECRETO_FALSO, t), {}, f.env)).toThrow(/no calza/)
    // solo v0 (la de mentira del sandbox) no sirve
    expect(() => verificarAviso(crudo, `t=${t},v0=${'a'.repeat(64)}`, {}, f.env)).toThrow(/v1/)
    expect(() => verificarAviso(crudo, firmarAviso(crudo, SECRETO_FALSO, t - 301), {}, f.env)).toThrow(/viejo/)
    expect(verificarAviso(crudo, firmarAviso(crudo, SECRETO_FALSO, t - 301), { toleranciaSegundos: 600 }, f.env).id).toBe('evt_1')
    expect(() => verificarAviso(crudo, firmarAviso(crudo), { toleranciaSegundos: 0 }, f.env)).toThrow(/mayor que cero/)
    expect(() => verificarAviso(crudo, undefined, {}, f.env)).toThrow(/Stripe-Signature/)
    expect(() => verificarAviso(crudo, firmarAviso(crudo), {}, {})).toThrow(/STRIPE_WEBHOOK_SECRET/)
    // funciona igual con el cuerpo como Buffer
    expect(verificarAviso(Buffer.from(crudo), firmarAviso(crudo), {}, f.env).tipo).toBe('checkout.session.completed')
  })

  it('valida antes de llamar y reconoce los errores de Stripe', async () => {
    const antes = s.llamadas.length
    await expect(crearPago(pedido({ productos: [{ nombre: 'x', precio: 10.5 }] }), f.env)).rejects.toThrow(/entero/)
    await expect(crearPago(pedido({ productos: [] }), f.env)).rejects.toThrow(/entre 1 y 100/)
    await expect(crearPago(pedido({ moneda: 'dólar' }), f.env)).rejects.toThrow(/3 letras/)
    await expect(crearPago(pedido({ exitoA: 'javascript:alert(1)' }), f.env)).rejects.toThrow(/http/)
    await expect(consultarPago('../../v1/customers', f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(antes)
    await expect(crearPago(pedido(), { ...f.env, STRIPE_SECRET_KEY: 'sk_test_otra' })).rejects.toThrow(/Invalid API Key/)
    await expect(consultarPago('cs_test_noexiste', f.env)).rejects.toThrow(/No such checkout.session/)
  })

  it('si Stripe está caído o limita, lo dice sin mostrar la clave', async () => {
    s.modo.v1 = 'falla'
    await expect(crearPago(pedido(), f.env)).rejects.toThrow(/503/)
    s.modo.v1 = 'normal'
    const srv = createServer((_q, r) => r.writeHead(429, { 'content-type': 'application/json' }).end('{"error":{"type":"invalid_request_error","message":"Too many requests"}}'))
    await new Promise<void>((ok) => srv.listen(0, '127.0.0.1', ok))
    try {
      const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`
      const e = await crearPago(pedido(), { ...f.env, STRIPE_URL: url }).catch((x: Error) => x)
      expect(String(e)).toMatch(/demasiadas llamadas/)
      expect(String(e)).not.toContain(f.env.STRIPE_SECRET_KEY)
    } finally {
      srv.close()
    }
  })
})
