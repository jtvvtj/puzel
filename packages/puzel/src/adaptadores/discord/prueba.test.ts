import { generateKeyPairSync } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso, TOKEN_FALSO } from './falso'
import { atenderInteraccion, enviarAviso, verificarInteraccion } from './modulo'

describe('adaptador Discord', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('publica el aviso en el canal y espera el mensaje creado, sin menciones por defecto', async () => {
    const r = await enviarAviso({ texto: 'Nueva venta @everyone', nombre: 'Tienda' }, f.env)
    expect(r.id).toMatch(/^\d+$/)
    expect(f.estado.mensajes.at(-1)).toEqual({ content: 'Nueva venta @everyone', username: 'Tienda', allowed_mentions: { parse: [] } })
    expect(s.llamadas.at(-1)!.ruta).toMatch(/\?wait=true$/)
  })
  it('manda tarjetas dentro de un hilo', async () => {
    await enviarAviso({ tarjetas: [{ title: 'Pedido #12', description: '$15.990' }], hilo: '123456789012345678', permitirMenciones: true }, f.env)
    expect(f.estado.mensajes.at(-1)).toMatchObject({ embeds: [{ title: 'Pedido #12' }], hilo: '123456789012345678', allowed_mentions: { parse: ['users', 'roles', 'everyone'] } })
  })
  it('valida antes de llamar y no acepta otras direcciones', async () => {
    await expect(enviarAviso({ texto: 'x' }, {})).rejects.toThrow(/DISCORD_WEBHOOK_URL/)
    await expect(enviarAviso({ texto: 'x' }, { DISCORD_WEBHOOK_URL: `https://otro.example/api/webhooks/112233445566778899/${TOKEN_FALSO}` })).rejects.toThrow(/no parece/)
    await expect(enviarAviso({ texto: 'x' }, { DISCORD_WEBHOOK_URL: `http://192.168.1.5:80/api/webhooks/112233445566778899/${TOKEN_FALSO}` })).rejects.toThrow(/no parece/)
    await expect(enviarAviso({}, f.env)).rejects.toThrow(/texto o tarjetas/)
    await expect(enviarAviso({ texto: 'x'.repeat(2001) }, f.env)).rejects.toThrow(/2000/)
    await expect(enviarAviso({ tarjetas: Array.from({ length: 11 }, () => ({ title: 'x' })) }, f.env)).rejects.toThrow(/10 tarjetas/)
    await expect(enviarAviso({ texto: 'x', hilo: '../x' }, f.env)).rejects.toThrow(/hilo/)
  })
  it('reconoce los errores de Discord sin mostrar el token', async () => {
    const malo = f.env.DISCORD_WEBHOOK_URL.replace(TOKEN_FALSO, 'otro-token-que-no-calza-0000')
    const e = (await enviarAviso({ texto: 'x' }, { DISCORD_WEBHOOK_URL: malo }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/Invalid Webhook Token/)
    expect(e.message).not.toContain('otro-token')
    f.estado.limite = true
    await expect(enviarAviso({ texto: 'x' }, f.env)).rejects.toThrow(/espera 2 segundos/)
    f.estado.limite = false
    f.estado.borrado = true
    await expect(enviarAviso({ texto: 'x' }, f.env)).rejects.toThrow(/ya no existe/)
    f.estado.borrado = false
    s.modo.api = 'falla'
    await expect(enviarAviso({ texto: 'x' }, f.env)).rejects.toThrow(/503/)
    s.modo.api = 'normal'
  })
  it('verifica la firma Ed25519 de las interacciones', () => {
    const cuerpo = JSON.stringify({ type: 2, id: '1', data: { name: 'hola' } })
    expect(verificarInteraccion(f.firmar(cuerpo), cuerpo, f.env)).toBe(true)
    expect(verificarInteraccion(new Headers(f.firmar(cuerpo)), cuerpo, f.env)).toBe(true)
    // otro cuerpo, otra marca de tiempo o firma de otra llave: no
    expect(verificarInteraccion(f.firmar(cuerpo), `${cuerpo} `, f.env)).toBe(false)
    expect(verificarInteraccion({ ...f.firmar(cuerpo), 'x-signature-timestamp': '1' }, cuerpo, f.env)).toBe(false)
    const otra = Buffer.from(generateKeyPairSync('ed25519').publicKey.export({ format: 'jwk' }).x!, 'base64url').toString('hex')
    expect(verificarInteraccion(f.firmar(cuerpo), cuerpo, { DISCORD_PUBLIC_KEY: otra })).toBe(false)
    expect(verificarInteraccion({ 'x-signature-ed25519': 'zz', 'x-signature-timestamp': '1' }, cuerpo, f.env)).toBe(false)
    expect(verificarInteraccion({}, cuerpo, f.env)).toBe(false)
    expect(() => verificarInteraccion({}, cuerpo, {})).toThrow(/DISCORD_PUBLIC_KEY/)
    expect(() => verificarInteraccion({}, cuerpo, { DISCORD_PUBLIC_KEY: 'abc' })).toThrow(/64/)
  })
  it('atiende la interacción: 401 sin firma, PONG al PING y la respuesta propia al resto', async () => {
    const responder = () => ({ type: 4, data: { content: 'Listo' } })
    const ping = JSON.stringify({ type: 1, id: '1' })
    expect(await atenderInteraccion(f.firmar(ping), ping, responder, f.env)).toEqual({ estado: 200, cuerpo: { type: 1 } })
    expect((await atenderInteraccion({}, ping, responder, f.env)).estado).toBe(401)
    const cmd = JSON.stringify({ type: 2, id: '2', data: { name: 'pedido' } })
    expect(await atenderInteraccion(f.firmar(cmd), cmd, responder, f.env)).toEqual({ estado: 200, cuerpo: { type: 4, data: { content: 'Listo' } } })
  })
})
