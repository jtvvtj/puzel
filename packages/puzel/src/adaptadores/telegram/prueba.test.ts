import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso, SECRETO_FALSO } from './falso'
import { configurarWebhook, enviarMensaje, leerMensaje, quitarWebhook, verificarWebhook } from './modulo'

describe('adaptador Telegram', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('manda el mensaje al chat de .env, con la clave solo en la dirección', async () => {
    const r = await enviarMensaje({ texto: 'Nuevo pedido #12' }, f.env)
    expect(r).toEqual({ id: 100, chat: -1001234567890 })
    expect(f.estado.mensajes.at(-1)).toEqual({ chat_id: -1001234567890, text: 'Nuevo pedido #12' })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe(`/bot${f.env.TELEGRAM_BOT_TOKEN}/sendMessage`)
    expect(JSON.stringify(ll.cuerpo)).not.toContain(f.env.TELEGRAM_BOT_TOKEN)
  })
  it('acepta otro chat, formato y sin sonido', async () => {
    await enviarMensaje({ texto: '<b>Venta</b>', chat: '@mi_canal', formato: 'HTML', silencioso: true }, f.env)
    expect(f.estado.mensajes.at(-1)).toEqual({ chat_id: '@mi_canal', text: '<b>Venta</b>', parse_mode: 'HTML', disable_notification: true })
  })
  it('configura y quita el webhook con su contraseña', async () => {
    await configurarWebhook({ url: 'https://mi.app/api/telegram', tipos: ['message'], borrarPendientes: true }, f.env)
    expect(f.estado.webhook).toEqual({ url: 'https://mi.app/api/telegram', secret_token: SECRETO_FALSO, allowed_updates: ['message'], drop_pending_updates: true })
    await quitarWebhook(f.env)
    expect(f.estado.webhook).toBeNull()
    await expect(configurarWebhook({ url: 'http://mi.app/x' }, f.env)).rejects.toThrow(/https/)
    await expect(configurarWebhook({ url: 'https://mi.app/x' }, { ...f.env, TELEGRAM_WEBHOOK_SECRET: 'con espacios' })).rejects.toThrow(/solo puede tener/)
  })
  it('reconoce los avisos de Telegram por la cabecera secreta', () => {
    expect(verificarWebhook({ 'x-telegram-bot-api-secret-token': SECRETO_FALSO }, f.env)).toBe(true)
    expect(verificarWebhook(new Headers({ 'X-Telegram-Bot-Api-Secret-Token': SECRETO_FALSO }), f.env)).toBe(true)
    expect(verificarWebhook({ 'x-telegram-bot-api-secret-token': `${SECRETO_FALSO}x` }, f.env)).toBe(false)
    expect(verificarWebhook({ 'x-telegram-bot-api-secret-token': 'otro' }, f.env)).toBe(false)
    expect(verificarWebhook({}, f.env)).toBe(false)
    expect(() => verificarWebhook({}, {})).toThrow(/TELEGRAM_WEBHOOK_SECRET/)
    expect(leerMensaje({ update_id: 1, message: { message_id: 5, chat: { id: 42 }, from: { first_name: 'Ana' }, text: 'hola' } })).toEqual({ chat: 42, de: 'Ana', texto: 'hola' })
    expect(leerMensaje({ update_id: 2, callback_query: {} })).toBeNull()
  })
  it('valida antes de llamar y nunca muestra la clave en los errores', async () => {
    await expect(enviarMensaje({ texto: 'x' }, {})).rejects.toThrow(/TELEGRAM_BOT_TOKEN/)
    await expect(enviarMensaje({ texto: 'x' }, { ...f.env, TELEGRAM_BOT_TOKEN: '../../otra' })).rejects.toThrow(/forma esperada/)
    await expect(enviarMensaje({ texto: '' }, f.env)).rejects.toThrow(/texto/)
    await expect(enviarMensaje({ texto: 'x'.repeat(4097) }, f.env)).rejects.toThrow(/4096/)
    await expect(enviarMensaje({ texto: 'x', chat: 'mi canal' }, f.env)).rejects.toThrow(/chat va/)
    await expect(enviarMensaje({ texto: 'x' }, { ...f.env, TELEGRAM_CHAT_ID: '' })).rejects.toThrow(/TELEGRAM_CHAT_ID/)
    const otra = '999:clave-que-no-calza'
    const e = await enviarMensaje({ texto: 'x' }, { ...f.env, TELEGRAM_BOT_TOKEN: otra }).catch((x: Error) => x)
    expect(e).toBeInstanceOf(Error)
    expect((e as Error).message).not.toContain(otra)
    const caido = await enviarMensaje({ texto: 'x' }, { ...f.env, TELEGRAM_URL: 'http://127.0.0.1:1' }).catch((x: Error) => x)
    expect((caido as Error).message).toMatch(/no se pudo conectar/)
    expect((caido as Error).message).not.toContain(f.env.TELEGRAM_BOT_TOKEN)
  })
  it('explica el límite de envíos (429) y la caída del servicio', async () => {
    f.estado.limite = true
    await expect(enviarMensaje({ texto: 'x' }, f.env)).rejects.toThrow(/espera 7 segundos/)
    f.estado.limite = false
    s.modo[f.servicio] = 'falla'
    await expect(enviarMensaje({ texto: 'x' }, f.env)).rejects.toThrow(/503/)
    s.modo[f.servicio] = 'normal'
  })
})
