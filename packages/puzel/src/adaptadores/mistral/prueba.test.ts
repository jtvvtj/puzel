import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { modelos, preguntarIA } from './modulo'

describe('adaptador Mistral', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('lista los modelos', async () => {
    expect(await modelos(f.env)).toEqual(['mistral-large-latest', 'mistral-de-prueba'])
  })
  it('pregunta con el modelo por defecto y la clave en la cabecera', async () => {
    const r = await preguntarIA('Hola', {}, f.env)
    expect(r).toEqual({ texto: 'Respuesta de prueba a: Hola', modelo: 'mistral-large-latest' })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/v1/chat/completions')
    expect(ll.h.authorization).toBe(`Bearer ${f.env.MISTRAL_API_KEY}`)
    expect((await preguntarIA('x', { maxTokens: 50 }, { ...f.env, MISTRAL_MODELO: 'mistral-de-prueba' })).modelo).toBe('mistral-de-prueba')
    expect(f.estado.preguntas.at(-1)!.max_tokens).toBe(50)
  })
  it('una cuenta sin API pagada (402, código 2314) lo explica en simple', async () => {
    f.estado.sinPago = true
    await expect(preguntarIA('x', {}, f.env)).rejects.toThrow(/modo gratis no la incluye/)
    f.estado.sinPago = false
  })
  it('al pasarse del límite lo explica y avisa que no se abren otras cuentas', async () => {
    f.estado.limite = true
    await expect(preguntarIA('x', {}, f.env)).rejects.toThrow(/límite.*No abras otra cuenta/)
    f.estado.limite = false
  })
  it('clave que falta o que no sirve, sin mostrar la clave', async () => {
    await expect(preguntarIA('x', {}, {})).rejects.toThrow(/MISTRAL_API_KEY/)
    const e = (await preguntarIA('x', {}, { ...f.env, MISTRAL_API_KEY: 'clave-secreta-mala' }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/no reconoce la clave/)
    expect(e.message).not.toContain('clave-secreta-mala')
    await expect(preguntarIA([], {}, f.env)).rejects.toThrow(/vacía/)
  })
})
