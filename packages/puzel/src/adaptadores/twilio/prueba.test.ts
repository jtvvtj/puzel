import { createHash, createHmac } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso, SID_FALSO, TOKEN_FALSO } from './falso'
import { enviarSms, enviarWhatsapp, estadoMensaje, verificarFirma, verificarFirmaJson } from './modulo'

describe('adaptador Twilio', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('manda un SMS con autenticación Basic y formulario', async () => {
    const r = await enviarSms({ para: '+56 9 1234 5678', texto: 'Tu código es 123456' }, f.env)
    expect(r.sid).toMatch(/^SM[a-f0-9]{32}$/)
    expect(r).toMatchObject({ estado: 'queued', partes: 1 })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe(`/2010-04-01/Accounts/${SID_FALSO}/Messages.json`)
    expect(ll.h.authorization).toBe(`Basic ${Buffer.from(`${SID_FALSO}:${TOKEN_FALSO}`).toString('base64')}`)
    expect(ll.h['content-type']).toBe('application/x-www-form-urlencoded')
    expect(Object.fromEntries(new URLSearchParams(String(ll.cuerpo)))).toEqual({ To: '+56912345678', From: '+15005550006', Body: 'Tu código es 123456' })
    expect((await estadoMensaje(r.sid, f.env)).estado).toBe('queued')
  })
  it('manda un WhatsApp con el prefijo whatsapp: en los dos números', async () => {
    await enviarWhatsapp({ para: '+56912345678', texto: 'Tu pedido va en camino', avisarA: 'https://mi.app/api/twilio/estado' }, f.env)
    const p = new URLSearchParams(String(s.llamadas.at(-1)!.cuerpo))
    expect([p.get('To'), p.get('From'), p.get('StatusCallback')]).toEqual(['whatsapp:+56912345678', 'whatsapp:+14155238886', 'https://mi.app/api/twilio/estado'])
  })
  it('valida antes de llamar', async () => {
    await expect(enviarSms({ para: '+56912345678', texto: 'x' }, {})).rejects.toThrow(/TWILIO_ACCOUNT_SID/)
    await expect(enviarSms({ para: '+56912345678', texto: 'x' }, { ...f.env, TWILIO_ACCOUNT_SID: '../AC' })).rejects.toThrow(/empieza con AC/)
    await expect(enviarSms({ para: '912345678', texto: 'x' }, f.env)).rejects.toThrow(/formato internacional/)
    await expect(enviarSms({ para: '+56912345678', texto: 'x'.repeat(1601) }, f.env)).rejects.toThrow(/1600/)
    await expect(enviarSms({ para: '+56912345678', texto: ' ' }, f.env)).rejects.toThrow(/texto/)
    await expect(enviarSms({ para: '+56912345678', texto: 'x' }, { ...f.env, TWILIO_FROM: '' })).rejects.toThrow(/TWILIO_FROM/)
    await expect(enviarWhatsapp({ para: '+56912345678', texto: 'x' }, { ...f.env, TWILIO_WHATSAPP_FROM: '' })).rejects.toThrow(/TWILIO_WHATSAPP_FROM/)
    await expect(estadoMensaje('../SMx', f.env)).rejects.toThrow(/SM o MM/)
  })
  it('reconoce los errores de Twilio (números mágicos de prueba, clave mala, límite) sin mostrar la clave', async () => {
    await expect(enviarSms({ para: '+15005550001', texto: 'x' }, f.env)).rejects.toThrow(/21211/)
    await expect(enviarSms({ para: '+15005550002', texto: 'x' }, f.env)).rejects.toThrow(/21612/)
    await expect(enviarSms({ para: '+56912345678', texto: 'x' }, { ...f.env, TWILIO_FROM: '+15005550001' })).rejects.toThrow(/21212/)
    const e = (await enviarSms({ para: '+56912345678', texto: 'x' }, { ...f.env, TWILIO_AUTH_TOKEN: 'clave-que-no-calza' }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/401/)
    expect(e.message).not.toContain('clave-que-no-calza')
    f.estado.limite = true
    await expect(enviarSms({ para: '+56912345678', texto: 'x' }, f.env)).rejects.toThrow(/429/)
    f.estado.limite = false
    s.modo['2010-04-01'] = 'falla'
    await expect(enviarSms({ para: '+56912345678', texto: 'x' }, f.env)).rejects.toThrow(/503/)
    s.modo['2010-04-01'] = 'normal'
  })
  it('verifica X-Twilio-Signature con el ejemplo de la documentación de Twilio', () => {
    // twilio.com/docs/usage/security: AuthToken de ejemplo 12345, firma L/OH5YylLD5NRKLltdqwSvS0BnU=
    const url = 'https://example.com/myapp.php?foo=1&bar=2'
    const params = { To: '+18005551212', From: '+14158675310', Digits: '1234', Caller: '+14158675310', CallSid: 'CA1234567890ABCDE' }
    const env = { TWILIO_AUTH_TOKEN: '12345' }
    expect(verificarFirma({ 'x-twilio-signature': 'L/OH5YylLD5NRKLltdqwSvS0BnU=' }, url, params, env)).toBe(true)
    expect(verificarFirma(new Headers({ 'X-Twilio-Signature': 'L/OH5YylLD5NRKLltdqwSvS0BnU=' }), url, new URLSearchParams(params), env)).toBe(true)
    // otra dirección, otro parámetro, otro token o sin firma: no
    expect(verificarFirma({ 'x-twilio-signature': 'L/OH5YylLD5NRKLltdqwSvS0BnU=' }, 'https://example.com/myapp.php', params, env)).toBe(false)
    expect(verificarFirma({ 'x-twilio-signature': 'L/OH5YylLD5NRKLltdqwSvS0BnU=' }, url, { ...params, Digits: '9999' }, env)).toBe(false)
    expect(verificarFirma({ 'x-twilio-signature': 'L/OH5YylLD5NRKLltdqwSvS0BnU=' }, url, params, { TWILIO_AUTH_TOKEN: '54321' })).toBe(false)
    expect(verificarFirma({}, url, params, env)).toBe(false)
    expect(() => verificarFirma({}, url, params, {})).toThrow(/TWILIO_AUTH_TOKEN/)
  })
  it('verifica los avisos con cuerpo JSON (bodySHA256 en la dirección)', () => {
    const cuerpo = JSON.stringify({ MessageSid: 'SM123', MessageStatus: 'delivered' })
    const url = `https://mi.app/api/twilio?bodySHA256=${createHash('sha256').update(cuerpo).digest('hex')}`
    const firma = createHmac('sha1', TOKEN_FALSO).update(url).digest('base64')
    expect(verificarFirmaJson({ 'x-twilio-signature': firma }, url, cuerpo, f.env)).toBe(true)
    expect(verificarFirmaJson({ 'x-twilio-signature': firma }, url, `${cuerpo} `, f.env)).toBe(false)
    expect(verificarFirmaJson({ 'x-twilio-signature': firma }, 'https://mi.app/api/twilio', cuerpo, f.env)).toBe(false)
    expect(verificarFirmaJson({ 'x-twilio-signature': firma }, 'no es dirección', cuerpo, f.env)).toBe(false)
  })
})
