import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { direccionN8n, ejecucion, ejecuciones, flujos, llamarFlujo } from './modulo'

describe('adaptador n8n', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('llama al webhook de producción con los datos y la clave en su cabecera', async () => {
    const r = await llamarFlujo('pedido-nuevo', { pedido: 'pedido-12', total: 15990 }, {}, f.env)
    expect(r).toEqual({ message: 'Workflow was started' })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/webhook/pedido-nuevo')
    expect(ll.h['x-clave-tienda']).toBe(f.env.N8N_WEBHOOK_CLAVE)
    expect(f.estado.recibidos.at(-1)).toEqual({ ruta: 'pedido-nuevo', metodo: 'POST', datos: { pedido: 'pedido-12', total: 15990 } })
    await llamarFlujo('/pedido-nuevo', { pedido: 'pedido-13' }, { metodo: 'GET' }, f.env)
    expect(s.llamadas.at(-1)!.ruta).toBe('/webhook/pedido-nuevo?pedido=pedido-13')
  })
  it('el webhook de prueba solo responde mientras el editor escucha', async () => {
    await expect(llamarFlujo('lo-que-sea', {}, { prueba: true }, f.env)).rejects.toThrow(/Listen for Test Event/)
    f.estado.escuchandoPrueba = true
    await llamarFlujo('lo-que-sea', { a: 1 }, { prueba: true }, f.env)
    expect(s.llamadas.at(-1)!.ruta).toBe('/webhook-test/lo-que-sea')
  })
  it('explica los errores de n8n sin mostrar la clave', async () => {
    await expect(llamarFlujo('no-publicado', {}, {}, f.env)).rejects.toThrow(/publica el flujo/)
    const e = await llamarFlujo('pedido-nuevo', {}, {}, { ...f.env, N8N_WEBHOOK_CLAVE: 'otra-clave' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó la llamada/)
    expect(String(e)).not.toContain('otra-clave')
    s.modo.webhook = 'falla'
    await expect(llamarFlujo('pedido-nuevo', {}, {}, f.env)).rejects.toThrow(/503/)
    s.modo.webhook = 'normal'
  })
  it('valida la dirección y la ruta antes de llamar', async () => {
    expect(direccionN8n({ N8N_URL: 'https://tienda.app.n8n.cloud/' })).toBe('https://tienda.app.n8n.cloud')
    expect(direccionN8n({ N8N_URL: 'http://localhost:5678' })).toBe('http://localhost:5678')
    for (const mala of ['http://tienda.example.com', 'https://yo:clave@tienda.example.com', 'https://tienda.example.com/?x=1', 'ftp://x', 'no es url']) expect(() => direccionN8n({ N8N_URL: mala }), mala).toThrow(/N8N_URL/)
    expect(() => direccionN8n({})).toThrow(/falta N8N_URL/)
    const antes = s.llamadas.length
    await expect(llamarFlujo('../api/v1/workflows', {}, {}, f.env)).rejects.toThrow(/ruta del webhook/)
    await expect(llamarFlujo('con espacio', {}, {}, f.env)).rejects.toThrow(/ruta del webhook/)
    await expect(llamarFlujo('x', [] as unknown as Record<string, unknown>, {}, f.env)).rejects.toThrow(/objeto/)
    expect(s.llamadas.length).toBe(antes)
  })
  it('API pública: flujos y ejecuciones con X-N8N-API-KEY', async () => {
    expect(await flujos({}, f.env)).toEqual({ flujos: [{ id: 'Ab12Cd34Ef56Gh78', nombre: 'Pedido nuevo: avisar y anotar', publicado: true }, { id: 'Zx98Yw76Vu54Ts32', nombre: 'Borrador', publicado: false }], siguiente: null })
    expect(s.llamadas.at(-1)!.h['x-n8n-api-key']).toBe(f.env.N8N_API_KEY)
    expect((await flujos({ soloPublicados: true, limite: 999 }, f.env)).flujos).toHaveLength(1)
    expect(s.llamadas.at(-1)!.ruta).toBe('/api/v1/workflows?active=true&limit=250')
    const fallidas = await ejecuciones({ estado: 'error' }, f.env)
    expect(fallidas.ejecuciones).toEqual([{ id: '1002', flujo: 'Ab12Cd34Ef56Gh78', estado: 'error', modo: 'webhook', inicio: '2026-12-21T11:00:00.000Z', fin: '2026-12-21T11:00:02.000Z' }])
    expect((await ejecucion(1001, f.env)).estado).toBe('success')
    await expect(ejecucion('1/../../workflows', f.env)).rejects.toThrow(/número/)
    await expect(ejecuciones({ estado: 'rota' as never }, f.env)).rejects.toThrow(/estado/)
  })
  it('API sin clave o con clave que no sirve', async () => {
    await expect(flujos({}, { N8N_URL: f.env.N8N_URL })).rejects.toThrow(/N8N_API_KEY/)
    await expect(flujos({}, { ...f.env, N8N_API_KEY: 'otra' })).rejects.toThrow(/no reconoce la clave/)
  })
})
