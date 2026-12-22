import { createHash } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { LLAVES_FALSAS, montarFalso } from './falso'
import { configWompi, consultarTransaccion, crearLinkDePago, crearPago, firmaIntegridad, primeraVez, verificarEvento } from './modulo'

describe('adaptador Wompi', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('seguridad: ambiente explícito; llaves de producción sin ambiente, mezcladas o desconocidas = error', () => {
    expect(configWompi({ WOMPI_LLAVE_PUBLICA: 'pub_test_x' })).toMatchObject({ url: 'https://sandbox.wompi.co', produccion: false })
    expect(() => configWompi({ WOMPI_LLAVE_PRIVADA: 'prv_prod_x' })).toThrow(/WOMPI_AMBIENTE=produccion/)
    expect(() => configWompi({ WOMPI_AMBIENTE: 'producción', WOMPI_LLAVE_PRIVADA: 'prv_prod_x' })).toThrow(/sin tildes/)
    expect(() => configWompi({ WOMPI_AMBIENTE: 'produccion', WOMPI_LLAVE_PRIVADA: 'prv_test_x' })).toThrow(/de sandbox/)
    expect(() => configWompi({ WOMPI_AMBIENTE: 'produccion', WOMPI_LLAVE_PRIVADA: 'prv_prod_x', WOMPI_SECRETO_EVENTOS: 'test_events_x' })).toThrow(/WOMPI_SECRETO_EVENTOS/)
    expect(() => configWompi({ WOMPI_LLAVE_PRIVADA: 'sk_algo' })).toThrow(/no parece/)
    expect(configWompi({ WOMPI_AMBIENTE: 'produccion', WOMPI_LLAVE_PRIVADA: 'prv_prod_x', WOMPI_URL: 'http://127.0.0.1:9' }).url).toBe('https://production.wompi.co')
    expect(configWompi({ WOMPI_URL: 'https://otro.example' }).url).toBe('https://sandbox.wompi.co')
  })

  it('firma de integridad con el ejemplo de la documentación y página de pago firmada', () => {
    // cadenas de ejemplo de docs.wompi.co (Widget & Checkout Web), con y sin vencimiento
    const sha = (x: string) => createHash('sha256').update(x).digest('hex')
    expect(firmaIntegridad('sk8-438k4-xmxm392-sn2m', 2490000, 'COP', undefined, 'prod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6')).toBe(sha('sk8-438k4-xmxm392-sn2m2490000COPprod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6'))
    expect(firmaIntegridad('sk8-438k4-xmxm392-sn2m', 2490000, 'COP', '2023-06-09T20:28:50.000Z', 'prod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6')).toBe(sha('sk8-438k4-xmxm392-sn2m2490000COP2023-06-09T20:28:50.000Zprod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6'))
    const p = crearPago({ referencia: 'pedido-12', monto: 2490000, volverA: 'https://mi.app/gracias', correo: 'cliente@correo.co' }, f.env)
    const u = new URL(p.irA)
    expect(`${u.origin}${u.pathname}`).toBe('https://checkout.wompi.co/p/')
    expect(Object.fromEntries(u.searchParams)).toMatchObject({ 'public-key': LLAVES_FALSAS.WOMPI_LLAVE_PUBLICA, currency: 'COP', 'amount-in-cents': '2490000', reference: 'pedido-12', 'redirect-url': 'https://mi.app/gracias', 'signature:integrity': p.firma })
    expect(p.irA).not.toContain(LLAVES_FALSAS.WOMPI_SECRETO_INTEGRIDAD)
    // con vencimiento, la fecha entra en la firma
    const vence = new Date(Date.now() + 3_600_000)
    const q = crearPago({ referencia: 'pedido-13', monto: 100000, venceEn: vence }, f.env)
    expect(q.firma).toBe(firmaIntegridad('pedido-13', 100000, 'COP', vence.toISOString(), LLAVES_FALSAS.WOMPI_SECRETO_INTEGRIDAD))
  })

  it('checksum del evento con la cadena de ejemplo de la documentación', () => {
    // la documentación arma «1234-1610641025-49201APPROVED44900001530291411prod_events_…»; su checksum de ejemplo
    // (3476DDA5…) es ilustrativo y no es el SHA-256 de esa cadena, así que se usa el SHA-256 real
    const checksum = createHash('sha256').update('1234-1610641025-49201APPROVED44900001530291411prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z').digest('hex').toUpperCase()
    const data = { transaction: { id: '1234-1610641025-49201', status: 'APPROVED', amount_in_cents: 4490000 } }
    const crudo = JSON.stringify({ event: 'transaction.updated', data, environment: 'prod', signature: { properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'], checksum }, timestamp: 1530291411, sent_at: '2018-07-20T16:45:05.000Z' })
    const env = { WOMPI_AMBIENTE: 'produccion', WOMPI_SECRETO_EVENTOS: 'prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z' }
    expect(verificarEvento(crudo, undefined, env).transaccion).toEqual({ id: '1234-1610641025-49201', estado: 'APPROVED', monto: 4490000, referencia: null })
  })

  it('pago completo: evento verificado, una sola vez, y transacción confirmada con lo esperado', async () => {
    const ev = f.pagar('pedido-12', 2490000)
    const e = verificarEvento(ev.crudo, ev.checksum, f.env)
    expect(e).toMatchObject({ tipo: 'transaction.updated', ambiente: 'test', transaccion: { id: ev.transaccion.id, estado: 'APPROVED', monto: 2490000 } })
    expect(primeraVez(e.clave)).toBe(true)
    expect(primeraVez(e.clave)).toBe(false)
    const t = await consultarTransaccion(e.transaccion.id, { referencia: 'pedido-12', monto: 2490000 }, f.env)
    expect(t).toMatchObject({ aprobado: true, estado: 'APPROVED', referencia: 'pedido-12', monto: 2490000, moneda: 'COP', pruebas: true })
    expect(s.llamadas.at(-1)!.h.authorization).toBe(`Bearer ${LLAVES_FALSAS.WOMPI_LLAVE_PRIVADA}`)
    const rechazado = f.pagar('pedido-14', 100000, 'DECLINED')
    expect((await consultarTransaccion(rechazado.transaccion.id, {}, f.env)).aprobado).toBe(false)
  })

  it('seguridad: la vuelta (?id=…) y el evento del mismo pago entregan una sola vez', async () => {
    const ev = f.pagar('pedido-40', 2490000)
    const esperado = { referencia: 'pedido-40', monto: 2490000 }
    let entregas = 0
    const t1 = await consultarTransaccion(ev.transaccion.id, esperado, f.env)
    expect(t1.clave).toBe(`wompi:${ev.transaccion.id}`)
    if (t1.aprobado && primeraVez(t1.clave)) entregas++
    for (let i = 0; i < 2; i++) {
      const e = verificarEvento(ev.crudo, ev.checksum, f.env)
      const t = await consultarTransaccion(e.transaccion.id, esperado, f.env)
      expect(t.clave).toBe(t1.clave)
      expect(primeraVez(t.clave)).toBe(false)
      if (t.aprobado && primeraVez(t.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })
  it('seguridad: evento cambiado, de otro ambiente, sin firma del estado o con otro secreto se rechaza', () => {
    const ev = f.pagar('pedido-15', 100000, 'DECLINED')
    expect(() => verificarEvento(ev.crudo.replace('"DECLINED"', '"APPROVED"'), ev.checksum, f.env)).toThrow(/no calza/)
    expect(() => verificarEvento(ev.crudo, 'A'.repeat(64), f.env)).toThrow(/no calza/)
    expect(() => verificarEvento(ev.crudo, ev.checksum, { ...f.env, WOMPI_SECRETO_EVENTOS: 'test_events_otro' })).toThrow(/no calza/)
    const prod = f.pagar('pedido-16', 100000, 'APPROVED', { ambiente: 'prod' })
    expect(() => verificarEvento(prod.crudo, prod.checksum, f.env)).toThrow(/ambiente/)
    const sinEstado = f.pagar('pedido-17', 100000, 'APPROVED', { propiedades: ['transaction.id', 'transaction.amount_in_cents'] })
    expect(() => verificarEvento(sinEstado.crudo, sinEstado.checksum, f.env)).toThrow(/firmados/)
    expect(() => verificarEvento('nada', ev.checksum, f.env)).toThrow(/JSON/)
    // el checksum también se lee del cuerpo si no viene la cabecera
    expect(verificarEvento(Buffer.from(ev.crudo), undefined, f.env).transaccion.estado).toBe('DECLINED')
  })

  it('seguridad: con lo esperado, una transacción de otra referencia o monto no se da por pagada', async () => {
    const ev = f.pagar('pedido-18', 100000)
    await expect(consultarTransaccion(ev.transaccion.id, { referencia: 'pedido-99' }, f.env)).rejects.toThrow(/otra referencia/)
    await expect(consultarTransaccion(ev.transaccion.id, { monto: 999 }, f.env)).rejects.toThrow(/monto pagado/)
  })

  it('link de pago, validaciones y errores sin mostrar la llave', async () => {
    const l = await crearLinkDePago({ nombre: 'Polera', descripcion: 'Polera talla M', monto: 4990000 }, f.env)
    expect(l.irA).toBe(`https://checkout.wompi.co/l/${l.id}`)
    expect(s.llamadas.at(-1)!.cuerpo).toMatchObject({ name: 'Polera', single_use: true, collect_shipping: false, currency: 'COP', amount_in_cents: 4990000 })
    expect(() => crearPago({ referencia: 'con espacio', monto: 100 }, f.env)).toThrow(/sin espacios/)
    expect(() => crearPago({ referencia: 'p-1', monto: 99.5 }, f.env)).toThrow(/centavos/)
    expect(() => crearPago({ referencia: 'p-1', monto: 100, volverA: 'javascript:x' }, f.env)).toThrow(/http/)
    expect(() => crearPago({ referencia: 'p-1', monto: 100 }, { WOMPI_LLAVE_PUBLICA: 'pub_test_x' })).toThrow(/WOMPI_SECRETO_INTEGRIDAD/)
    const antes = s.llamadas.length
    await expect(consultarTransaccion('../../v1/otra', {}, f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(antes)
    const e = await consultarTransaccion('1234-1-1', {}, { ...f.env, WOMPI_LLAVE_PRIVADA: 'prv_test_otra' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó WOMPI_LLAVE_PRIVADA/)
    expect(String(e)).not.toContain('prv_test_otra')
    await expect(consultarTransaccion('1234-1-1', {}, f.env)).rejects.toThrow(/404/)
    s.modo.v1 = 'falla'
    await expect(consultarTransaccion('1234-1-1', {}, f.env)).rejects.toThrow(/503/)
    s.modo.v1 = 'normal'
  })
})
