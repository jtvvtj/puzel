import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { CLAVE_PRUEBAS, montarFalso } from './falso'
import { configRedsys, crearPago, firmar, primeraVez, verificarNotificacion } from './modulo'

describe('adaptador Redsys (TPV Virtual por redirección)', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const pago = (pedido = '2026A0000001', extra: Record<string, unknown> = {}) => ({ pedido, monto: 4345, avisarA: 'https://mi.app/api/redsys/aviso', exitoA: 'https://mi.app/gracias', falloA: 'https://mi.app/carrito', ...extra })
  /** El navegador envía el formulario a Redsys (aquí, al de mentira). */
  const enviar = async (form: ReturnType<typeof crearPago>) => (await fetch(form.url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form.campos).toString() })).json()

  it('sin claves usa el entorno de pruebas público; en producción exige las propias y no acepta otra dirección', () => {
    expect(() => configRedsys({})).toThrow(/falta REDSYS_AMBIENTE/)
    expect(configRedsys({ REDSYS_AMBIENTE: 'pruebas' })).toMatchObject({ comercio: '999008881', terminal: '001', url: 'https://sis-t.redsys.es:25443/sis/realizarPago', firma: 'HMAC_SHA256_V1', produccion: false })
    expect(() => configRedsys({ REDSYS_AMBIENTE: 'produccion' })).toThrow(/REDSYS_CODIGO_COMERCIO/)
    const reales = { REDSYS_CODIGO_COMERCIO: '123456789', REDSYS_TERMINAL: '1', REDSYS_CLAVE: CLAVE_PRUEBAS }
    expect(configRedsys({ ...reales, REDSYS_AMBIENTE: 'produccion', REDSYS_URL: 'http://127.0.0.1:9' }).url).toBe('https://sis.redsys.es/sis/realizarPago')
    expect(configRedsys({ REDSYS_AMBIENTE: 'pruebas', REDSYS_URL: 'https://otro.example' }).url).toBe('https://sis-t.redsys.es:25443/sis/realizarPago')
  })

  it('seguridad: un ambiente mal escrito, sin poner con datos de verdad, o producción con el comercio de pruebas = error', () => {
    const reales = { REDSYS_CODIGO_COMERCIO: '123456789', REDSYS_TERMINAL: '1', REDSYS_CLAVE: CLAVE_PRUEBAS }
    expect(() => configRedsys({ ...reales, REDSYS_AMBIENTE: 'producción' })).toThrow(/sin tildes/)
    expect(() => configRedsys({ ...reales, REDSYS_AMBIENTE: 'real' })).toThrow(/sin tildes/)
    expect(() => configRedsys(reales)).toThrow(/REDSYS_AMBIENTE=produccion/)
    expect(() => configRedsys({ REDSYS_AMBIENTE: 'produccion', REDSYS_CODIGO_COMERCIO: '999008881', REDSYS_TERMINAL: '1', REDSYS_CLAVE: CLAVE_PRUEBAS })).toThrow(/público de pruebas/)
    expect(() => configRedsys({ REDSYS_AMBIENTE: 'pruebas', REDSYS_FIRMA: 'SHA1' })).toThrow(/REDSYS_FIRMA/)
    expect(() => configRedsys({ ...reales, REDSYS_AMBIENTE: 'produccion', REDSYS_CLAVE: 'corta' })).toThrow(/clave de firma/)
    expect(configRedsys({ REDSYS_AMBIENTE: 'pruebas' }).produccion).toBe(false)
  })

  it('HMAC_SHA512_V2: da exactamente la firma del ejemplo oficial de Redsys', () => {
    // pagosonline.redsys.es → Firmar una operación: pedido 1234567890 con la clave de pruebas
    const parametros = 'eyJEU19NRVJDSEFOVF9BTU9VTlQiOiI5OTkiLCJEU19NRVJDSEFOVF9PUkRFUiI6IjEyMzQ1Njc4OTAiLCJEU19NRVJDSEFOVF9NRVJDSEFOVENPREUiOiI5OTkwMDg4ODEiLCJEU19NRVJDSEFOVF9DVVJSRU5DWSI6Ijk3OCIsIkRTX01FUkNIQU5UX1RSQU5TQUNUSU9OVFlQRSI6IjAiLCJEU19NRVJDSEFOVF9URVJNSU5BTCI6IjEiLCJEU19NRVJDSEFOVF9NRVJDSEFOVFVSTCI6Imh0dHA6XC9cL3d3dy5wcnVlYmEuY29tXC91cmxOb3RpZmljYWNpb24ucGhwIiwiRFNfTUVSQ0hBTlRfVVJMT0siOiJodHRwOlwvXC93d3cucHJ1ZWJhLmNvbVwvdXJsT0sucGhwIiwiRFNfTUVSQ0hBTlRfVVJMS08iOiJodHRwOlwvXC93d3cucHJ1ZWJhLmNvbVwvdXJsS08ucGhwIn0'
    expect(firmar(parametros, '1234567890', CLAVE_PRUEBAS, 'HMAC_SHA512_V2')).toBe('Vjo02eSWq249IeZZp3R-ArFnGLhKY0OuzDDlx1BuVtZDC2yhczA7_11uZhsYzLZBCMFAz8u8uzGDX3AErHKmmw')
  })

  for (const version of ['HMAC_SHA256_V1', 'HMAC_SHA512_V2']) {
    it(`pago aprobado con ${version}: formulario firmado, Redsys lo acepta, notificación verificada una sola vez`, async () => {
      const env = { ...f.env, REDSYS_FIRMA: version }
      const pedido = version === 'HMAC_SHA256_V1' ? '2026A0000010' : '2026B0000010'
      const form = crearPago(pago(pedido, { descripcion: 'Camiseta', datos: 'carrito-7' }), env)
      expect(form).toMatchObject({ url: `${s.url}/sis/realizarPago`, pruebas: true, campos: { Ds_SignatureVersion: version } })
      const p = JSON.parse(Buffer.from(form.campos.Ds_MerchantParameters, version === 'HMAC_SHA256_V1' ? 'base64' : 'base64url').toString())
      expect(p).toMatchObject({ DS_MERCHANT_AMOUNT: '4345', DS_MERCHANT_ORDER: pedido, DS_MERCHANT_MERCHANTCODE: '999008881', DS_MERCHANT_CURRENCY: '978', DS_MERCHANT_TRANSACTIONTYPE: '0', DS_MERCHANT_TERMINAL: '001' })
      expect(form.html).toContain(`value="${form.campos.Ds_Signature}"`)
      expect(form.html).not.toContain(CLAVE_PRUEBAS)
      expect(await enviar(form)).toEqual({ ok: true, pagina: 'pago con tarjeta' })
      const n = verificarNotificacion(f.pagar(pedido, '0000'), { pedido, monto: 4345 }, env)
      expect(n).toMatchObject({ aprobado: true, codigo: '0000', pedido, monto: 4345, moneda: '978', autorizacion: '123456', datos: 'carrito-7', pruebas: true })
      expect(primeraVez(n.clave)).toBe(true)
      expect(primeraVez(n.clave)).toBe(false)
    })
  }

  it('seguridad: la vuelta con parámetros firmados y la notificación del mismo pago entregan una sola vez', async () => {
    const pedido = '2026A0000040'
    await enviar(crearPago(pago(pedido), f.env))
    const firmado = f.pagar(pedido, '0000')
    let entregas = 0
    // la vuelta a exitoA trae los mismos parámetros firmados (query) y la notificación llega por POST, a veces repetida
    for (const datos of [new URLSearchParams(firmado.toString()), firmado.toString(), Object.fromEntries(firmado)]) {
      const r = verificarNotificacion(datos, { pedido, monto: 4345 }, f.env)
      expect(r.clave).toBe(`redsys:${pedido}`)
      if (r.aprobado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('tarjeta denegada: la notificación es válida pero no queda aprobada', async () => {
    const form = crearPago(pago('2026A0000020'), f.env)
    await enviar(form)
    expect(verificarNotificacion(f.pagar('2026A0000020', '0190').toString(), {}, f.env)).toMatchObject({ aprobado: false, codigo: '0190' })
    const n = verificarNotificacion(Object.fromEntries(f.pagar('2026A0000020', '0101')), {}, f.env)
    expect(n.aprobado).toBe(false)
  })

  it('seguridad: firma mala, parámetros cambiados, otra clave, otro comercio u otro pedido/monto no se dan por pagados', async () => {
    const form = crearPago(pago('2026A0000030'), f.env)
    await enviar(form)
    const buena = f.pagar('2026A0000030')
    const o = f.operaciones.get('2026A0000030')!
    // cambiar el código a «aprobado» sin firmar de nuevo
    const cambiada = new URLSearchParams(buena)
    const p = JSON.parse(Buffer.from(cambiada.get('Ds_MerchantParameters')!, 'base64url').toString())
    cambiada.set('Ds_MerchantParameters', Buffer.from(JSON.stringify({ ...p, Ds_Amount: '1' })).toString('base64url'))
    expect(() => verificarNotificacion(cambiada, {}, f.env)).toThrow(/no calza/)
    const sinFirma = new URLSearchParams(buena)
    sinFirma.set('Ds_Signature', 'AAAA')
    expect(() => verificarNotificacion(sinFirma, {}, f.env)).toThrow(/no calza/)
    expect(() => verificarNotificacion(f.notificacion(o, '0000', {}, 'Mk9m98IfEblmPfrpsawt7BmxObt98Jev'), {}, f.env)).toThrow(/no calza/)
    expect(() => verificarNotificacion(f.notificacion(o, '0000', { Ds_MerchantCode: '111111111' }), {}, f.env)).toThrow(/otro comercio/)
    const versionRara = new URLSearchParams(buena)
    versionRara.set('Ds_SignatureVersion', 'HMAC_SHA1')
    expect(() => verificarNotificacion(versionRara, {}, f.env)).toThrow(/versión de firma/)
    expect(() => verificarNotificacion(buena, { pedido: '2026A0000099' }, f.env)).toThrow(/otro pedido/)
    expect(() => verificarNotificacion(buena, { monto: 9999 }, f.env)).toThrow(/monto pagado/)
    expect(() => verificarNotificacion(f.notificacion(o, '0000', { Ds_Currency: '840' }), { monto: 4345 }, f.env)).toThrow(/moneda/)
    expect(() => verificarNotificacion({}, {}, f.env)).toThrow(/versión de firma/)
  })

  it('valida antes de armar el formulario y escapa el HTML', () => {
    expect(() => crearPago(pago('12'), f.env)).toThrow(/4 a 12/)
    expect(() => crearPago(pago('ABCD12345678'), f.env)).toThrow(/4 primeros números/)
    expect(() => crearPago(pago('2026A0000040', { monto: 43.45 }), f.env)).toThrow(/entero/)
    expect(() => crearPago(pago('2026A0000040', { moneda: 'EUR' }), f.env)).toThrow(/978/)
    expect(() => crearPago(pago('2026A0000040', { exitoA: 'javascript:alert(1)' }), f.env)).toThrow(/http/)
    expect(() => crearPago(pago('2026A0000040', { avisarA: 'https://mi.app/"><script>' }), f.env)).toThrow(/http/)
    expect(() => crearPago(pago('2026A0000040', { descripcion: 'x'.repeat(126) }), f.env)).toThrow(/125/)
  })
})
