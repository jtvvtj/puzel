import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { modelos, preguntarIA } from './modulo'

describe('adaptador Groq', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('lista los modelos', async () => {
    expect(await modelos(f.env)).toEqual(['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b'])
  })
  it('sin modelo elegido usa openai/gpt-oss-20b, con la clave en la cabecera', async () => {
    const r = await preguntarIA('Hola', {}, f.env)
    expect(r).toEqual({ texto: 'Respuesta de prueba a: Hola', modelo: 'openai/gpt-oss-20b' })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/openai/v1/chat/completions')
    expect(ll.h.authorization).toBe(`Bearer ${f.env.GROQ_API_KEY}`)
    expect(f.estado.preguntas.at(-1)!.messages).toEqual([{ role: 'user', content: 'Hola' }])
  })
  it('elige el modelo de GROQ_MODELO y limita los tokens', async () => {
    const r = await preguntarIA('x', { maxTokens: 999_999 }, { ...f.env, GROQ_MODELO: 'qwen/qwen3.8-27b' })
    expect(r.modelo).toBe('qwen/qwen3.8-27b')
    expect(f.estado.preguntas.at(-1)!.max_completion_tokens).toBe(32_000)
    await expect(preguntarIA('x', { modelo: 'modelo con espacios' }, f.env)).rejects.toThrow(/no es válido/)
  })
  it('al pasarse del límite gratis lo explica y avisa que no se abren otras cuentas', async () => {
    f.estado.limite = true
    await expect(preguntarIA('x', {}, f.env)).rejects.toThrow(/100 al día.*No abras otra cuenta/)
    f.estado.limite = false
  })
  it('un 429 de verdad dice cuántos segundos esperar (retry-after)', async () => {
    const srv = createServer((_q, res) => res.writeHead(429, { 'retry-after': '7', 'content-type': 'application/json' }).end('{"error":{"message":"limit"}}'))
    await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r))
    try {
      const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`
      await expect(preguntarIA('x', {}, { GROQ_API_KEY: 'k', GROQ_URL: url })).rejects.toThrow(/unos 7 segundos/)
    } finally {
      srv.close()
    }
  })
  it('clave que falta o que no sirve, sin mostrar la clave', async () => {
    await expect(preguntarIA('x', {}, {})).rejects.toThrow(/GROQ_API_KEY/)
    const e = await preguntarIA('x', {}, { ...f.env, GROQ_API_KEY: 'clave-secreta-mala' }).catch((x: Error) => x)
    expect((e as Error).message).toMatch(/no reconoce la clave/)
    expect((e as Error).message).not.toContain('clave-secreta-mala')
    await expect(preguntarIA('  ', {}, f.env)).rejects.toThrow(/vacía/)
  })
})
