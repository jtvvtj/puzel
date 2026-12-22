import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { COMERCIO_FALSO, LLAVE_FALSA, montarFalso } from './falso'
import { configOpenpay, consultarPago, crearPago, primeraVez, verificarAviso } from './modulo'

describe('adaptador Openpay', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const cliente = { nombre: 'Ana', apellido: 'Pérez', correo: 'ana@correo.mx', telefono: '5555555555' }
  const pago = (extra: Partial<Parameters<typeof crearPago>[0]> = {}): Parameters<typeof crearPago>[0] => ({ metodo: 'tienda', monto: 25050, descripcion: 'Polera', referencia: 'pedido-12', cliente, ipCliente: '129.18.168.184', ...extra })

  it('seguridad: el ambiente es obligatorio y explícito; la dirección local nunca en producción', () => {
    const base = { OPENPAY_ID_COMERCIO: COMERCIO_FALSO, OPENPAY_LLAVE_PRIVADA: LLAVE_FALSA }
    expect(() => configOpenpay(base)).toThrow(/OPENPAY_AMBIENTE/)
    expect(() => configOpenpay({ ...base, OPENPAY_AMBIENTE: 'sandbox' })).toThrow(/sin tildes/)
    expect(() => configOpenpay({ ...base, OPENPAY_AMBIENTE: 'producción' })).toThrow(/sin tildes/)
    expect(() => configOpenpay({ ...base, OPENPAY_AMBIENTE: 'pruebas', OPENPAY_LLAVE_PRIVADA: 'pk_publica0000000' })).toThrow(/sk_/)
    expect(() => configOpenpay({ OPENPAY_AMBIENTE: 'pruebas', OPENPAY_LLAVE_PRIVADA: LLAVE_FALSA })).toThrow(/OPENPAY_ID_COMERCIO/)
    expect(() => configOpenpay({ ...base, OPENPAY_AMBIENTE: 'pruebas', OPENPAY_ID_COMERCIO: '../otro' })).toThrow(/no parece/)
    expect(configOpenpay({ ...base, OPENPAY_AMBIENTE: 'produccion', OPENPAY_URL: 'http://127.0.0.1:9' }).url).toBe('https://api.openpay.mx')
    expect(configOpenpay({ ...base, OPENPAY_AMBIENTE: 'pruebas' }).url).toBe('https://sandbox-api.openpay.mx')
    expect(configOpenpay({ ...base, OPENPAY_AMBIENTE: 'pruebas', OPENPAY_URL: 'https://otro.example' }).url).toBe('https://sandbox-api.openpay.mx')
  })

  it('pago en tienda: crear, pagar, aviso autenticado, consultar con lo esperado', async () => {
    const vence = new Date(Date.now() + 86_400_000)
    const p = await crearPago(pago({ venceEn: vence }), f.env)
    expect(p).toMatchObject({ estado: 'in_progress', monto: 25050, pruebas: true })
    expect(p.tienda?.referencia).toMatch(/^000020/)
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe(`/v1/${COMERCIO_FALSO}/charges`)
    expect(ll.h.authorization).toBe(`Basic ${Buffer.from(`${LLAVE_FALSA}:`).toString('base64')}`)
    expect(ll.h['x-forwarded-for']).toBe('129.18.168.184')
    expect(ll.cuerpo).toMatchObject({ method: 'store', amount: 250.5, currency: 'MXN', order_id: 'pedido-12', customer: { name: 'Ana', last_name: 'Pérez', email: 'ana@correo.mx', phone_number: '5555555555' } })
    expect((ll.cuerpo as { due_date: string }).due_date).toBe(vence.toISOString().replace(/\.\d{3}Z$/, 'Z'))

    const aviso = f.pagar(p.id)
    const a = verificarAviso(aviso.crudo, aviso.autorizacion, f.env)
    expect(a).toMatchObject({ tipo: 'charge.succeeded', cargoId: p.id, clave: `charge.succeeded:${p.id}` })
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    expect(await consultarPago(a.cargoId!, { referencia: 'pedido-12', monto: 25050 }, f.env)).toMatchObject({ aprobado: true, estado: 'completed', monto: 25050, moneda: 'MXN', referencia: 'pedido-12', metodo: 'store', pruebas: true })
  })

  it('seguridad: la vuelta y el aviso del mismo cargo entregan una sola vez', async () => {
    const p = await crearPago(pago({ referencia: 'pedido-40' }), f.env)
    const aviso = f.pagar(p.id)
    const esperado = { referencia: 'pedido-40', monto: 25050 }
    let entregas = 0
    const r1 = await consultarPago(p.id, esperado, f.env)
    expect(r1.clave).toBe(`openpay:${p.id}`)
    if (r1.aprobado && primeraVez(r1.clave)) entregas++
    for (let i = 0; i < 2; i++) {
      const a = verificarAviso(aviso.crudo, aviso.autorizacion, f.env)
      const r = await consultarPago(a.cargoId!, esperado, f.env)
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.aprobado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('SPEI y tarjeta; la referencia repetida se avisa', async () => {
    const sp = await crearPago(pago({ metodo: 'spei', referencia: 'pedido-13' }), f.env)
    expect(sp.spei).toMatchObject({ clabe: '012914002014112176', banco: 'BBVA Bancomer', referencia: '11030021342311520255' })
    expect((await consultarPago(sp.id, {}, f.env)).aprobado).toBe(false)
    const t = await crearPago(pago({ metodo: 'tarjeta', referencia: 'pedido-14', tokenTarjeta: 'kqgykn96i7bcs1wwhvgw', sesionDispositivo: 'kR1MiQhz2otdIuUlQkbEyitIqVMiI16f' }), f.env)
    expect(t.estado).toBe('completed')
    expect(s.llamadas.at(-1)!.cuerpo).toMatchObject({ method: 'card', source_id: 'kqgykn96i7bcs1wwhvgw', device_session_id: 'kR1MiQhz2otdIuUlQkbEyitIqVMiI16f' })
    await expect(crearPago(pago({ metodo: 'tarjeta', referencia: 'pedido-15', tokenTarjeta: 'tokrechazadafalsa0001', sesionDispositivo: 'kR1MiQhz2otdIuUlQkbEyitIqVMiI16f' }), f.env)).rejects.toThrow(/declined.*3001/)
    await expect(crearPago(pago({ metodo: 'spei', referencia: 'pedido-13' }), f.env)).rejects.toThrow(/ya hay un cargo/)
  })

  it('seguridad: aviso sin autenticación, con otra contraseña o sin transacción se rechaza; el de verificación da el código', () => {
    const cuerpo = { type: 'charge.succeeded', transaction: { id: 'trabcdefghijk12345' } }
    const bueno = f.aviso(cuerpo)
    expect(() => verificarAviso(bueno.crudo, undefined, f.env)).toThrow(/Authorization/)
    expect(() => verificarAviso(bueno.crudo, f.aviso(cuerpo, { usuario: 'avisos', clave: 'otraClaveQueNoEs' }).autorizacion, f.env)).toThrow(/no calzan/)
    expect(() => verificarAviso(bueno.crudo, 'Bearer x', f.env)).toThrow(/Authorization/)
    expect(() => verificarAviso(bueno.crudo, bueno.autorizacion, { ...f.env, OPENPAY_WEBHOOK_CLAVE: '' })).toThrow(/OPENPAY_WEBHOOK_CLAVE/)
    expect(() => verificarAviso(bueno.crudo, bueno.autorizacion, { ...f.env, OPENPAY_WEBHOOK_CLAVE: 'corta' })).toThrow(/muy corta/)
    const sinTx = f.aviso({ type: 'charge.succeeded' })
    expect(() => verificarAviso(sinTx.crudo, sinTx.autorizacion, f.env)).toThrow(/transacción/)
    const v = f.aviso({ type: 'verification', event_date: '2026-12-21T10:00:00-06:00', verification_code: 'kN1mQx9a' })
    expect(verificarAviso(Buffer.from(v.crudo), [v.autorizacion], f.env)).toMatchObject({ tipo: 'verification', codigoVerificacion: 'kN1mQx9a', cargoId: null })
  })

  it('seguridad: con lo esperado, otra referencia u otro monto no se dan por pagados', async () => {
    const p = await crearPago(pago({ referencia: 'pedido-21' }), f.env)
    f.pagar(p.id)
    await expect(consultarPago(p.id, { referencia: 'pedido-99' }, f.env)).rejects.toThrow(/otra referencia/)
    await expect(consultarPago(p.id, { monto: 1 }, f.env)).rejects.toThrow(/monto pagado/)
  })

  it('valida antes de llamar y reconoce los errores de Openpay sin mostrar la llave', async () => {
    const antes = s.llamadas.length
    await expect(crearPago(pago({ monto: 250.5 }), f.env)).rejects.toThrow(/entero/)
    await expect(crearPago(pago({ ipCliente: 'no-es-ip' }), f.env)).rejects.toThrow(/IP/)
    await expect(crearPago(pago({ metodo: 'tarjeta', tokenTarjeta: '4111 1111 1111 1111', sesionDispositivo: 'kR1MiQhz2otdIuUlQkbEyitIqVMiI16f' }), f.env)).rejects.toThrow(/token/)
    await expect(crearPago(pago({ metodo: 'tarjeta', tokenTarjeta: 'kqgykn96i7bcs1wwhvgw' }), f.env)).rejects.toThrow(/sesionDispositivo/)
    await expect(crearPago(pago({ cliente: { ...cliente, correo: 'x' } }), f.env)).rejects.toThrow(/correo/)
    await expect(crearPago(pago({ referencia: 'con espacio' }), f.env)).rejects.toThrow(/referencia/)
    await expect(consultarPago('../../webhooks', {}, f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(antes)
    const e = await crearPago(pago({ referencia: 'pedido-30' }), { ...f.env, OPENPAY_LLAVE_PRIVADA: 'sk_otraLlaveQueNoEs99' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó/)
    expect(String(e)).not.toContain('sk_otraLlaveQueNoEs99')
    await expect(consultarPago('trnoexiste000000001', {}, f.env)).rejects.toThrow(/1005/)
    s.modo.v1 = 'falla'
    await expect(crearPago(pago({ referencia: 'pedido-31' }), f.env)).rejects.toThrow(/503/)
    s.modo.v1 = 'normal'
  })
})
