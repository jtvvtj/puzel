import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso, PSID } from './falso'
import { direccion, enviarMensaje, leerAviso, responderVerificacion, verificarFirma } from './modulo'

describe('adaptador Facebook Messenger', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('contesta un mensaje con el token de la página en la cabecera y la forma de la Send API', async () => {
    const r = await enviarMensaje(PSID, 'Hola, tu pedido sale hoy', {}, f.env)
    expect(r.id).toMatch(/^m_/)
    expect(r.para).toBe(PSID)
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe(`/v27.0/${f.env.MESSENGER_PAGINA_ID}/messages`)
    expect(ll.h.authorization).toBe(`Bearer ${f.env.MESSENGER_TOKEN_PAGINA}`)
    expect(ll.ruta).not.toContain('access_token')
    expect(ll.cuerpo).toEqual({ recipient: { id: PSID }, messaging_type: 'RESPONSE', message: { text: 'Hola, tu pedido sale hoy' } })
  })
  it('aviso = UPDATE; agente = etiqueta HUMAN_AGENT (sirve fuera de las 24 horas)', async () => {
    await enviarMensaje(PSID, 'Ya llegó tu encargo', { tipo: 'aviso' }, f.env)
    expect(f.estado.enviados.at(-1)!.messaging_type).toBe('UPDATE')
    f.estado.fueraDeVentana.add(PSID)
    await expect(enviarMensaje(PSID, 'hola', {}, f.env)).rejects.toThrow(/24 horas.*agente/)
    await enviarMensaje(PSID, 'Te escribe Ana, de la tienda', { tipo: 'agente' }, f.env)
    expect(f.estado.enviados.at(-1)).toMatchObject({ messaging_type: 'MESSAGE_TAG', tag: 'HUMAN_AGENT' })
    f.estado.fueraDeVentana.clear()
  })
  it('explica los errores de Meta sin mostrar el token', async () => {
    const e = (await enviarMensaje(PSID, 'hola', {}, { ...f.env, MESSENGER_TOKEN_PAGINA: 'token-que-no-sirve' }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/no aceptó el token/)
    expect(e.message).not.toContain('token-que-no-sirve')
    await expect(enviarMensaje('2500000000000999', 'hola', {}, f.env)).rejects.toThrow(/no es válido/)
    f.estado.limite = true
    await expect(enviarMensaje(PSID, 'hola', {}, f.env)).rejects.toThrow(/límite/)
    f.estado.limite = false
  })
  it('valida antes de llamar', async () => {
    const n = s.llamadas.length
    await expect(enviarMensaje('juan', 'hola', {}, f.env)).rejects.toThrow(/solo números/)
    await expect(enviarMensaje(PSID, '   ', {}, f.env)).rejects.toThrow(/vacío/)
    await expect(enviarMensaje(PSID, 'x'.repeat(2001), {}, f.env)).rejects.toThrow(/2.000/)
    await expect(enviarMensaje(PSID, 'hola', { tipo: 'promo' as never }, f.env)).rejects.toThrow(/tipo/)
    await expect(enviarMensaje(PSID, 'hola', {}, {})).rejects.toThrow(/MESSENGER_TOKEN_PAGINA/)
    await expect(enviarMensaje(PSID, 'hola', {}, { ...f.env, MESSENGER_PAGINA_ID: 'mi-pagina' })).rejects.toThrow(/MESSENGER_PAGINA_ID/)
    await expect(enviarMensaje(PSID, 'hola', {}, { ...f.env, MESSENGER_VERSION: '27' })).rejects.toThrow(/MESSENGER_VERSION/)
    expect(s.llamadas.length).toBe(n)
  })
  it('verificación del webhook: responde el challenge solo con el token correcto', () => {
    const p = (t: string) => new URLSearchParams({ 'hub.mode': 'subscribe', 'hub.verify_token': t, 'hub.challenge': '1158201444' })
    expect(responderVerificacion(p(f.env.MESSENGER_TOKEN_VERIFICACION), f.env)).toEqual({ estado: 200, cuerpo: '1158201444' })
    expect(responderVerificacion(p('otro'), f.env).estado).toBe(403)
    expect(responderVerificacion(p(''), { ...f.env, MESSENGER_TOKEN_VERIFICACION: '' }).estado).toBe(403)
  })
  it('seguridad: el hub.challenge solo se devuelve si son dígitos (nada de HTML ni texto que se refleje)', () => {
    const conChallenge = (c: string) => new URLSearchParams({ 'hub.mode': 'subscribe', 'hub.verify_token': f.env.MESSENGER_TOKEN_VERIFICACION, 'hub.challenge': c })
    for (const malo of ['<script>alert(1)</script>', '123abc', '12 34', '-1', '1.5', '', '1'.repeat(201), '123\n<b>']) {
      expect(responderVerificacion(conChallenge(malo), f.env), malo).toEqual({ estado: 403, cuerpo: '' })
    }
    expect(responderVerificacion(conChallenge('0042'), f.env)).toEqual({ estado: 200, cuerpo: '0042' })
  })
  it('lee un aviso firmado (sin ecos de la página) y rechaza firmas falsas o cambiadas', () => {
    const a = f.aviso({ texto: '¿Abren el domingo?', id: 'm_uno' })
    expect(leerAviso(a.crudo, a.firma, f.env)).toEqual({ mensajes: [{ id: 'm_uno', de: PSID, paginaId: f.env.MESSENGER_PAGINA_ID, fecha: new Date(1458692752478), texto: '¿Abren el domingo?' }] })
    const eco = f.aviso({ eco: true })
    expect(leerAviso(eco.crudo, eco.firma, f.env).mensajes).toEqual([])
    expect(verificarFirma(Buffer.from(a.crudo), a.firma, f.env)).toBe(true)
    const falsa = f.aviso({ secreto: 'otro' })
    expect(() => leerAviso(falsa.crudo, falsa.firma, f.env)).toThrow(/firma/)
    expect(() => leerAviso(a.crudo.replace('domingo', 'lunes'), a.firma, f.env)).toThrow(/firma/)
    expect(() => leerAviso(a.crudo, 'sha1=abc', f.env)).toThrow(/firma/)
    expect(() => leerAviso(a.crudo, a.firma, { ...f.env, MESSENGER_SECRETO_APP: '' })).toThrow(/MESSENGER_SECRETO_APP/)
  })
  it('no manda el token a otra dirección y avisa si Meta está caído', async () => {
    expect(direccion({})).toBe('https://graph.facebook.com')
    expect(direccion({ MESSENGER_URL: 'https://otro.example' })).toBe('https://graph.facebook.com')
    expect(direccion({ MESSENGER_URL: 'http://localhost.otro.example:80' })).toBe('https://graph.facebook.com')
    expect(direccion({ MESSENGER_URL: 'http://127.0.0.1:9999' })).toBe('http://127.0.0.1:9999')
    s.modo['v27.0'] = 'falla'
    await expect(enviarMensaje(PSID, 'hola', {}, f.env)).rejects.toThrow(/503/)
    s.modo['v27.0'] = 'basura'
    await expect(enviarMensaje(PSID, 'hola', {}, f.env)).rejects.toThrow(/respuesta inesperada/)
    s.modo['v27.0'] = 'normal'
  })
})
