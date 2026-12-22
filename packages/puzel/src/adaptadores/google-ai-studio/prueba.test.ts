import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { modelos, preguntarIA } from './modulo'

describe('adaptador Google AI Studio (Gemini)', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('lista los modelos sin el prefijo models/', async () => {
    expect(await modelos(f.env)).toEqual(['gemini-helium', 'gemini-3.5-flash-lite'])
  })
  it('pregunta por la entrada compatible con OpenAI, con la clave en la cabecera', async () => {
    const r = await preguntarIA([{ role: 'system', content: 'Responde corto.' }, { role: 'user', content: 'Hola' }], {}, f.env)
    expect(r).toEqual({ texto: 'Respuesta de prueba a: Hola', modelo: 'gemini-helium' })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/v1beta/openai/chat/completions')
    expect(ll.h.authorization).toBe(`Bearer ${f.env.GEMINI_API_KEY}`)
    expect((await preguntarIA('x', {}, { ...f.env, GEMINI_MODELO: 'gemini-3.5-flash-lite' })).modelo).toBe('gemini-3.5-flash-lite')
  })
  it('al pasarse del límite gratis (RESOURCE_EXHAUSTED) lo explica y avisa que no se abren otros proyectos', async () => {
    f.estado.limite = true
    await expect(preguntarIA('x', {}, f.env)).rejects.toThrow(/límite gratis.*medianoche de California.*No abras otros proyectos/)
    f.estado.limite = false
  })
  it('clave que falta o que no sirve, sin mostrar la clave', async () => {
    await expect(preguntarIA('x', {}, {})).rejects.toThrow(/GEMINI_API_KEY/)
    const e = (await preguntarIA('x', {}, { ...f.env, GEMINI_API_KEY: 'clave-secreta-mala' }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/no reconoce la clave/)
    expect(e.message).not.toContain('clave-secreta-mala')
    await expect(preguntarIA(' ', {}, f.env)).rejects.toThrow(/vacía/)
  })
})
