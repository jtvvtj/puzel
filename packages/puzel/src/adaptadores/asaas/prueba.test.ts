import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { CLAVES_FALSAS, montarFalso } from './falso'
import { configAsaas, consultarCobro, crearCliente, crearCobro, documentoValido, pixDelCobro, primeraVez, simularPago, verificarAviso } from './modulo'

describe('adaptador Asaas', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  let cliente = ''
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
    cliente = (await crearCliente({ nombre: 'Maria Souza', cpfCnpj: '529.982.247-25', correo: 'maria@correo.com.br' }, f.env)).id
  })
  afterAll(() => s.cerrar())

  it('seguridad: ambiente explícito siempre; clave de otro ambiente o desconocida = error', () => {
    expect(() => configAsaas({ ASAAS_API_KEY: '$aact_hmlg_x' })).toThrow(/falta ASAAS_AMBIENTE/)
    expect(() => configAsaas({ ASAAS_AMBIENTE: 'producción', ASAAS_API_KEY: '$aact_prod_x' })).toThrow(/sin tildes/)
    expect(() => configAsaas({ ASAAS_AMBIENTE: 'sandbox', ASAAS_API_KEY: '$aact_prod_x' })).toThrow(/de producción/)
    expect(() => configAsaas({ ASAAS_AMBIENTE: 'produccion', ASAAS_API_KEY: '$aact_hmlg_x' })).toThrow(/de sandbox/)
    expect(() => configAsaas({ ASAAS_AMBIENTE: 'sandbox', ASAAS_API_KEY: 'aact_hmlg_x' })).toThrow(/no parece/)
    expect(configAsaas({ ASAAS_AMBIENTE: 'sandbox' })).toEqual({ url: 'https://api-sandbox.asaas.com', produccion: false })
    expect(configAsaas({ ASAAS_AMBIENTE: 'produccion', ASAAS_API_KEY: '$aact_prod_x', ASAAS_URL: 'http://127.0.0.1:9' }).url).toBe('https://api.asaas.com')
    expect(configAsaas({ ASAAS_AMBIENTE: 'sandbox', ASAAS_URL: 'https://otro.example' }).url).toBe('https://api-sandbox.asaas.com')
  })

  it('cliente y cobro Pix con la clave en access_token y User-Agent; QR copia y pega', async () => {
    const llamadaCliente = s.llamadas.find((l) => l.ruta === '/v3/customers')!
    expect(llamadaCliente.cuerpo).toEqual({ name: 'Maria Souza', cpfCnpj: '52998224725', email: 'maria@correo.com.br' })
    const c = await crearCobro({ cliente, medio: 'PIX', monto: 4990, vence: '2027-01-10', referencia: 'pedido-12' }, f.env)
    const ll = s.llamadas.at(-1)!
    expect(ll.h.access_token).toBe(CLAVES_FALSAS.ASAAS_API_KEY)
    expect(ll.h['user-agent']).toBe('app-hecha-con-puzel')
    expect(ll.cuerpo).toEqual({ customer: cliente, billingType: 'PIX', value: 49.9, dueDate: '2027-01-10', externalReference: 'pedido-12' })
    expect(c).toMatchObject({ estado: 'PENDING', irA: expect.stringMatching(/^https:\/\/sandbox\.asaas\.com\/i\//) })
    const qr = await pixDelCobro(c.id, f.env)
    expect(qr.copiaYPega).toMatch(/^000201/)
    expect(qr.imagenBase64).toMatch(/^iVBOR/)
    const b = await crearCobro({ cliente, medio: 'BOLETO', monto: 10000, vence: '2027-01-10', referencia: 'pedido-13' }, f.env)
    expect(b.boleto).toMatch(/\/b\/pdf\//)
  })

  it('pago completo: aviso con token, una sola vez, y cobro confirmado con lo esperado', async () => {
    const c = await crearCobro({ cliente, medio: 'PIX', monto: 4990, vence: '2027-01-10', referencia: 'pedido-20' }, f.env)
    const ev = f.pagar(c.id)
    const a = verificarAviso(ev.crudo, ev.token, f.env)
    expect(a).toMatchObject({ tipo: 'PAYMENT_RECEIVED', cobroId: c.id })
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    const r = await consultarCobro(a.cobroId!, { referencia: 'pedido-20', monto: 4990 }, f.env)
    expect(r).toEqual({ pagado: true, disponible: true, estado: 'RECEIVED', id: c.id, referencia: 'pedido-20', monto: 4990, medio: 'PIX', pruebas: true, clave: `asaas:${c.id}` })
  })

  it('seguridad: la vuelta y los avisos del mismo cobro (CONFIRMED y luego RECEIVED) entregan una sola vez', async () => {
    const c = await crearCobro({ cliente, medio: 'CREDIT_CARD', monto: 4990, vence: '2027-01-10', referencia: 'pedido-40' }, f.env)
    const confirmado = f.pagar(c.id, 'CONFIRMED')
    const esperado = { referencia: 'pedido-40', monto: 4990 }
    let entregas = 0
    const r1 = await consultarCobro(c.id, esperado, f.env)
    expect(r1.clave).toBe(`asaas:${c.id}`)
    if (r1.pagado && primeraVez(r1.clave)) entregas++
    for (const ev of [confirmado, f.pagar(c.id, 'RECEIVED')]) {
      const a = verificarAviso(ev.crudo, ev.token, f.env)
      const r = await consultarCobro(a.cobroId!, esperado, f.env)
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.pagado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('tarjeta confirmada: pagado pero el dinero aún no está disponible; simularPago solo en sandbox', async () => {
    const c = await crearCobro({ cliente, medio: 'CREDIT_CARD', monto: 1990, vence: '2027-01-10', referencia: 'pedido-21' }, f.env)
    expect((await consultarCobro(c.id, {}, f.env)).pagado).toBe(false)
    expect(await simularPago(c.id, f.env)).toEqual({ estado: 'CONFIRMED' })
    expect(s.llamadas.at(-1)!.ruta).toBe(`/v3/sandbox/payment/${c.id}/confirm`)
    expect(await consultarCobro(c.id, {}, f.env)).toMatchObject({ pagado: true, disponible: false, estado: 'CONFIRMED' })
    await expect(simularPago(c.id, { ASAAS_AMBIENTE: 'produccion', ASAAS_API_KEY: '$aact_prod_x' })).rejects.toThrow(/solo en sandbox/)
  })

  it('seguridad: aviso con otro token, sin token, o token igual a la clave de API se rechaza', () => {
    const cuerpo = JSON.stringify({ id: 'evt_1', event: 'PAYMENT_RECEIVED', payment: { id: 'pay_1' } })
    expect(() => verificarAviso(cuerpo, 'otro-token-cualquiera-de-largo', f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(cuerpo, undefined, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(cuerpo, f.env.ASAAS_API_KEY, { ...f.env, ASAAS_WEBHOOK_TOKEN: f.env.ASAAS_API_KEY })).toThrow(/no puede ser la clave/)
    expect(() => verificarAviso(cuerpo, 'corto', { ...f.env, ASAAS_WEBHOOK_TOKEN: 'corto' })).toThrow(/muy corto/)
    expect(() => verificarAviso('nada', f.env.ASAAS_WEBHOOK_TOKEN, f.env)).toThrow(/JSON/)
    expect(verificarAviso(Buffer.from(cuerpo), [f.env.ASAAS_WEBHOOK_TOKEN], f.env).clave).toBe('evt_1')
  })

  it('seguridad: con lo esperado, un cobro de otra referencia o monto no se da por pagado', async () => {
    const c = await crearCobro({ cliente, medio: 'PIX', monto: 4990, vence: '2027-01-10', referencia: 'pedido-30' }, f.env)
    f.pagar(c.id)
    await expect(consultarCobro(c.id, { referencia: 'pedido-99' }, f.env)).rejects.toThrow(/otra referencia/)
    await expect(consultarCobro(c.id, { monto: 100 }, f.env)).rejects.toThrow(/monto del cobro/)
  })

  it('validaciones y errores sin mostrar la clave', async () => {
    expect(documentoValido('11.222.333/0001-81')).toBe('11222333000181')
    expect(() => documentoValido('111.111.111-11')).toThrow(/no es válido/)
    expect(() => documentoValido('529.982.247-24')).toThrow(/no es válido/)
    const n = s.llamadas.length
    await expect(crearCobro({ cliente, medio: 'PIX', monto: 49.9, vence: '2027-01-10', referencia: 'p-1' }, f.env)).rejects.toThrow(/centavos/)
    await expect(crearCobro({ cliente, medio: 'PIX', monto: 100, vence: '10/01/2027', referencia: 'p-1' }, f.env)).rejects.toThrow(/AAAA-MM-DD/)
    await expect(crearCobro({ cliente, medio: 'PIX', monto: 100, vence: '2027-01-10', referencia: 'con espacio' }, f.env)).rejects.toThrow(/sin espacios/)
    await expect(consultarCobro('../../v3/otra', {}, f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(n)
    const e = await consultarCobro('pay_1', {}, { ...f.env, ASAAS_API_KEY: '$aact_hmlg_otra' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó ASAAS_API_KEY/)
    expect(String(e)).not.toContain('$aact_hmlg_otra')
    await expect(crearCobro({ cliente: 'cus_noexiste', medio: 'PIX', monto: 100, vence: '2027-01-10', referencia: 'p-1' }, f.env)).rejects.toThrow(/Customer Inválido/)
    s.modo.v3 = 'falla'
    await expect(consultarCobro('pay_1', {}, f.env)).rejects.toThrow(/503/)
    s.modo.v3 = 'normal'
  })
})
