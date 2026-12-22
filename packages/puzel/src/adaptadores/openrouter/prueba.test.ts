import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { modelosGratis, preguntarIA } from './modulo'

describe('adaptador OpenRouter', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('lista solo los modelos gratis', async () => {
    expect(await modelosGratis(f.env)).toEqual(['meta-llama/modelo-de-prueba:free', 'mistralai/otro-de-prueba:free'])
  })
  it('sin modelo elegido usa el primero gratis, con la clave en la cabecera', async () => {
    const r = await preguntarIA('Hola', {}, f.env)
    expect(r).toEqual({ texto: 'Respuesta de prueba a: Hola', modelo: 'meta-llama/modelo-de-prueba:free' })
    expect(s.llamadas.at(-1)!.h.authorization).toBe(`Bearer ${f.env.OPENROUTER_API_KEY}`)
    expect(f.estado.preguntas.at(-1)!.messages).toEqual([{ role: 'user', content: 'Hola' }])
  })
  it('no usa un modelo que cobra salvo que se permita', async () => {
    await expect(preguntarIA('x', { modelo: 'openai/modelo-que-cobra' }, f.env)).rejects.toThrow(/no es gratis/)
    expect((await preguntarIA('x', { modelo: 'openai/modelo-que-cobra' }, { ...f.env, OPENROUTER_PERMITIR_PAGO: 'si' })).modelo).toBe('openai/modelo-que-cobra')
  })
  it('al pasarse del límite gratis lo explica y avisa que no se abren otras cuentas', async () => {
    f.estado.limite = true
    await expect(preguntarIA('x', { modelo: 'mistralai/otro-de-prueba:free' }, f.env)).rejects.toThrow(/50 al día.*No abras otra cuenta/)
    f.estado.limite = false
  })
  it('clave que falta o que no sirve', async () => {
    await expect(preguntarIA('x', {}, {})).rejects.toThrow(/OPENROUTER_API_KEY/)
    await expect(preguntarIA('x', { modelo: 'a:free' }, { ...f.env, OPENROUTER_API_KEY: 'otra' })).rejects.toThrow(/no reconoce la clave/)
    await expect(preguntarIA('  ', {}, f.env)).rejects.toThrow(/vacía/)
  })
})
