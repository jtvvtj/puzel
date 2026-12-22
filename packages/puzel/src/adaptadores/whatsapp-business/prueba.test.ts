import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { enviarPlantilla, enviarTexto, leerAviso, responderVerificacion, verificarFirma } from './modulo'

describe('adaptador WhatsApp Business', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('manda un texto con el token en la cabecera y la forma de Meta', async () => {
    const r = await enviarTexto('+56 9 1234 5678', 'Tu pedido va en camino', {}, f.env)
    expect(r.id).toMatch(/^wamid\./)
    expect(r.waId).toBe('56912345678')
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe(`/v27.0/${f.env.WHATSAPP_NUMERO_ID}/messages`)
    expect(ll.h.authorization).toBe(`Bearer ${f.env.WHATSAPP_TOKEN}`)
    expect(ll.cuerpo).toEqual({ messaging_product: 'whatsapp', recipient_type: 'individual', to: '+56912345678', type: 'text', text: { body: 'Tu pedido va en camino', preview_url: false } })
  })
  it('manda una plantilla con sus datos, por orden o por nombre', async () => {
    await enviarPlantilla('56912345678', 'pedido_listo', { idioma: 'es_CL', parametros: ['Ana', 'pedido-12'] }, f.env)
    expect(f.estado.enviados.at(-1)!.template).toEqual({ name: 'pedido_listo', language: { code: 'es_CL' }, components: [{ type: 'body', parameters: [{ type: 'text', text: 'Ana' }, { type: 'text', text: 'pedido-12' }] }] })
    await enviarPlantilla('56912345678', 'hello_world', { idioma: 'en_US', parametros: { nombre: 'Ana' } }, f.env)
    expect(f.estado.enviados.at(-1)!.template!.components).toEqual([{ type: 'body', parameters: [{ type: 'text', parameter_name: 'nombre', text: 'Ana' }] }])
  })
  it('explica los errores reales de Meta sin mostrar el token', async () => {
    const otro = { ...f.env, WHATSAPP_TOKEN: 'token-que-no-sirve' }
    const e = await enviarTexto('56912345678', 'hola', {}, otro).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó el token/)
    expect(String(e)).not.toContain('token-que-no-sirve')
    await expect(enviarTexto('56987654321', 'hola', {}, f.env)).rejects.toThrow(/lista de destinatarios/)
    f.estado.fueraDeVentana.add('56912345678')
    await expect(enviarTexto('56912345678', 'hola', {}, f.env)).rejects.toThrow(/24 horas.*enviarPlantilla/)
    f.estado.fueraDeVentana.clear()
    await expect(enviarPlantilla('56912345678', 'no_existe', {}, f.env)).rejects.toThrow(/plantilla no existe/)
    f.estado.limite = true
    await expect(enviarTexto('56912345678', 'hola', {}, f.env)).rejects.toThrow(/límite/)
    f.estado.limite = false
  })
  it('valida antes de llamar', async () => {
    const antes = s.llamadas.length
    await expect(enviarTexto('123', 'hola', {}, f.env)).rejects.toThrow(/código de país/)
    await expect(enviarTexto('56912345678', 'x'.repeat(4097), {}, f.env)).rejects.toThrow(/4.096/)
    await expect(enviarPlantilla('56912345678', 'Pedido Listo', {}, f.env)).rejects.toThrow(/minúsculas/)
    await expect(enviarPlantilla('56912345678', 'pedido_listo', { idioma: 'español' }, f.env)).rejects.toThrow(/idioma/)
    await expect(enviarTexto('56912345678', 'hola', {}, {})).rejects.toThrow(/WHATSAPP_TOKEN/)
    await expect(enviarTexto('56912345678', 'hola', {}, { ...f.env, WHATSAPP_VERSION: '27' })).rejects.toThrow(/WHATSAPP_VERSION/)
    expect(s.llamadas.length).toBe(antes)
  })
  it('verificación del webhook: responde el challenge solo con el token correcto', () => {
    const p = (token: string) => new URLSearchParams({ 'hub.mode': 'subscribe', 'hub.verify_token': token, 'hub.challenge': '1158201444' })
    expect(responderVerificacion(p(f.env.WHATSAPP_TOKEN_VERIFICACION), f.env)).toEqual({ estado: 200, cuerpo: '1158201444' })
    expect(responderVerificacion(p('otro'), f.env).estado).toBe(403)
    expect(responderVerificacion({ 'hub.mode': 'unsubscribe', 'hub.verify_token': f.env.WHATSAPP_TOKEN_VERIFICACION, 'hub.challenge': '1' }, f.env).estado).toBe(403)
    // sin token propio configurado, nunca acepta (ni con uno vacío)
    expect(responderVerificacion(p(''), { ...f.env, WHATSAPP_TOKEN_VERIFICACION: '' }).estado).toBe(403)
  })
  it('lee un aviso firmado y rechaza uno con firma falsa o cambiada', () => {
    const a = f.aviso('Hola, ¿tienen despacho a Ñuñoa?', { id: 'wamid.uno' })
    const r = leerAviso(a.crudo, a.firma, f.env)
    expect(r.mensajes).toEqual([{ id: 'wamid.uno', de: '56912345678', usuarioId: undefined, nombre: 'Ana Pérez', fecha: new Date(1766300000 * 1000), tipo: 'text', texto: 'Hola, ¿tienen despacho a Ñuñoa?', numeroId: f.env.WHATSAPP_NUMERO_ID }])
    expect(verificarFirma(Buffer.from(a.crudo), a.firma.toUpperCase().replace('SHA256=', 'sha256='), f.env)).toBe(true)
    const falsa = f.aviso('Hola', { secreto: 'otro-secreto' })
    expect(() => leerAviso(falsa.crudo, falsa.firma, f.env)).toThrow(/firma/)
    expect(() => leerAviso(a.crudo.replace('Ñuñoa', 'Maipú'), a.firma, f.env)).toThrow(/firma/)
    expect(() => leerAviso(a.crudo, undefined, f.env)).toThrow(/firma/)
    expect(() => leerAviso(a.crudo, 'sha1=abc', f.env)).toThrow(/firma/)
    expect(() => leerAviso(a.crudo, a.firma, { ...f.env, WHATSAPP_SECRETO_APP: '' })).toThrow(/WHATSAPP_SECRETO_APP/)
  })
  it('si Meta está caído lo dice', async () => {
    s.modo['v27.0'] = 'falla'
    await expect(enviarTexto('56912345678', 'hola', {}, f.env)).rejects.toThrow(/503/)
    s.modo['v27.0'] = 'normal'
  })
})
