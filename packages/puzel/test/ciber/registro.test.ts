import { appendFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { anotarIntento, borrarParar, escribirActual, escribirJson, guardarFijas, guardarInforme, leerAtaque, leerFijas, leerIntentos, pararon, pedirParar, ultimoInforme } from '../../src/ciber/registro'
import type { Hallazgo, ResumenAtaque } from '../../src/ciber/tipos'

const dir = mkdtempSync(join(tmpdir(), 'puzel-ciber-registro-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

const ataque = (id: string): ResumenAtaque => ({
  id,
  plan: { id, creado: '2026-01-01T00:00:00.000Z', destino: 'copia', modelo: 'opencode/hy4-flash-free', agentes: 8, gastoUsd: 2, minutos: 30, autorizada: { cuando: '2026-01-01T00:00:00.000Z', version: 'abc' } },
  estado: 'corriendo',
  intentos: 10,
  frenados: 9,
  entraron: 1,
  transcurridoMin: 3,
  gastoUsdAprox: 0,
  limite: { gastoUsd: 2, minutos: 30 },
  agentes: [],
  hallazgos: [],
  sinProbar: 'saturar el sitio, engañar a personas y los servidores de tu proveedor',
  cuando: '2026-01-01T00:03:00.000Z',
})

describe('el registro de ataques', () => {
  it('escribe y lee actual.json, sin dejar temporales', () => {
    escribirActual(dir, ataque('a1b2'))
    const r = leerAtaque(dir)
    expect(r?.id).toBe('a1b2')
    expect(r?.plan.modelo).toBe('opencode/hy4-flash-free')
    expect(existsSync(join(dir, '.puzel', 'ataques', 'actual.json.tmp'))).toBe(false)
  })
  it('una línea por intento, y solo las que se entienden', () => {
    anotarIntento(dir, { t: '2026-01-01T00:00:01Z', agente: 'Permisos', metodo: 'GET', ruta: '/api/pedidos/1042', resultado: 'entro', detalle: '200' })
    anotarIntento(dir, { t: '2026-01-01T00:00:02Z', agente: 'Inyección', metodo: 'POST', ruta: '/api/buscar', resultado: 'frenado' })
    appendFileSync(join(dir, '.puzel', 'ataques', 'intentos.jsonl'), `${JSON.stringify({ t: 'x', agente: 'Cuentas', metodo: 'GET', ruta: '/y', resultado: 'cortado' })}\nbasura\n`)
    const is = leerIntentos(dir)
    expect(is).toHaveLength(3)
    expect(is[0]!.resultado).toBe('entro')
    expect(is.at(-1)!.resultado).toBe('cortado')
  })
  it('archiva el informe y el último gana', async () => {
    const nuevo = ataque('z9y8')
    guardarInforme(dir, { ...ataque('a1b2'), estado: 'termino' })
    await new Promise((ok) => setTimeout(ok, 15))
    guardarInforme(dir, nuevo)
    expect(ultimoInforme(dir)?.id).toBe('z9y8')
  })
  it('guarda las pruebas fijas y las lee', () => {
    const h: Hallazgo = { n: 1, severidad: 'alta', titulo: 'Se puede ver el pedido de otra persona', que: 'cambiando el número', evidencia: 'GET /api/pedidos/1042', estado: 'nuevo' }
    guardarFijas(dir, [h])
    expect(leerFijas(dir)).toEqual([h])
  })
  it('el pedido de parada se ve y se borra', () => {
    pedirParar(dir)
    expect(pararon(dir)).toBe(true)
    borrarParar(dir)
    expect(pararon(dir)).toBe(false)
  })
  it('no escribe fuera de la app', () => {
    expect(() => escribirJson(dir, '../fuera.json', {})).toThrow()
  })
})
