import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { borrarCobro, crearCobro, estadoCobro, leerAviso, primeraVez } from './modulo'

describe('adaptador Khipu', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const cobro = (orden = 'pedido-12') => ({ asunto: 'Pedido 12', monto: 15990, orden, volverA: 'https://mi.app/gracias', avisarA: 'https://mi.app/api/khipu/aviso' })

  it('cobro pagado: crear (clave en x-api-key), pagar en DemoBank, aviso firmado, estado', async () => {
    const c = await crearCobro(cobro(), f.env)
    expect(c.irA).toBe(`https://khipu.com/payment/info/${c.id}`)
    const ll = s.llamadas.at(-1)!
    expect(ll.h['x-api-key']).toBe(f.env.KHIPU_API_KEY)
    expect(ll.cuerpo).toEqual({ subject: 'Pedido 12', amount: 15990, currency: 'CLP', transaction_id: 'pedido-12', return_url: 'https://mi.app/gracias', notify_url: 'https://mi.app/api/khipu/aviso', notify_api_version: '3.0' })
    expect(await estadoCobro(c.id, f.env)).toMatchObject({ pagado: false, estado: 'pending' })
    const aviso = f.pagar(c.id)
    expect(leerAviso(aviso.cuerpo, aviso.cabecera, {}, f.env)).toMatchObject({ id: c.id, orden: 'pedido-12', monto: 15990, moneda: 'CLP', banco: 'DemoBank' })
    expect(await estadoCobro(c.id, f.env)).toMatchObject({ pagado: true, estado: 'done', detalle: 'normal', monto: 15990, orden: 'pedido-12' })
  })
  it('seguridad: la vuelta y el aviso del mismo cobro entregan una sola vez', async () => {
    const c = await crearCobro(cobro('pedido-40'), f.env)
    const aviso = f.pagar(c.id)
    let entregas = 0
    const r1 = await estadoCobro(c.id, f.env)
    expect(r1.clave).toBe(`khipu:${c.id}`)
    if (r1.pagado && r1.orden === 'pedido-40' && primeraVez(r1.clave)) entregas++
    for (let i = 0; i < 2; i++) {
      const a = leerAviso(aviso.cuerpo, aviso.cabecera, {}, f.env)
      expect(a.clave).toBe(r1.clave)
      const r = await estadoCobro(a.id, f.env)
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.pagado && r.orden === 'pedido-40' && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('revisa la firma con el ejemplo publicado por Khipu (mismo secreto, t y cuerpo de su documentación)', () => {
    // valores simulados de https://docs.khipu.com/en/payment-solutions/instant-payments/payment-webhook (no son claves reales)
    const cuerpo = String.raw`{"payment_id":"zfxnocsow6mz","receiver_id":990939,"subject":"TEST_COBRO","amount":"1000.0000","discount":"0.0000","currency":"CLP","receipt_url":"https:\/\/s3.amazonaws.com\/staging.notifications.khipu.com\/CPKH-1804240956-zfxnocsow6mz.pdf","bank":"DemoBank","bank_id":"Bawdf","payer_name":"Cobrador de desarrollo #990.939","payer_email":"test@khipu.com","personal_identifier":"44.444.444-4","bank_account_number":"000000000000444444444","out_of_date_conciliation":false,"transaction_id":"15f836bd-e8a7-4d12-b2f1-56403012b555","authorizer_operation_code":"AUT-20240418-0001","responsible_user_email":"test@khipu.com","payment_method":"simplified_transfer","conciliation_date":"2024-04-18T13:56:54.859Z"}`
    const env = { KHIPU_SECRETO: '1a4cbbbeb8bdb7e1d73572b9cc43ce4ce18f79d9' }
    const cabecera = 't=1711965600393,s=rq08YUGSaWa1D0RAwhMnJTRHMNmY4ToCn2Gd6G9LaDg='
    expect(leerAviso(cuerpo, cabecera, { ahora: 1711965600393 + 1000 }, env)).toMatchObject({ id: 'zfxnocsow6mz', monto: 1000, orden: '15f836bd-e8a7-4d12-b2f1-56403012b555' })
    // el mismo aviso una hora después ya no se acepta (repetición)
    expect(() => leerAviso(cuerpo, cabecera, { ahora: 1711965600393 + 3_600_000 }, env)).toThrow(/viejo/)
  })
  it('un aviso alterado, sin firma o con otro secreto no pasa', async () => {
    const c = await crearCobro(cobro('pedido-13'), f.env)
    const aviso = f.pagar(c.id)
    expect(() => leerAviso(aviso.cuerpo.replace('15990', '1'), aviso.cabecera, {}, f.env)).toThrow(/no calza/)
    expect(() => leerAviso(aviso.cuerpo, undefined, {}, f.env)).toThrow(/x-khipu-signature/)
    expect(() => leerAviso(aviso.cuerpo, aviso.cabecera, {}, { ...f.env, KHIPU_SECRETO: 'otro' })).toThrow(/no calza/)
    expect(() => leerAviso(aviso.cuerpo, aviso.cabecera, {}, { KHIPU_API_KEY: 'x' })).toThrow(/KHIPU_SECRETO/)
  })
  it('valida antes de llamar, y una clave ajena no pasa', async () => {
    const antes = s.llamadas.length
    await expect(crearCobro({ ...cobro(), monto: 990.5 }, f.env)).rejects.toThrow(/entero/)
    await expect(crearCobro({ ...cobro(), avisarA: 'http://mi.app/aviso' }, f.env)).rejects.toThrow(/https/)
    await expect(crearCobro({ ...cobro(), orden: 'con espacio' }, f.env)).rejects.toThrow(/orden/)
    await expect(estadoCobro('../../otra', f.env)).rejects.toThrow(/12 letras/)
    await expect(crearCobro(cobro(), {})).rejects.toThrow(/KHIPU_API_KEY/)
    expect(s.llamadas.length).toBe(antes)
    await expect(crearCobro(cobro(), { ...f.env, KHIPU_API_KEY: 'otra' })).rejects.toThrow(/Invalid API key/)
  })
  it('borra un cobro sin pagar', async () => {
    const c = await crearCobro(cobro('pedido-14'), f.env)
    await borrarCobro(c.id, f.env)
    expect(f.pagos.has(c.id)).toBe(false)
  })
  it('si Khipu está caído lo dice', async () => {
    s.modo.v3 = 'falla'
    await expect(crearCobro(cobro('pedido-15'), f.env)).rejects.toThrow(/503/)
    s.modo.v3 = 'normal'
  })
})
