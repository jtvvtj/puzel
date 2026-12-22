import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { buscarCep, buscarPorDireccion, direccionViacep, limpiarCep, olvidarCeps } from './modulo'

describe('adaptador ViaCEP', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('completa la dirección desde el CEP (con o sin guion)', async () => {
    expect(await buscarCep('01001-000', f.env)).toEqual({ cep: '01001-000', calle: 'Praça da Sé', complemento: 'lado ímpar', barrio: 'Sé', ciudad: 'São Paulo', uf: 'SP', estado: 'São Paulo', ibge: '3550308', ddd: '11' })
    expect(s.llamadas.at(-1)!.ruta).toBe('/ws/01001000/json/')
  })
  it('un CEP que no existe devuelve null', async () => {
    expect(await buscarCep('99999999', f.env)).toBeNull()
  })
  it('busca por estado, ciudad y calle', async () => {
    const r = await buscarPorDireccion('rs', 'Porto Alegre', 'Domingos', f.env)
    expect(r.map((d) => d.cep)).toEqual(['91420-270', '91040-000'])
    expect(s.llamadas.at(-1)!.ruta).toBe('/ws/RS/Porto%20Alegre/Domingos/json/')
  })
  it('valida antes de llamar (8 números, sigla de estado, 3 letras, sin barras)', async () => {
    const n = s.llamadas.length
    expect(() => limpiarCep('950100100')).toThrow(/8 números/)
    await expect(buscarCep('95010A10', f.env)).rejects.toThrow(/8 números/)
    await expect(buscarPorDireccion('XX', 'Porto Alegre', 'Rua', f.env)).rejects.toThrow(/sigla/)
    await expect(buscarPorDireccion('RS', 'PA', 'Domingos', f.env)).rejects.toThrow(/3 letras/)
    await expect(buscarPorDireccion('RS', 'Porto Alegre', '../x', f.env)).rejects.toThrow(/3 letras/)
    expect(s.llamadas.length).toBe(n)
  })
  it('recuerda lo ya buscado para no consultar masivamente', async () => {
    olvidarCeps()
    const env = { ...f.env, VIACEP_CACHE_MINUTOS: '5' }
    const n = s.llamadas.length
    await buscarCep('01001000', env)
    await buscarCep('01001-000', env)
    expect(s.llamadas.length).toBe(n + 1)
    await expect(buscarCep('01001000', { ...env, VIACEP_CACHE_MINUTOS: 'mucho' })).rejects.toThrow(/minutos/)
    olvidarCeps()
  })
  it('seguridad: la dirección de prueba solo puede ser este computador', () => {
    expect(direccionViacep({ VIACEP_URL: 'https://otro.example' })).toBe('https://viacep.com.br')
    expect(direccionViacep({ VIACEP_URL: 'http://localhost:9' })).toBe('http://localhost:9')
  })
  it('errores del servicio en español', async () => {
    s.modo.ws = 'falla'
    await expect(buscarCep('01001000', f.env)).rejects.toThrow(/503/)
    s.modo.ws = 'basura'
    await expect(buscarCep('01001000', f.env)).rejects.toThrow(/no respondió bien/)
    s.modo.ws = 'normal'
  })
})
