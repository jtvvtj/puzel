import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { LLAVE_FALSA, montarFalso } from './falso'
import { configConekta, consultarPago, crearPago, primeraVez, verificarAviso } from './modulo'

describe('adaptador Conekta', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const cliente = { nombre: 'Ana Pérez', correo: 'ana@correo.mx', telefono: '+5215555555555' }
  const pago = (extra: Partial<Parameters<typeof crearPago>[0]> = {}): Parameters<typeof crearPago>[0] => ({ metodo: 'checkout', productos: [{ nombre: 'Polera', precio: 25000 }, { nombre: 'Envío', precio: 5000, cantidad: 1 }], cliente, referencia: 'pedido-12', exitoA: 'https://mi.app/gracias', falloA: 'https://mi.app/carrito', ...extra })

  it('seguridad: el ambiente es obligatorio y explícito; la dirección local nunca en producción', () => {
    expect(() => configConekta({ CONEKTA_LLAVE_PRIVADA: LLAVE_FALSA })).toThrow(/CONEKTA_AMBIENTE/)
    expect(() => configConekta({ CONEKTA_AMBIENTE: 'producción', CONEKTA_LLAVE_PRIVADA: LLAVE_FALSA })).toThrow(/sin tildes/)
    expect(() => configConekta({ CONEKTA_AMBIENTE: 'test', CONEKTA_LLAVE_PRIVADA: LLAVE_FALSA })).toThrow(/sin tildes/)
    expect(() => configConekta({ CONEKTA_AMBIENTE: 'pruebas' })).toThrow(/CONEKTA_LLAVE_PRIVADA/)
    expect(() => configConekta({ CONEKTA_AMBIENTE: 'pruebas', CONEKTA_LLAVE_PRIVADA: 'pk_x' })).toThrow(/no parece/)
    expect(configConekta({ CONEKTA_AMBIENTE: 'produccion', CONEKTA_LLAVE_PRIVADA: LLAVE_FALSA, CONEKTA_URL: 'http://127.0.0.1:9' }).url).toBe('https://api.conekta.io')
    expect(configConekta({ CONEKTA_AMBIENTE: 'pruebas', CONEKTA_LLAVE_PRIVADA: LLAVE_FALSA, CONEKTA_URL: 'https://otro.example' }).url).toBe('https://api.conekta.io')
  })

  it('página de pago: crear, pagar, aviso firmado, consultar con lo esperado', async () => {
    const p = await crearPago(pago({ llave: 'pedido-12' }), f.env)
    expect(p).toMatchObject({ estado: 'pending_payment', monto: 30000, pruebas: true })
    expect(p.irA).toMatch(/^https:\/\/pay\.conekta\.com\/checkout\//)
    const ll = s.llamadas.at(-1)!
    expect(ll.h.authorization).toBe(`Bearer ${LLAVE_FALSA}`)
    expect(ll.h.accept).toBe('application/vnd.conekta-v2.3.0+json')
    expect(ll.h['idempotency-key']).toBe('pedido-12')
    expect(ll.cuerpo).toMatchObject({ currency: 'MXN', external_reference: 'pedido-12', line_items: [{ name: 'Polera', unit_price: 25000, quantity: 1 }, {}], checkout: { type: 'HostedPayment', allowed_payment_methods: ['card', 'cash', 'bank_transfer'] } })
    // misma llave = misma orden
    expect((await crearPago(pago({ llave: 'pedido-12' }), f.env)).id).toBe(p.id)

    const aviso = f.pagar(p.id)
    const a = verificarAviso(aviso.crudo, aviso.digest, f.env)
    expect(a).toMatchObject({ tipo: 'order.paid', ordenId: p.id, clave: `order.paid:${p.id}` })
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    expect(await consultarPago(a.ordenId!, { referencia: 'pedido-12', monto: 30000 }, f.env)).toMatchObject({ aprobado: true, estado: 'paid', monto: 30000, moneda: 'MXN', referencia: 'pedido-12', pruebas: true })
  })

  it('seguridad: la vuelta a exitoA y el aviso del mismo pago entregan una sola vez', async () => {
    const p = await crearPago(pago({ referencia: 'pedido-40', llave: 'pedido-40' }), f.env)
    const aviso = f.pagar(p.id)
    const esperado = { referencia: 'pedido-40', monto: 30000 }
    let entregas = 0
    const r1 = await consultarPago(p.id, esperado, f.env)
    expect(r1.clave).toBe(`conekta:${p.id}`)
    if (r1.aprobado && primeraVez(r1.clave)) entregas++
    for (let i = 0; i < 2; i++) {
      const a = verificarAviso(aviso.crudo, aviso.digest, f.env)
      const r = await consultarPago(a.ordenId!, esperado, f.env)
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.aprobado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('OXXO, SPEI y tarjeta', async () => {
    const vence = new Date(Date.now() + 86_400_000)
    const o = await crearPago(pago({ metodo: 'oxxo', referencia: 'pedido-13', venceEn: vence }), f.env)
    expect(o.efectivo).toMatchObject({ referencia: '93000262276908' })
    expect(s.llamadas.at(-1)!.cuerpo).toMatchObject({ charges: [{ payment_method: { type: 'cash', expires_at: Math.floor(vence.getTime() / 1000) } }] })
    const sp = await crearPago(pago({ metodo: 'spei', referencia: 'pedido-14' }), f.env)
    expect(sp.spei).toMatchObject({ clabe: '646180111805034237', banco: 'STP' })
    expect((await crearPago(pago({ metodo: 'tarjeta', referencia: 'pedido-15', tokenTarjeta: 'tok_test_visa_4242' }), f.env)).estado).toBe('paid')
    const r = await crearPago(pago({ metodo: 'tarjeta', referencia: 'pedido-16', tokenTarjeta: 'tok_test_card_declined' }), f.env)
    expect((await consultarPago(r.id, {}, f.env)).aprobado).toBe(false)
  })

  it('seguridad: firma mala, cuerpo cambiado, aviso de otro modo o sin llave pública se rechaza', async () => {
    const p = await crearPago(pago({ referencia: 'pedido-20' }), f.env)
    const aviso = f.pagar(p.id)
    expect(() => verificarAviso(aviso.crudo.replace('"paid"', '"paif"'), aviso.digest, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(aviso.crudo, Buffer.alloc(256).toString('base64'), f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(aviso.crudo, undefined, f.env)).toThrow(/DIGEST/)
    expect(() => verificarAviso(aviso.crudo, aviso.digest, { ...f.env, CONEKTA_LLAVE_WEBHOOK: '' })).toThrow(/CONEKTA_LLAVE_WEBHOOK/)
    expect(() => verificarAviso(aviso.crudo, aviso.digest, { ...f.env, CONEKTA_LLAVE_WEBHOOK: '-----BEGIN PUBLIC KEY-----\\nbasura\\n-----END PUBLIC KEY-----' })).toThrow(/no es una llave/)
    // un aviso de producción firmado de verdad no vale con CONEKTA_AMBIENTE=pruebas
    const vivo = JSON.stringify({ id: 'evt1', type: 'order.paid', livemode: true, data: { object: { id: 'ord_x1234', object: 'order' } } })
    expect(() => verificarAviso(vivo, f.firmar(vivo), f.env)).toThrow(/modo producción/)
    expect(verificarAviso(Buffer.from(aviso.crudo), [aviso.digest], f.env).tipo).toBe('order.paid')
  })

  it('seguridad: con lo esperado, otra referencia u otro monto no se dan por pagados; una llave de producción con ambiente de pruebas se detiene', async () => {
    const p = await crearPago(pago({ referencia: 'pedido-21' }), f.env)
    f.pagar(p.id)
    await expect(consultarPago(p.id, { referencia: 'pedido-99' }, f.env)).rejects.toThrow(/otra referencia/)
    await expect(consultarPago(p.id, { monto: 1 }, f.env)).rejects.toThrow(/monto pagado/)
    const s2 = await new Servicios().abrir()
    try {
      const vivo = montarFalso(s2, { livemode: true })
      await expect(crearPago(pago(), { ...vivo.env, CONEKTA_AMBIENTE: 'pruebas' })).rejects.toThrow(/es de producción/)
    } finally {
      s2.cerrar()
    }
  })

  it('valida antes de llamar y reconoce los errores de Conekta sin mostrar la llave', async () => {
    const antes = s.llamadas.length
    await expect(crearPago(pago({ productos: [{ nombre: 'Polera', precio: 250.5 }] }), f.env)).rejects.toThrow(/entero/)
    await expect(crearPago(pago({ productos: [{ nombre: 'P', precio: 100 }] }), f.env)).rejects.toThrow(/3 a 249/)
    await expect(crearPago(pago({ exitoA: 'javascript:x' }), f.env)).rejects.toThrow(/http/)
    await expect(crearPago(pago({ metodo: 'tarjeta', tokenTarjeta: '4242424242424242' }), f.env)).rejects.toThrow(/token/)
    await expect(crearPago(pago({ cliente: { ...cliente, telefono: 'abc' } }), f.env)).rejects.toThrow(/teléfono/)
    await expect(consultarPago('../../orders', {}, f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(antes)
    const e = await crearPago(pago(), { ...f.env, CONEKTA_LLAVE_PRIVADA: 'key_OtraLlave999' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó CONEKTA_LLAVE_PRIVADA/)
    expect(String(e)).not.toContain('key_OtraLlave999')
    await expect(consultarPago('ord_noexiste1', {}, f.env)).rejects.toThrow(/no ha sido encontrado/)
    s.modo.orders = 'falla'
    await expect(crearPago(pago(), f.env)).rejects.toThrow(/503/)
    s.modo.orders = 'normal'
  })
})
