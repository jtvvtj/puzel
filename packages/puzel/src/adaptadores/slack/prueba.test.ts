import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso, TOKEN_FALSO } from './falso'
import { enviarAviso, leerFormulario, verificarPeticion } from './modulo'

describe('adaptador Slack', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('publica el aviso con texto y bloques', async () => {
    expect(await enviarAviso({ texto: 'Nuevo pedido #12' }, f.env)).toEqual({ ok: true })
    const bloques = [{ type: 'section', text: { type: 'mrkdwn', text: '*Pedido #13*' } }]
    await enviarAviso({ texto: 'Pedido #13', bloques }, f.env)
    expect(f.estado.mensajes).toEqual([{ text: 'Nuevo pedido #12' }, { text: 'Pedido #13', blocks: bloques }])
  })
  it('valida antes de llamar y no acepta otras direcciones', async () => {
    await expect(enviarAviso({ texto: 'x' }, {})).rejects.toThrow(/SLACK_WEBHOOK_URL/)
    await expect(enviarAviso({ texto: 'x' }, { SLACK_WEBHOOK_URL: 'https://hooks.slack.com.otro.example/services/T1/B1/abc' })).rejects.toThrow(/no parece/)
    await expect(enviarAviso({ texto: 'x' }, { SLACK_WEBHOOK_URL: 'http://hooks.slack.com/services/T1/B1/abc' })).rejects.toThrow(/no parece/)
    await expect(enviarAviso({ texto: ' ' }, f.env)).rejects.toThrow(/texto/)
  })
  it('explica los errores de Slack sin mostrar la dirección secreta', async () => {
    const malo = f.env.SLACK_WEBHOOK_URL.replace(TOKEN_FALSO, 'otrotokenquenocalza')
    const e = (await enviarAviso({ texto: 'x' }, { SLACK_WEBHOOK_URL: malo }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/invalid_token: la dirección del webhook ya no sirve/)
    expect(e.message).not.toContain('otrotoken')
    s.modo.services = 'basura'
    await expect(enviarAviso({ texto: 'x' }, f.env)).rejects.toThrow(/respuesta inesperada/)
    s.modo.services = 'falla'
    await expect(enviarAviso({ texto: 'x' }, f.env)).rejects.toThrow(/503/)
    s.modo.services = 'normal'
  })
  it('verifica la firma v0 con su tolerancia de 5 minutos', () => {
    const cuerpo = 'token=x&command=%2Fpedido&text=12'
    const ahora = 1_766_300_000_000
    const t = String(ahora / 1000)
    expect(verificarPeticion(f.firmar(cuerpo, t), cuerpo, f.env, ahora)).toBe(true)
    expect(verificarPeticion(new Headers(f.firmar(cuerpo, t)), cuerpo, f.env, ahora)).toBe(true)
    // 4 minutos después todavía sirve; 6 minutos después (o antes) no
    expect(verificarPeticion(f.firmar(cuerpo, t), cuerpo, f.env, ahora + 4 * 60_000)).toBe(true)
    expect(verificarPeticion(f.firmar(cuerpo, t), cuerpo, f.env, ahora + 6 * 60_000)).toBe(false)
    expect(verificarPeticion(f.firmar(cuerpo, t), cuerpo, f.env, ahora - 6 * 60_000)).toBe(false)
    // otro cuerpo, otro secreto, marca cambiada o sin cabeceras: no
    expect(verificarPeticion(f.firmar(cuerpo, t), `${cuerpo}&x=1`, f.env, ahora)).toBe(false)
    expect(verificarPeticion(f.firmar(cuerpo, t, 'otro-secreto'), cuerpo, f.env, ahora)).toBe(false)
    expect(verificarPeticion({ ...f.firmar(cuerpo, t), 'x-slack-request-timestamp': String(Number(t) + 1) }, cuerpo, f.env, ahora)).toBe(false)
    expect(verificarPeticion({ 'x-slack-signature': 'v0=abc', 'x-slack-request-timestamp': t }, cuerpo, f.env, ahora)).toBe(false)
    expect(verificarPeticion({}, cuerpo, f.env, ahora)).toBe(false)
    expect(() => verificarPeticion({}, cuerpo, {})).toThrow(/SLACK_SIGNING_SECRET/)
    expect(leerFormulario(cuerpo)).toEqual({ token: 'x', command: '/pedido', text: '12' })
  })
  it('con la firma de la documentación de Slack: el cálculo es el mismo', () => {
    // ejemplo publicado en docs.slack.dev/authentication/verifying-requests-from-slack (secreto de ejemplo, no de verdad)
    const secreto = '8f742231b10e8888abcd99yyyzzz85a5'
    const tiempo = '1531420618'
    const cuerpo = 'token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&team_domain=testteamnow&channel_id=G8PSS9T3V&channel_name=foobar&user_id=U2CERLKJA&user_name=roadrunner&command=%2Fwebhook-collect&text=&response_url=https%3A%2F%2Fhooks.slack.com%2Fcommands%2FT1DC2JH3J%2F397700885554%2F96rGlfmibIGlgcZRskXaIFfN&trigger_id=398738663015.47445629121.803a0bc887a14d10d2c447fce8b6703c'
    const firma = 'v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503'
    expect(verificarPeticion({ 'x-slack-request-timestamp': tiempo, 'x-slack-signature': firma }, cuerpo, { SLACK_SIGNING_SECRET: secreto }, Number(tiempo) * 1000)).toBe(true)
  })
})
