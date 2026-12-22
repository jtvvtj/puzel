import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { enviarCorreo } from './modulo'

describe('adaptador Resend', () => {
  const s = new Servicios()
  let env: Record<string, string>
  beforeAll(async () => {
    await s.abrir()
    env = montarFalso(s).env
  })
  afterAll(() => s.cerrar())

  it('manda el correo con la clave en la cabecera y quién lo manda', async () => {
    const r = await enviarCorreo({ para: 'ana@correo.cl', asunto: 'Tu pedido', texto: 'Gracias' }, env)
    expect(r.id).toMatch(/^[a-f0-9]{16}$/)
    expect(s.correos.at(-1)).toEqual({ para: 'ana@correo.cl', asunto: 'Tu pedido', texto: 'Gracias' })
    const ll = s.llamadas.at(-1)!
    expect(ll.h.authorization).toBe(`Bearer ${env.RESEND_API_KEY}`)
    expect((ll.cuerpo as { from: string }).from).toBe('Tienda <hola@prueba.cl>')
  })
  it('con la misma llave no lo manda dos veces', async () => {
    const antes = s.correos.length
    const a = await enviarCorreo({ para: 'b@correo.cl', asunto: 'Recibo', texto: 'x', llave: 'pedido-12' }, env)
    const b = await enviarCorreo({ para: 'b@correo.cl', asunto: 'Recibo', texto: 'x', llave: 'pedido-12' }, env)
    expect(a.id).toBe(b.id)
    expect(s.correos.length).toBe(antes + 1)
  })
  it('explica lo que falta en vez de mandar mal', async () => {
    await expect(enviarCorreo({ para: 'a@b.cl', asunto: 'x', texto: 'y' }, {})).rejects.toThrow(/RESEND_API_KEY/)
    await expect(enviarCorreo({ para: 'no-es-correo', asunto: 'x', texto: 'y' }, env)).rejects.toThrow(/destinatarios/)
    await expect(enviarCorreo({ para: 'a@b.cl', asunto: 'x', texto: 'y' }, { ...env, RESEND_API_KEY: 'otra' })).rejects.toThrow(/no mandó/)
  })
})
