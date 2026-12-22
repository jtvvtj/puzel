import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { LLAVE_FALSA, montarFalso } from './falso'
import { cancelarFactura, configFacturapi, consultarFactura, crearCliente, descargarFactura, emitirFactura } from './modulo'

describe('adaptador Facturapi', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  afterEach(() => vi.unstubAllGlobals())
  const cliente = { razonSocial: 'Dunder Mifflin', rfc: 'abc101010111', regimen: '601', cp: '01234', correo: 'pagos@dm.mx' }
  const factura = (extra: Partial<Parameters<typeof emitirFactura>[0]> = {}): Parameters<typeof emitirFactura>[0] => ({ cliente, productos: [{ descripcion: 'Polera', claveProducto: '53101600', precio: 29000, cantidad: 2 }], formaPago: '04', ...extra })

  it('seguridad: el ambiente es obligatorio y explícito; la dirección local nunca en producción', () => {
    expect(() => configFacturapi({ FACTURAPI_LLAVE: LLAVE_FALSA })).toThrow(/FACTURAPI_AMBIENTE/)
    expect(() => configFacturapi({ FACTURAPI_AMBIENTE: 'test', FACTURAPI_LLAVE: LLAVE_FALSA })).toThrow(/sin tildes/)
    expect(() => configFacturapi({ FACTURAPI_AMBIENTE: 'pruebas' })).toThrow(/FACTURAPI_LLAVE/)
    expect(() => configFacturapi({ FACTURAPI_AMBIENTE: 'pruebas', FACTURAPI_LLAVE: 'pk_publica123456' })).toThrow(/no parece/)
    expect(() => configFacturapi({ FACTURAPI_AMBIENTE: 'produccion', FACTURAPI_LLAVE: LLAVE_FALSA })).toThrow(/sk_test_/)
    expect(configFacturapi({ FACTURAPI_AMBIENTE: 'produccion', FACTURAPI_LLAVE: 'sk_live_Algo12345678', FACTURAPI_URL: 'http://127.0.0.1:9' }).url).toBe('https://www.facturapi.io/v2')
    expect(configFacturapi({ FACTURAPI_AMBIENTE: 'pruebas', FACTURAPI_LLAVE: LLAVE_FALSA, FACTURAPI_URL: 'https://otro.example' }).url).toBe('https://www.facturapi.io/v2')
  })

  it('cliente, factura con llave, consulta y cancelación', async () => {
    const c = await crearCliente(cliente, f.env)
    expect(c).toMatchObject({ razonSocial: 'Dunder Mifflin', rfc: 'ABC101010111', pruebas: true })
    const ll = s.llamadas.at(-1)!
    expect(ll.h.authorization).toBe(`Bearer ${LLAVE_FALSA}`)
    expect(ll.cuerpo).toEqual({ legal_name: 'Dunder Mifflin', tax_id: 'ABC101010111', tax_system: '601', address: { zip: '01234' }, email: 'pagos@dm.mx' })

    const fa = await emitirFactura(factura({ cliente: c.id, referencia: 'pedido-12', llave: 'pedido-12' }), f.env)
    expect(fa).toMatchObject({ estado: 'valid', cancelacion: 'none', total: 58000, referencia: 'pedido-12', pruebas: true })
    expect(fa.uuid).toMatch(/^[0-9A-F-]{36}$/)
    expect(s.llamadas.at(-1)!.cuerpo).toEqual({ type: 'I', customer: c.id, items: [{ quantity: 2, product: { description: 'Polera', product_key: '53101600', price: 290, tax_included: true } }], payment_form: '04', payment_method: 'PUE', external_id: 'pedido-12', idempotency_key: 'pedido-12' })
    // misma llave: no se emite otra
    await expect(emitirFactura(factura({ cliente: c.id, llave: 'pedido-12' }), f.env)).rejects.toThrow(/llave ya se usó/)
    expect(f.facturas.size).toBe(1)

    // cancelación que el cliente tiene que aceptar (más de 500 pesos en el falso)
    const pend = await cancelarFactura(fa.id, '02', undefined, f.env)
    expect(pend).toMatchObject({ estado: 'valid', cancelacion: 'pending' })
    expect(s.llamadas.at(-1)!.ruta).toBe(`/invoices/${fa.id}?motive=02`)
    expect((await consultarFactura(fa.id, f.env)).cancelacion).toBe('pending')

    const chica = await emitirFactura(factura({ productos: [{ descripcion: 'Calcetines', claveProducto: '53101600', precio: 9900 }] }), f.env)
    expect(await cancelarFactura(chica.id, '01', fa.uuid!, f.env)).toMatchObject({ estado: 'canceled', cancelacion: 'accepted' })
    expect(s.llamadas.at(-1)!.ruta).toBe(`/invoices/${chica.id}?motive=01&substitution=${fa.uuid}`)
  })

  it('descarga el PDF como bytes y reconoce el error en JSON', async () => {
    const fa = await emitirFactura(factura(), f.env)
    await expect(descargarFactura(fa.id, 'pdf', f.env)).rejects.toThrow(/no descarga archivos/)
    const pdf = new TextEncoder().encode('%PDF-1.7 factura de mentira')
    const pedidos: string[] = []
    vi.stubGlobal('fetch', async (u: string, o: RequestInit) => {
      pedidos.push(`${o.method} ${u} ${(o.headers as Record<string, string>).authorization}`)
      return new Response(pdf, { status: 200, headers: { 'content-type': 'application/pdf' } })
    })
    expect(Buffer.from(await descargarFactura(fa.id, 'pdf', f.env)).toString()).toBe('%PDF-1.7 factura de mentira')
    expect(pedidos).toEqual([`GET ${s.url}/invoices/${fa.id}/pdf Bearer ${LLAVE_FALSA}`])
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ ok: false, message: 'No se encontró la factura.', status: 404, code: 'resource_not_found' }), { status: 404, headers: { 'content-type': 'application/json' } }))
    await expect(descargarFactura(fa.id, 'xml', f.env)).rejects.toThrow(/404.*No se encontró/)
  })

  it('seguridad: una llave sk_live_ con ambiente de pruebas no llega a llamar (no timbra una factura real)', async () => {
    const antes = s.llamadas.length
    await expect(emitirFactura(factura(), { ...f.env, FACTURAPI_LLAVE: 'sk_live_RealDeVerdad12345' })).rejects.toThrow(/es de producción/)
    expect(s.llamadas.length).toBe(antes)
  })

  it('seguridad: una llave de producción con ambiente de pruebas se detiene antes de usar lo que emitió', async () => {
    const s2 = await new Servicios().abrir()
    try {
      const vivo = montarFalso(s2, { livemode: true })
      await expect(emitirFactura(factura(), { ...vivo.env, FACTURAPI_AMBIENTE: 'pruebas' })).rejects.toThrow(/es de producción/)
    } finally {
      s2.cerrar()
    }
  })

  it('valida antes de llamar y reconoce los errores de Facturapi sin mostrar la llave', async () => {
    const antes = s.llamadas.length
    await expect(emitirFactura(factura({ productos: [{ descripcion: 'Polera', claveProducto: '53101600', precio: 290.5 }] }), f.env)).rejects.toThrow(/entero/)
    await expect(emitirFactura(factura({ productos: [{ descripcion: 'Polera', claveProducto: '123', precio: 100 }] }), f.env)).rejects.toThrow(/8 dígitos/)
    await expect(emitirFactura(factura({ formaPago: 'tarjeta' }), f.env)).rejects.toThrow(/forma de pago/)
    await expect(emitirFactura(factura({ metodoPago: 'PPD' }), f.env)).rejects.toThrow(/99/)
    await expect(emitirFactura(factura({ cliente: { ...cliente, rfc: 'no-es-rfc' } }), f.env)).rejects.toThrow(/RFC/)
    await expect(emitirFactura(factura({ cliente: { ...cliente, razonSocial: 'Dunder Mifflin S.A. de C.V.' } }), f.env)).rejects.toThrow(/régimen societario/)
    await expect(emitirFactura(factura({ cliente: '../customers' }), f.env)).rejects.toThrow(/id del cliente/)
    await expect(cancelarFactura('abc123456', '01', undefined, f.env)).rejects.toThrow(/sustituye/)
    await expect(descargarFactura('abc123456', 'docx' as 'pdf', f.env)).rejects.toThrow(/pdf, xml o zip/)
    await expect(consultarFactura('../../organizations', f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(antes)
    const e = await crearCliente(cliente, { ...f.env, FACTURAPI_LLAVE: 'sk_test_OtraQueNoEs999' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó FACTURAPI_LLAVE/)
    expect(String(e)).not.toContain('sk_test_OtraQueNoEs999')
    await expect(crearCliente({ ...cliente, rfc: 'XXX010101XX1' }, f.env)).rejects.toThrow(/400.*SAT.*tax_id/)
    s.modo.invoices = 'falla'
    await expect(emitirFactura(factura(), f.env)).rejects.toThrow(/503/)
    s.modo.invoices = 'normal'
  })
})
