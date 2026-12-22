import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { llavesDePrueba, montarFalso } from './falso'
import { armarCorreo, direcciones, enviarCorreo } from './modulo'

describe('adaptador Gmail', () => {
  const s = new Servicios()
  const llaves = llavesDePrueba()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s, llaves)
  })
  afterAll(() => s.cerrar())
  const decodifica = (parte: string) => Buffer.from(parte.split('\r\n\r\n')[1]!.replace(/\r\n/g, ''), 'base64').toString('utf8')

  it('OAuth: cambia el token de refresco por un permiso y manda el correo en base64url con el permiso en la cabecera', async () => {
    const r = await enviarCorreo({ para: 'cliente@correo.cl', asunto: 'Tu pedido está listo', texto: 'Gracias por tu compra, Ñuñoa.' }, f.env)
    expect(r.id).toMatch(/^[a-f0-9]{16}$/)
    const tok = s.llamadas.find((l) => l.ruta === '/token')!
    const p = new URLSearchParams(String(tok.cuerpo))
    expect(Object.fromEntries(p)).toEqual({ client_id: f.env.GMAIL_CLIENTE_ID, client_secret: f.env.GMAIL_CLIENTE_SECRETO, refresh_token: f.env.GMAIL_TOKEN_REFRESCO, grant_type: 'refresh_token' })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/gmail/v1/users/me/messages/send')
    expect(String(ll.h.authorization)).toMatch(/^Bearer ya29\.falso-/)
    const e = f.estado.enviados.at(-1)!
    expect(e.cabeceras).toMatchObject({ from: f.env.GMAIL_REMITENTE, to: 'cliente@correo.cl', subject: 'Tu pedido está listo'.replace(/.*/, (x) => `=?UTF-8?B?${Buffer.from(x).toString('base64')}?=`) })
    expect(decodifica(e.crudo.slice(e.crudo.indexOf('Content-Type')))).toBe('Gracias por tu compra, Ñuñoa.')
  })
  it('reusa el permiso mientras dura', async () => {
    const antes = s.llamadas.filter((l) => l.ruta === '/token').length
    await enviarCorreo({ para: 'a@b.cl', asunto: 'Hola', texto: 'x' }, f.env)
    expect(s.llamadas.filter((l) => l.ruta === '/token').length).toBe(antes)
  })
  it('texto y html juntos van como multipart/alternative; nombre del remitente, copia y responder a', async () => {
    await enviarCorreo({ para: ['a@b.cl', 'c@d.cl'], cc: 'jefa@pasteleria-ana.cl', asunto: 'Boleta', texto: 'Hola', html: '<p>Hola</p>', nombre: 'Pastelería Ana', responderA: 'ayuda@pasteleria-ana.cl' }, f.env)
    const e = f.estado.enviados.at(-1)!
    expect(e.cabeceras.to).toBe('a@b.cl, c@d.cl')
    expect(e.cabeceras.cc).toBe('jefa@pasteleria-ana.cl')
    expect(e.cabeceras['reply-to']).toBe('ayuda@pasteleria-ana.cl')
    expect(e.cabeceras.from).toBe(`"=?UTF-8?B?${Buffer.from('Pastelería Ana').toString('base64')}?=" <${f.env.GMAIL_REMITENTE}>`)
    expect(e.cabeceras['content-type']).toMatch(/^multipart\/alternative; boundary="puzel-/)
    expect(e.crudo).toContain('text/plain')
    expect(e.crudo).toContain('text/html')
  })
  it('Workspace: cuenta de servicio con delegación firma un JWT RS256 con sub = el remitente', async () => {
    await enviarCorreo({ para: 'a@b.cl', asunto: 'Hola', texto: 'desde Workspace' }, f.envServicio)
    const tok = s.llamadas.filter((l) => l.ruta === '/token').at(-1)!
    const p = new URLSearchParams(String(tok.cuerpo))
    expect(p.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer')
    const dat = JSON.parse(Buffer.from(p.get('assertion')!.split('.')[1]!, 'base64url').toString())
    expect(dat).toMatchObject({ iss: f.envServicio.GMAIL_CUENTA_SERVICIO_CORREO, sub: f.envServicio.GMAIL_REMITENTE, scope: 'https://www.googleapis.com/auth/gmail.send', aud: 'https://oauth2.googleapis.com/token' })
    expect(dat.exp - dat.iat).toBe(3600)
  })
  it('explica los problemas de permiso sin mostrar claves', async () => {
    f.estado.delegacionAutorizada = false
    await expect(enviarCorreo({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, { ...f.envServicio, GMAIL_REMITENTE: 'otra@pasteleria-ana.cl' })).rejects.toThrow(/Delegación de todo el dominio/)
    f.estado.delegacionAutorizada = true
    f.estado.refrescoRevocado = true
    const e = (await enviarCorreo({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, { ...f.env, GMAIL_TOKEN_REFRESCO: '1//otro-refresco-secreto' }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/7 días/)
    expect(e.message).not.toContain('otro-refresco-secreto')
    f.estado.refrescoRevocado = false
    const m = (await enviarCorreo({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, { ...f.env, GMAIL_CLIENTE_SECRETO: 'secreto-malo-123', GMAIL_TOKEN_REFRESCO: '1//x' }).catch((x: Error) => x)) as Error
    expect(m.message).toMatch(/no reconoce GMAIL_CLIENTE_ID/)
    expect(m.message).not.toContain('secreto-malo-123')
    const mala = 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASC-no-es-llave'
    const k = (await enviarCorreo({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, { ...f.envServicio, GMAIL_CUENTA_SERVICIO_LLAVE: mala }).catch((x: Error) => x)) as Error
    expect(k.message).toMatch(/no es una llave válida/)
    expect(k.message).not.toContain(mala)
  })
  it('errores de la API en simple: límite y API apagada', async () => {
    f.estado.limite = true
    await expect(enviarCorreo({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, f.env)).rejects.toThrow(/límite de envíos/)
    f.estado.limite = false
    f.estado.apiApagada = true
    await expect(enviarCorreo({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, f.env)).rejects.toThrow(/no está activada/)
    f.estado.apiApagada = false
  })
  it('valida antes de llamar y no deja colar cabeceras', async () => {
    const n = s.llamadas.length
    const mal = (c: Parameters<typeof enviarCorreo>[0], env: Record<string, string> = f.env) => enviarCorreo(c, env)
    await expect(mal({ para: 'no-es-correo', asunto: 'x', texto: 'x' })).rejects.toThrow(/no parece un correo/)
    await expect(mal({ para: 'a@b.cl\r\nBcc: espia@x.cl', asunto: 'x', texto: 'x' })).rejects.toThrow(/correo/)
    await expect(mal({ para: 'a@b.cl', asunto: 'Hola\r\nBcc: espia@x.cl', texto: 'x' })).rejects.toThrow(/saltos de línea/)
    await expect(mal({ para: 'a@b.cl', asunto: 'x' })).rejects.toThrow(/texto o html/)
    await expect(mal({ para: Array.from({ length: 501 }, (_, i) => `p${i}@b.cl`), asunto: 'x', texto: 'x' })).rejects.toThrow(/500/)
    await expect(mal({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, { ...f.env, GMAIL_REMITENTE: '' })).rejects.toThrow(/GMAIL_REMITENTE/)
    await expect(mal({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, { ...f.env, GMAIL_TOKEN_REFRESCO: '' })).rejects.toThrow(/GMAIL_TOKEN_REFRESCO/)
    await expect(mal({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, { ...f.env, GMAIL_CLIENTE_ID: 'cualquier-cosa' })).rejects.toThrow(/apps\.googleusercontent\.com/)
    await expect(mal({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, { ...f.envServicio, GMAIL_CUENTA_SERVICIO_CORREO: 'yo@gmail.com' })).rejects.toThrow(/cuenta de servicio/)
    expect(s.llamadas.length).toBe(n)
  })
  it('el correo armado es RFC 2822 con líneas cortas', () => {
    const c = armarCorreo({ para: 'a@b.cl', asunto: 'Hola', texto: 'x'.repeat(500) }, 'yo@x.cl')
    expect(c.split('\r\n').every((l) => l.length <= 998)).toBe(true)
    expect(c).toMatch(/^From: yo@x\.cl\r\nTo: a@b\.cl\r\nSubject: Hola\r\nMIME-Version: 1\.0\r\nContent-Type: text\/plain; charset="UTF-8"/)
  })
  it('no manda las claves a otra dirección: GMAIL_URL solo vale en este computador', () => {
    expect(direcciones({})).toEqual({ token: 'https://oauth2.googleapis.com/token', api: 'https://gmail.googleapis.com' })
    expect(direcciones({ GMAIL_URL: 'https://otro.example' })).toEqual(direcciones({}))
    expect(direcciones({ GMAIL_URL: 'http://127.0.0.1.otro.example:80' })).toEqual(direcciones({}))
    expect(direcciones({ GMAIL_URL: 'http://localhost:9999' })).toEqual({ token: 'http://localhost:9999/token', api: 'http://localhost:9999' })
  })
  it('si Google se cae o responde basura, avisa sin colgarse', async () => {
    s.modo.gmail = 'falla'
    await expect(enviarCorreo({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, f.env)).rejects.toThrow(/problema \(503\)/)
    s.modo.gmail = 'basura'
    await expect(enviarCorreo({ para: 'a@b.cl', asunto: 'x', texto: 'x' }, f.env)).rejects.toThrow(/respuesta inesperada/)
    delete s.modo.gmail
  })
})
