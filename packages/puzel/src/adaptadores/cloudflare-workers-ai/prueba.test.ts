import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { preguntarIA } from './modulo'

describe('adaptador Cloudflare Workers AI', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('pregunta con la cuenta en la dirección, el token en la cabecera y el modelo por defecto', async () => {
    const r = await preguntarIA('Hola', {}, f.env)
    expect(r).toEqual({ texto: 'Respuesta de prueba a: Hola', modelo: '@cf/meta/llama-3.1-8b-instruct' })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe(`/client/v4/accounts/${f.env.CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`)
    expect(ll.h.authorization).toBe(`Bearer ${f.env.CLOUDFLARE_API_TOKEN}`)
    expect((await preguntarIA('x', {}, { ...f.env, CLOUDFLARE_MODELO: '@cf/otro/modelo-de-prueba' })).modelo).toBe('@cf/otro/modelo-de-prueba')
  })
  it('valida la cuenta y el modelo antes de llamar', async () => {
    const antes = s.llamadas.length
    await expect(preguntarIA('x', {}, { ...f.env, CLOUDFLARE_ACCOUNT_ID: '../otra/ruta' })).rejects.toThrow(/no parece válido/)
    await expect(preguntarIA('x', { modelo: 'llama' }, f.env)).rejects.toThrow(/empieza con @cf\//)
    expect(s.llamadas.length).toBe(antes)
  })
  it('se acaban las neuronas del día (3036): explica cuándo vuelven y que no se abren otras cuentas', async () => {
    f.estado.sinNeuronas = true
    await expect(preguntarIA('x', {}, f.env)).rejects.toThrow(/10\.000 neuronas.*00:00 UTC.*No abras otra cuenta/)
    f.estado.sinNeuronas = false
  })
  it('sin capacidad (3040): pide reintentar', async () => {
    f.estado.lleno = true
    await expect(preguntarIA('x', {}, f.env)).rejects.toThrow(/vuelve a intentar/)
    f.estado.lleno = false
  })
  it('claves que faltan o token que no sirve, sin mostrar el token', async () => {
    await expect(preguntarIA('x', {}, {})).rejects.toThrow(/CLOUDFLARE_ACCOUNT_ID/)
    await expect(preguntarIA('x', {}, { CLOUDFLARE_ACCOUNT_ID: 'abc' })).rejects.toThrow(/CLOUDFLARE_API_TOKEN/)
    const e = (await preguntarIA('x', {}, { ...f.env, CLOUDFLARE_API_TOKEN: 'token-secreto-malo' }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/no acepta el token/)
    expect(e.message).not.toContain('token-secreto-malo')
    await expect(preguntarIA('\n', {}, f.env)).rejects.toThrow(/vacía/)
  })
})
