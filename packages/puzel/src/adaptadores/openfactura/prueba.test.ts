import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { configOpenFactura, emitirBoleta, emitirFactura, estadoDocumento, pdfDocumento, rutValido } from './modulo'

describe('adaptador OpenFactura', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const empresa = { rut: '76.430.498-5', razonSocial: 'HOSTY SPA', giro: 'SERVICIOS DE INFORMATICA', direccion: 'ARTURO PRAT 527', comuna: 'Curicó' }

  it('sin claves usa el ambiente de desarrollo con la clave pública; producción exige la propia y no acepta otra dirección', () => {
    expect(configOpenFactura({})).toMatchObject({ url: 'https://dev-api.haulmer.com', produccion: false, clave: '928e15a2d14d4a6292345f04960f4bd3' })
    expect(() => configOpenFactura({ OPENFACTURA_AMBIENTE: 'produccion' })).toThrow(/OPENFACTURA_API_KEY/)
    expect(configOpenFactura({ OPENFACTURA_AMBIENTE: 'produccion', OPENFACTURA_API_KEY: 'x', OPENFACTURA_URL: 'http://127.0.0.1:9' }).url).toBe('https://api.haulmer.com')
    expect(configOpenFactura({ OPENFACTURA_URL: 'https://otro.example' }).url).toBe('https://dev-api.haulmer.com')
  })
  it('un ambiente mal escrito no cae en silencio al de desarrollo (boletas que no valen ante el SII)', () => {
    for (const a of ['producción', 'prod', 'Produccion', 'production']) expect(() => configOpenFactura({ OPENFACTURA_AMBIENTE: a, OPENFACTURA_API_KEY: 'x' })).toThrow(/OPENFACTURA_AMBIENTE/)
    expect(configOpenFactura({ OPENFACTURA_AMBIENTE: 'desarrollo' })).toMatchObject({ produccion: false, url: 'https://dev-api.haulmer.com' })
  })
  it('boleta: precios con IVA, neto e IVA calculados como el SII, emisor sacado de la cuenta, clave en la cabecera apikey', async () => {
    const b = await emitirBoleta({ items: [{ nombre: 'Polera', cantidad: 1, precio: 14990 }], llave: 'pedido-12' }, f.env)
    expect(b).toMatchObject({ folio: 3130, repetido: false })
    const ll = s.llamadas.at(-1)!
    expect(ll.h.apikey).toBe(f.env.OPENFACTURA_API_KEY)
    expect(ll.h['idempotency-key']).toBe('pedido-12')
    const dte = (ll.cuerpo as { dte: { Encabezado: { IdDoc: { TipoDTE: number; FchEmis: string }; Emisor: { RUTEmisor: string }; Totales: unknown } } }).dte
    expect(dte.Encabezado.IdDoc.TipoDTE).toBe(39)
    expect(dte.Encabezado.IdDoc.FchEmis).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(dte.Encabezado.Emisor.RUTEmisor).toBe('76795561-8')
    // mismo cálculo que aceptó el ambiente de desarrollo real: 14.990 = 12.597 + 2.393
    expect(dte.Encabezado.Totales).toEqual({ MntNeto: 12597, IVA: 2393, MntTotal: 14990, TotalPeriodo: 14990, VlrPagar: 14990 })
    expect(await estadoDocumento(b.token, f.env)).toBe('Aceptado')
    expect(Buffer.from(await pdfDocumento(b.token, f.env), 'base64').toString()).toContain('%PDF')
  })
  it('la misma llave no emite dos veces: devuelve el token del documento ya emitido (OF-06)', async () => {
    const a = await emitirBoleta({ items: [{ nombre: 'Taza', cantidad: 2, precio: 5000 }], llave: 'pedido-13' }, f.env)
    const otra = await emitirBoleta({ items: [{ nombre: 'Taza', cantidad: 2, precio: 5000 }], llave: 'pedido-13' }, f.env)
    expect(otra).toEqual({ token: a.token, folio: 0, repetido: true })
  })
  it('boleta exenta (41) y factura (33) con precios netos + 19 %', async () => {
    await emitirBoleta({ items: [{ nombre: 'Clase', cantidad: 1, precio: 2000, exento: true }], llave: 'pedido-14' }, f.env)
    expect((s.llamadas.at(-1)!.cuerpo as { dte: { Encabezado: { IdDoc: { TipoDTE: number }; Totales: unknown } } }).dte.Encabezado).toMatchObject({ IdDoc: { TipoDTE: 41 }, Totales: { MntExe: 2000, MntTotal: 2000 } })
    const fa = await emitirFactura({ receptor: empresa, items: [{ nombre: 'Servicio', cantidad: 2, precio: 12500 }], llave: 'pedido-15', correo: 'compras@hosty.cl' }, f.env)
    expect(fa.repetido).toBe(false)
    const c = s.llamadas.at(-1)!.cuerpo as { sendEmail: unknown; dte: { Encabezado: { Receptor: { RUTRecep: string }; Emisor: { Acteco: number }; Totales: unknown } } }
    expect(c.dte.Encabezado.Totales).toEqual({ MntNeto: 25000, TasaIVA: 19, IVA: 4750, MntTotal: 29750 })
    expect(c.dte.Encabezado.Receptor.RUTRecep).toBe('76430498-5')
    expect(c.dte.Encabezado.Emisor.Acteco).toBe(479100)
    expect(c.sendEmail).toEqual({ to: 'compras@hosty.cl' })
  })
  it('revisa el RUT con su dígito verificador', () => {
    expect(rutValido('11.111.111-1')).toBe('11111111-1')
    expect(rutValido('76430498-5')).toBe('76430498-5')
    expect(rutValido('76430498-4')).toBeNull()
    expect(rutValido('12345678-k')).toBeNull()
    expect(rutValido('abc')).toBeNull()
  })
  it('valida antes de llamar', async () => {
    const antes = s.llamadas.length
    await expect(emitirBoleta({ items: [{ nombre: 'X', cantidad: 1, precio: 990.5 }], llave: 'p-1' }, f.env)).rejects.toThrow(/sin decimales/)
    await expect(emitirBoleta({ items: [{ nombre: 'X', cantidad: 1, precio: 990 }], llave: '' }, f.env)).rejects.toThrow(/llave/)
    await expect(emitirBoleta({ items: [], llave: 'p-1' }, f.env)).rejects.toThrow(/entre 1 y 60/)
    await expect(emitirFactura({ receptor: { ...empresa, rut: '76430498-4' }, items: [{ nombre: 'X', cantidad: 1, precio: 100 }], llave: 'p-2' }, f.env)).rejects.toThrow(/dígito/)
    await expect(emitirFactura({ receptor: { ...empresa, giro: '' }, items: [{ nombre: 'X', cantidad: 1, precio: 100 }], llave: 'p-2' }, f.env)).rejects.toThrow(/giro/)
    await expect(estadoDocumento('../../x', f.env)).rejects.toThrow(/token/)
    expect(s.llamadas.length).toBe(antes)
  })
  it('una clave ajena no pasa y si el servicio está caído lo dice', async () => {
    await expect(estadoDocumento('a'.repeat(64), { ...f.env, OPENFACTURA_API_KEY: 'otra' })).rejects.toThrow(/no reconoce la clave/)
    s.modo.v2 = 'falla'
    await expect(estadoDocumento('a'.repeat(64), f.env)).rejects.toThrow(/503/)
    s.modo.v2 = 'normal'
  })
})
