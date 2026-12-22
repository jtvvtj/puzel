import { createHmac } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { firmarAviso, LLAVES_FALSAS, montarFalso } from './falso'
import { configFintoc, consultarPago, crearPago, primeraVez, verificarAviso } from './modulo'

describe('adaptador Fintoc', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const pago = { orden: 'pedido-12', monto: 15990, volverA: 'https://mi.app/gracias', cancelarA: 'https://mi.app/carrito' }

  it('seguridad: el ambiente es obligatorio y tiene que calzar con la llave; la dirección de prueba solo local', () => {
    expect(() => configFintoc({ FINTOC_SECRET_KEY: 'sk_test_x' })).toThrow(/falta FINTOC_AMBIENTE/)
    expect(() => configFintoc({ FINTOC_AMBIENTE: 'producción', FINTOC_SECRET_KEY: 'sk_x' })).toThrow(/sin tildes/)
    expect(() => configFintoc({ FINTOC_AMBIENTE: 'produccion', FINTOC_SECRET_KEY: 'sk_test_x' })).toThrow(/es de prueba/)
    expect(() => configFintoc({ FINTOC_AMBIENTE: 'sandbox', FINTOC_SECRET_KEY: 'sk_otra' })).toThrow(/no es de prueba/)
    expect(() => configFintoc({ FINTOC_AMBIENTE: 'sandbox' })).toThrow(/falta FINTOC_SECRET_KEY/)
    expect(configFintoc({ FINTOC_AMBIENTE: 'sandbox', FINTOC_SECRET_KEY: 'sk_test_x', FINTOC_URL: 'https://otro.example' }).url).toBe('https://api.fintoc.com')
    expect(configFintoc({ FINTOC_AMBIENTE: 'produccion', FINTOC_SECRET_KEY: 'sk_x', FINTOC_URL: 'http://127.0.0.1:9' })).toMatchObject({ url: 'https://api.fintoc.com', produccion: true })
  })

  it('pago completo: sesión creada con la llave, aviso firmado verificado una vez y pago confirmado con lo esperado', async () => {
    const p = await crearPago({ ...pago, correo: 'cliente@correo.cl' }, f.env)
    expect(p.irA).toBe(`https://pay.fintoc.com/checkout/${p.id}`)
    expect(p.pruebas).toBe(true)
    const ll = s.llamadas.at(-1)!
    expect(ll.h.authorization).toBe(LLAVES_FALSAS.FINTOC_SECRET_KEY)
    expect(ll.h['idempotency-key']).toBe('puzel-pedido-12-15990CLP')
    expect(ll.cuerpo).toMatchObject({ amount: 15990, currency: 'CLP', success_url: pago.volverA, cancel_url: pago.cancelarA, metadata: { orden: 'pedido-12' }, customer_email: 'cliente@correo.cl' })
    // reintentar no crea otra sesión
    expect((await crearPago({ ...pago, correo: 'cliente@correo.cl' }, f.env)).id).toBe(p.id)
    expect((await consultarPago(p.id, {}, f.env)).pagado).toBe(false)
    const av = f.pagar(p.id)
    const a = verificarAviso(av.crudo, av.firma, f.env)
    expect(a).toMatchObject({ tipo: 'checkout_session.finished', idSesion: p.id, modo: 'test', pruebas: true })
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    const r = await consultarPago(a.idSesion!, { orden: 'pedido-12', monto: 15990 }, f.env)
    expect(r).toMatchObject({ pagado: true, estado: 'succeeded', sesion: 'finished', orden: 'pedido-12', monto: 15990, moneda: 'CLP', medio: 'bank_transfer', pruebas: true })
  })

  it('seguridad: la vuelta y el aviso del mismo pago entregan una sola vez (aunque Fintoc mande dos eventos)', async () => {
    const p = await crearPago({ ...pago, orden: 'pedido-40' }, f.env)
    const av = f.pagar(p.id)
    const esperado = { orden: 'pedido-40', monto: 15990 }
    let entregas = 0
    const r1 = await consultarPago(p.id, esperado, f.env)
    expect(r1.clave).toBe(`fintoc:${p.id}`)
    if (r1.pagado && primeraVez(r1.clave)) entregas++
    for (let i = 0; i < 2; i++) {
      const a = verificarAviso(av.crudo, av.firma, f.env)
      const r = await consultarPago(a.idSesion!, esperado, f.env)
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.pagado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })

  it('firma del aviso con la receta de la documentación (HMAC-SHA256 de «t.cuerpo»)', () => {
    const crudo = '{"id":"evt_DyzYBwdC07ao5MqG","type":"link.credentials_changed","mode":"test","created_at":"2021-07-12T15:11:09.875Z","data":{"id":"link_00000000","mode":"test","object":"link"},"object":"event"}'
    const t = 1626102791
    const v1 = createHmac('sha256', LLAVES_FALSAS.FINTOC_WEBHOOK_SECRET).update(`${t}.${crudo}`).digest('hex')
    const a = verificarAviso(crudo, `t=${t},v1=${v1}`, f.env, t * 1000 + 60_000)
    expect(a).toMatchObject({ tipo: 'link.credentials_changed', clave: 'evt_DyzYBwdC07ao5MqG', idSesion: undefined })
  })

  it('seguridad: aviso cambiado, viejo, de otro modo, sin firma o con otro secreto se rechaza', async () => {
    const p = await crearPago({ ...pago, orden: 'pedido-13' }, f.env)
    const av = f.pagar(p.id, 'failed')
    expect((await consultarPago(p.id, {}, f.env)).pagado).toBe(false)
    expect(() => verificarAviso(av.crudo.replace('"failed"', '"succeeded"'), av.firma, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(av.crudo, av.firma, { ...f.env, FINTOC_WEBHOOK_SECRET: 'otro' })).toThrow(/no calza/)
    expect(() => verificarAviso(av.crudo, `t=${Math.floor(Date.now() / 1000)},v1=${'a'.repeat(64)}`, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(av.crudo, undefined, f.env)).toThrow(/Fintoc-Signature/)
    expect(() => verificarAviso(av.crudo, av.firma, { ...f.env, FINTOC_WEBHOOK_SECRET: '' })).toThrow(/falta FINTOC_WEBHOOK_SECRET/)
    const viejo = f.pagar(p.id, 'succeeded', { t: Math.floor(Date.now() / 1000) - 600 })
    expect(() => verificarAviso(viejo.crudo, viejo.firma, f.env)).toThrow(/antiguo/)
    const live = f.pagar(p.id, 'succeeded', { modo: 'live' })
    expect(() => verificarAviso(live.crudo, live.firma, f.env)).toThrow(/modo/)
    // también con la firma correcta pero de otro cuerpo
    expect(() => verificarAviso('{"id":"evt_xxxx"}', firmarAviso(av.crudo, Math.floor(Date.now() / 1000)), f.env)).toThrow(/no calza/)
  })

  it('seguridad: con lo esperado, un pago de otra orden, monto o moneda no se da por pagado', async () => {
    const p = await crearPago({ ...pago, orden: 'pedido-14', monto: 5000 }, f.env)
    f.pagar(p.id)
    await expect(consultarPago(p.id, { orden: 'pedido-99' }, f.env)).rejects.toThrow(/otra orden/)
    await expect(consultarPago(p.id, { monto: 9999 }, f.env)).rejects.toThrow(/monto/)
    await expect(consultarPago(p.id, { monto: 5000, moneda: 'MXN' }, f.env)).rejects.toThrow(/monto/)
    // el pago dentro de la sesión por otro monto tampoco
    const q = await crearPago({ ...pago, orden: 'pedido-15', monto: 5000 }, f.env)
    f.pagar(q.id, 'succeeded', { monto: 1 })
    await expect(consultarPago(q.id, {}, f.env)).rejects.toThrow(/no calza con la sesión/)
    // una sesión de modo live no vale con FINTOC_AMBIENTE=sandbox
    f.sesiones.get(q.id)!.mode = 'live'
    await expect(consultarPago(q.id, {}, f.env)).rejects.toThrow(/modo/)
  })

  it('validaciones, idempotencia con otros datos y errores sin mostrar la llave', async () => {
    await expect(crearPago({ ...pago, orden: 'con espacio' }, f.env)).rejects.toThrow(/sin espacios/)
    await expect(crearPago({ ...pago, monto: 99.5 }, f.env)).rejects.toThrow(/entero/)
    await expect(crearPago({ ...pago, moneda: 'USD' as 'CLP' }, f.env)).rejects.toThrow(/CLP/)
    await expect(crearPago({ ...pago, volverA: 'javascript:alert(1)' }, f.env)).rejects.toThrow(/http/)
    await expect(crearPago({ ...pago, venceEn: new Date(Date.now() + 60_000) }, f.env)).rejects.toThrow(/10 minutos/)
    const antes = s.llamadas.length
    await expect(consultarPago('../../v2/otra', {}, f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(antes)
    await expect(crearPago({ ...pago, orden: 'pedido-16' }, f.env)).resolves.toBeTruthy()
    await expect(crearPago({ ...pago, orden: 'pedido-16', volverA: 'https://mi.app/otra' }, f.env)).rejects.toThrow(/otros datos/)
    const e = await crearPago({ ...pago, orden: 'pedido-17' }, { ...f.env, FINTOC_SECRET_KEY: 'sk_test_otra-llave-mala' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó FINTOC_SECRET_KEY/)
    expect(String(e)).not.toContain('sk_test_otra-llave-mala')
    await expect(consultarPago('cs_noExisteNada', {}, f.env)).rejects.toThrow(/404/)
    s.modo.v2 = 'falla'
    await expect(consultarPago('cs_noExisteNada', {}, f.env)).rejects.toThrow(/503/)
    s.modo.v2 = 'normal'
  })
})
