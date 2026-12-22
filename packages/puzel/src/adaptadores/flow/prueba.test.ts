import { createHmac } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { configFlow, confirmarPago, crearPago, estadoPorOrden, firmarFlow, leerToken, primeraVez } from './modulo'

describe('adaptador Flow', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const pedido = (orden = 'pedido-12') => ({ orden, asunto: 'Pedido 12', monto: 15990, correo: 'cliente@correo.cl', confirmarEn: 'https://mi.app/api/flow/aviso', volverA: 'https://mi.app/gracias' })

  it('la firma es la de la documentación: ordenados por nombre, nombre+valor, HMAC-SHA256 en hex', () => {
    // ejemplo de la documentación: el texto a firmar queda «amount5000apiKeyXXXX-XXXX-XXXXcurrencyCLP»
    const esperado = createHmac('sha256', 'llave').update('amount5000apiKeyXXXX-XXXX-XXXXcurrencyCLP').digest('hex')
    expect(firmarFlow({ currency: 'CLP', apiKey: 'XXXX-XXXX-XXXX', amount: 5000, s: 'se-ignora' }, 'llave')).toBe(esperado)
  })
  it('sin claves no parte; por defecto es sandbox; producción solo si se pide y sin dirección local', () => {
    expect(() => configFlow({})).toThrow(/FLOW_API_KEY.*sandbox\.flow\.cl/)
    expect(() => configFlow({ FLOW_API_KEY: 'a' })).toThrow(/FLOW_SECRET_KEY/)
    expect(configFlow({ FLOW_API_KEY: 'a', FLOW_SECRET_KEY: 'b' })).toMatchObject({ url: 'https://sandbox.flow.cl/api', produccion: false })
    expect(configFlow({ FLOW_API_KEY: 'a', FLOW_SECRET_KEY: 'b', FLOW_AMBIENTE: 'produccion', FLOW_URL: 'http://127.0.0.1:9' }).url).toBe('https://www.flow.cl/api')
    expect(configFlow({ FLOW_API_KEY: 'a', FLOW_SECRET_KEY: 'b', FLOW_URL: 'https://otro.example' }).url).toBe('https://sandbox.flow.cl/api')
    expect(() => configFlow({ FLOW_API_KEY: 'a', FLOW_SECRET_KEY: 'b', FLOW_AMBIENTE: 'real' })).toThrow(/FLOW_AMBIENTE/)
  })
  it('pago aprobado: crear (firmado), pagar, aviso con token, confirmar', async () => {
    const p = await crearPago(pedido(), f.env)
    expect(p.irA).toBe(`${p.url}?token=${p.token}`)
    const ll = s.llamadas.at(-1)!
    expect(ll.h['content-type']).toBe('application/x-www-form-urlencoded')
    const enviado = new URLSearchParams(String(ll.cuerpo))
    expect(Object.fromEntries(enviado)).toMatchObject({ commerceOrder: 'pedido-12', currency: 'CLP', amount: '15990', apiKey: f.env.FLOW_API_KEY })
    expect(enviado.get('s')).toMatch(/^[a-f0-9]{64}$/)
    // la llave secreta nunca viaja
    expect(String(ll.cuerpo)).not.toContain(f.env.FLOW_SECRET_KEY)
    f.pagar(p.token, 2)
    const token = leerToken(`token=${p.token}`)
    const r = await confirmarPago(token, { orden: 'pedido-12', monto: 15990 }, f.env)
    expect(r).toMatchObject({ pagado: true, estado: 'pagado', orden: 'pedido-12', monto: 15990, medio: 'webpay' })
    expect((await estadoPorOrden('pedido-12', f.env)).pagado).toBe(true)
  })
  it('seguridad: la vuelta y el aviso del mismo pago entregan una sola vez', async () => {
    const p = await crearPago(pedido('pedido-40'), f.env)
    f.pagar(p.token, 2)
    const esperado = { orden: 'pedido-40', monto: 15990 }
    let entregas = 0
    // la persona vuelve a volverA con el token
    const r1 = await confirmarPago(leerToken(new URLSearchParams(`token=${p.token}`)), esperado, f.env)
    expect(r1.clave).toBe(`flow:${p.ordenFlow}`)
    if (r1.pagado && primeraVez(r1.clave)) entregas++
    // Flow avisa (y repite el aviso); también se puede consultar por la orden: siempre la misma clave
    for (const r of [await confirmarPago(leerToken(`token=${p.token}`), esperado, f.env), await confirmarPago(p.token, esperado, f.env), await estadoPorOrden('pedido-40', f.env)]) {
      expect(r.clave).toBe(r1.clave)
      expect(primeraVez(r.clave)).toBe(false)
      if (r.pagado && primeraVez(r.clave)) entregas++
    }
    expect(entregas).toBe(1)
  })
  it('rechazado no queda pagado; y si el aviso es de otro pedido o monto, no se acepta', async () => {
    const p = await crearPago(pedido('pedido-13'), f.env)
    f.pagar(p.token, 3)
    expect(await confirmarPago(p.token, {}, f.env)).toMatchObject({ pagado: false, estado: 'rechazado' })
    await expect(confirmarPago(p.token, { orden: 'pedido-99' }, f.env)).rejects.toThrow(/no de pedido-99/)
    await expect(confirmarPago(p.token, { monto: 100 }, f.env)).rejects.toThrow(/no es el del pedido/)
  })
  it('una firma mala o una apiKey ajena no pasan', async () => {
    await expect(crearPago(pedido('pedido-14'), { ...f.env, FLOW_SECRET_KEY: 'otra' })).rejects.toThrow(/no aceptó tus claves.*signature/)
    await expect(crearPago(pedido('pedido-14'), { ...f.env, FLOW_API_KEY: 'otra' })).rejects.toThrow(/apiKey/)
  })
  it('valida antes de llamar', async () => {
    const antes = s.llamadas.length
    await expect(crearPago({ ...pedido(), monto: 10.5 }, f.env)).rejects.toThrow(/entero/)
    await expect(crearPago({ ...pedido(), correo: 'no-es-correo' }, f.env)).rejects.toThrow(/correo/)
    await expect(crearPago({ ...pedido(), orden: 'con espacios' }, f.env)).rejects.toThrow(/orden/)
    await expect(crearPago({ ...pedido(), confirmarEn: 'javascript:alert(1)' }, f.env)).rejects.toThrow(/http/)
    expect(() => leerToken({ token: '../../x' })).toThrow(/token/)
    expect(() => leerToken(new URLSearchParams())).toThrow(/token/)
    expect(s.llamadas.length).toBe(antes)
  })
  it('si Flow está caído lo dice', async () => {
    s.modo.payment = 'falla'
    await expect(crearPago(pedido('pedido-15'), f.env)).rejects.toThrow(/503/)
    s.modo.payment = 'normal'
  })
})
