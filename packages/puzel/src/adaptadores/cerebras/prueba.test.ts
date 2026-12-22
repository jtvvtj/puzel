import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { modelos, preguntarIA } from './modulo'

describe('adaptador Cerebras', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('lista los modelos', async () => {
    expect(await modelos(f.env)).toEqual(['qwen-3.8-27b', 'gpt-oss-120b', 'inkling-2-small'])
  })
  it('pregunta con qwen-3.8-27b, la clave en la cabecera y 1.024 tokens de respuesta (para no gatillar el 429 antes de tiempo)', async () => {
    const r = await preguntarIA('Hola', {}, f.env)
    expect(r).toEqual({ texto: 'Respuesta de prueba a: Hola', modelo: 'qwen-3.8-27b' })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/v1/chat/completions')
    expect(ll.h.authorization).toBe(`Bearer ${f.env.CEREBRAS_API_KEY}`)
    expect(f.estado.preguntas.at(-1)!.max_completion_tokens).toBe(1024)
    expect((await preguntarIA('x', { maxTokens: 0.5 }, { ...f.env, CEREBRAS_MODELO: 'gpt-oss-120b' })).modelo).toBe('gpt-oss-120b')
    expect(f.estado.preguntas.at(-1)!.max_completion_tokens).toBe(1)
  })
  it('al pasarse del límite lo explica y avisa que no se abren otras cuentas', async () => {
    f.estado.limite = true
    await expect(preguntarIA('x', {}, f.env)).rejects.toThrow(/límite de tu cuenta.*No abras otra cuenta/)
    f.estado.limite = false
  })
  it('clave que falta o que no sirve, sin mostrar la clave', async () => {
    await expect(preguntarIA('x', {}, {})).rejects.toThrow(/CEREBRAS_API_KEY/)
    const e = (await preguntarIA('x', {}, { ...f.env, CEREBRAS_API_KEY: 'clave-secreta-mala' }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/no reconoce la clave/)
    expect(e.message).not.toContain('clave-secreta-mala')
    await expect(preguntarIA('', {}, f.env)).rejects.toThrow(/vacía/)
  })
})
