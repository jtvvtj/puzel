import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { CLAVE_FALSA, LLAVE_FALSA, USUARIO_FALSO, montarFalso } from './falso'
import { configTilopay, consultarPago, crearPago, leerAviso, primeraVez } from './modulo'

describe('adaptador Tilopay', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const cliente = { nombre: 'Ana', apellido: 'Mora', correo: 'ana@correo.cr', telefono: '88888888', direccion: 'Catedral', ciudad: 'San José', provincia: 'SJ', cp: '10101', pais: 'CR' }
  const pago = (extra: Partial<Parameters<typeof crearPago>[0]> = {}): Parameters<typeof crearPago>[0] => ({ monto: 1250000, moneda: 'CRC', referencia: 'pedido-12', volverA: 'https://mi.app/tilopay/vuelta', cliente, ...extra })

  it('seguridad: el ambiente es obligatorio y explícito; la dirección local nunca en producción', () => {
    const base = { TILOPAY_USUARIO_API: USUARIO_FALSO, TILOPAY_CLAVE_API: CLAVE_FALSA, TILOPAY_LLAVE: LLAVE_FALSA }
    expect(() => configTilopay(base)).toThrow(/TILOPAY_AMBIENTE/)
    expect(() => configTilopay({ ...base, TILOPAY_AMBIENTE: 'TEST' })).toThrow(/sin tildes/)
    expect(() => configTilopay({ ...base, TILOPAY_AMBIENTE: 'pruebas', TILOPAY_LLAVE: '' })).toThrow(/TILOPAY_LLAVE/)
    expect(() => configTilopay({ ...base, TILOPAY_AMBIENTE: 'pruebas', TILOPAY_CLAVE_API: '' })).toThrow(/TILOPAY_CLAVE_API/)
    expect(configTilopay({ ...base, TILOPAY_AMBIENTE: 'produccion', TILOPAY_URL: 'http://127.0.0.1:9' }).url).toBe('https://app.tilopay.com')
    expect(configTilopay({ ...base, TILOPAY_AMBIENTE: 'pruebas', TILOPAY_URL: 'https://otro.example' }).url).toBe('https://app.tilopay.com')
  })

  it('página de pago, vuelta y consulta con lo esperado; el token se reusa', async () => {
    const p = await crearPago(pago(), f.env)
    expect(p).toMatchObject({ referencia: 'pedido-12', pruebas: true })
    expect(p.irA).toMatch(/^https:\/\/secure\.tilopay\.com\/htmls\/pedido-12_/)
    const [login, cobro] = s.llamadas.slice(-2)
    expect(login!.ruta).toBe('/api/v1/login')
    expect(cobro!.h.authorization).toMatch(/^bearer .{20,}/)
    expect(cobro!.cuerpo).toMatchObject({ key: LLAVE_FALSA, amount: '12500.00', currency: 'CRC', orderNumber: 'pedido-12', capture: '1', subscription: '0', platform: 'api', billToCountry: 'CR', billToState: 'SJ', redirect: 'https://mi.app/tilopay/vuelta' })

    const vuelta = f.pagar('pedido-12')
    const { referencia } = leerAviso(vuelta)
    const r = await consultarPago(referencia, { monto: 1250000, moneda: 'CRC' }, f.env)
    expect(r).toMatchObject({ aprobado: true, referencia: 'pedido-12', monto: 1250000, moneda: 'CRC', tarjeta: '0089', respuesta: 'Transacción aprobada', pruebas: true })
    expect(primeraVez(r.clave)).toBe(true)
    expect(primeraVez(r.clave)).toBe(false)
    expect(s.llamadas.filter((x) => x.ruta === '/api/v1/login')).toHaveLength(1)
  })

  it('seguridad: la vuelta y el aviso del mismo pago entregan una sola vez', async () => {
    await crearPago(pago({ referencia: 'pedido-40' }), f.env)
    const vuelta = f.pagar('pedido-40')
    let entregas = 0
    const r1 = await consultarPago(leerAviso(vuelta).referencia, { monto: 1250000, moneda: 'CRC' }, f.env)
    expect(r1.clave).toBe('tilopay:pedido-40')
    if (r1.aprobado && primeraVez(r1.clave)) entregas++
    // el aviso por POST (JSON, sin firma revisable): solo dice qué pedido consultar
    const r2 = await consultarPago(leerAviso(JSON.stringify({ orderNumber: 'pedido-40' })).referencia, { monto: 1250000, moneda: 'CRC' }, f.env)
    expect(r2.clave).toBe(r1.clave)
    expect(primeraVez(r2.clave)).toBe(false)
    if (r2.aprobado && primeraVez(r2.clave)) entregas++
    expect(entregas).toBe(1)
  })

  it('rechazos, referencia repetida y pedido sin pagar', async () => {
    await crearPago(pago({ referencia: 'pedido-13', moneda: 'USD', monto: 500 }), f.env)
    expect(s.llamadas.at(-1)!.cuerpo).toMatchObject({ amount: '5.00', currency: 'USD' })
    f.pagar('pedido-13', '4012000000020121')
    expect((await consultarPago('pedido-13', {}, f.env)).aprobado).toBe(false)
    await expect(crearPago(pago({ referencia: 'pedido-13' }), f.env)).rejects.toThrow(/duplicada/)
    await crearPago(pago({ referencia: 'pedido-14' }), f.env)
    await expect(consultarPago('pedido-14', {}, f.env)).rejects.toThrow(/no tiene un pago/)
  })

  it('seguridad: la vuelta no sirve para dar por pagado; monto o moneda distintos se rechazan', async () => {
    await crearPago(pago({ referencia: 'pedido-15' }), f.env)
    // alguien paga menos (o la vuelta viene inventada con code=1)
    f.pagar('pedido-15', '4012000000020089', '1.00')
    await expect(consultarPago('pedido-15', { monto: 1250000 }, f.env)).rejects.toThrow(/monto pagado/)
    await expect(consultarPago('pedido-15', { moneda: 'USD' }, f.env)).rejects.toThrow(/no en USD/)
    expect(leerAviso('{"order":"pedido-15","code":"1"}')).toEqual({ referencia: 'pedido-15' })
    expect(leerAviso('order=pedido-15&code=1')).toEqual({ referencia: 'pedido-15' })
    expect(() => leerAviso({ order: '../x' })).toThrow(/referencia/)
  })

  it('seguridad: si el modo de la cuenta no calza con TILOPAY_AMBIENTE, se detiene', async () => {
    const s2 = await new Servicios().abrir()
    try {
      const prod = montarFalso(s2, { entorno: 'Production' })
      const env = { ...prod.env, TILOPAY_AMBIENTE: 'pruebas' }
      await crearPago(pago({ referencia: 'pedido-16' }), env)
      prod.pagar('pedido-16')
      await expect(consultarPago('pedido-16', {}, env)).rejects.toThrow(/modo de producción/)
    } finally {
      s2.cerrar()
    }
  })

  it('valida antes de llamar y reconoce los errores de Tilopay sin mostrar las claves', async () => {
    const antes = s.llamadas.length
    await expect(crearPago(pago({ monto: 12500.5 }), f.env)).rejects.toThrow(/entero/)
    await expect(crearPago(pago({ moneda: 'EUR' as 'CRC' }), f.env)).rejects.toThrow(/CRC o USD/)
    await expect(crearPago(pago({ volverA: 'http://mi.app/x' }), f.env)).rejects.toThrow(/https/)
    await expect(crearPago(pago({ referencia: 'pedido 12' }), f.env)).rejects.toThrow(/referencia/)
    await expect(crearPago(pago({ cliente: { ...cliente, pais: 'Costa Rica' } }), f.env)).rejects.toThrow(/2 letras/)
    await expect(consultarPago('../login', {}, f.env)).rejects.toThrow(/referencia/)
    expect(s.llamadas.length).toBe(antes)
    const e = await crearPago(pago({ referencia: 'pedido-30' }), { ...f.env, TILOPAY_CLAVE_API: 'claveQueNoEs999' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó TILOPAY_USUARIO_API/)
    expect(String(e)).not.toContain('claveQueNoEs999')
    await expect(crearPago(pago({ referencia: 'pedido-31' }), { ...f.env, TILOPAY_LLAVE: 'OTRA-LLAVE-9999' })).rejects.toThrow(/403.*Invalid key/)
    s.modo.api = 'falla'
    await expect(consultarPago('pedido-12', {}, f.env)).rejects.toThrow(/503/)
    s.modo.api = 'normal'
  })
})
