import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { servirTaller, Taller } from '../../src/taller'
import { updateEstado } from '../../src/estado'

const raiz = mkdtempSync(join(tmpdir(), 'puzel-ciber-rutas-'))
afterAll(() => rmSync(raiz, { recursive: true, force: true }))

// una app mínima del taller (sin IA detrás: para las rutas alcanza)
mkdirSync(join(raiz, 'myapp', '.puzel'), { recursive: true })
writeFileSync(join(raiz, 'myapp', '.puzel', 'taller.json'), JSON.stringify({ id: 'myapp', nombre: 'Mi tienda', creado: new Date().toISOString(), tipo: 'tienda', fase: 'lista', agente: 'opencode', modelo: 'opencode/hy4-flash-free' }))
updateEstado(join(raiz, 'myapp'), (e) => void (e.pedidos = ['una tienda con carrito, cuentas, pagos y base de datos']))

// lo que OpenCode habría bajado: sin eso no se sabe a qué servidor va el modelo y no se lanza
mkdirSync(join(raiz, 'cache', 'opencode'), { recursive: true })
writeFileSync(join(raiz, 'cache', 'opencode', 'models.json'), JSON.stringify({ opencode: { api: 'https://opencode.ai/inference/openai/v1', models: { 'hy4-flash-free': {} } } }))
vi.stubEnv('XDG_CACHE_HOME', join(raiz, 'cache'))

const t = new Taller(raiz, ['node', 'x', 'mcp'])
let url = ''
let llave = ''

const pedir = async (ruta: string, cuerpo?: object): Promise<{ s: number; j: any }> => {
  const r = await fetch(url + ruta, { method: cuerpo ? 'POST' : 'GET', headers: { 'x-puzel-llave': llave, 'content-type': 'application/json' }, body: cuerpo && JSON.stringify(cuerpo) })
  return { s: r.status, j: r.json ? await r.json() : null }
}

describe('las rutas de ciberseguridad del taller', () => {
  it('arranca el taller', async () => {
    const x = await servirTaller(t)
    url = x.url
    llave = x.llave
    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
  })

  it('GET ciber/ataque y ciber/informe sin ataque: null', async () => {
    expect(await pedir('/apps/myapp/ciber/ataque')).toEqual({ j: { ataque: null }, s: 200 })
    expect((await pedir('/apps/myapp/ciber/informe')).j).toBeNull()
  })

  it('GET ciber/reglas: el resumen de una tienda', async () => {
    const r = await pedir('/apps/myapp/ciber/reglas')
    expect(r.s).toBe(200)
    expect(r.j.tipo).toBe('tienda')
    expect(r.j.nombreTipo).toBe('una tienda')
    expect(r.j.grupos).toHaveLength(7)
    expect(r.j.total).toBeGreaterThan(0)
  })

  it('sin autorización (mia) no ataca', async () => {
    const r = await pedir('/apps/myapp/ciber/atacar', { destino: 'copia', mia: false })
    expect(r.s).toBe(400)
    expect(r.j.error).toContain('solo ataca apps tuyas')
  })

  it('con autorización lanza en segundo plano y responde ya; sin app que arrancar queda sin_ia', async () => {
    const r = await pedir('/apps/myapp/ciber/atacar', { destino: 'copia', mia: true, agentes: 1, gastoUsd: 1, minutos: 1, modelo: 'opencode/hy4-flash-free' })
    expect(r.s).toBe(200)
    expect(['preparando', 'corriendo', 'sin_ia']).toContain(r.j.ataque?.estado)
    // el enjambre corre en segundo plano: la copia no tiene app que arranque → sin_ia
    for (let i = 0; i < 40; i++) {
      const a = (await pedir('/apps/myapp/ciber/ataque')).j.ataque
      if (a?.estado === 'sin_ia') return expect(t.vivo).toBeNull()
      await new Promise((ok) => setTimeout(ok, 500))
    }
    throw new Error('el ataque no quedó sin_ia')
  }, 60_000)

  it('un modelo que no se sabe a qué servidor va: 400 con el motivo, y no parte nada', async () => {
    const r = await pedir('/apps/myapp/ciber/atacar', { destino: 'copia', mia: true, modelo: 'opencode-go/no-existe' })
    expect(r.s).toBe(400)
    expect(r.j.error).toContain('Ábrelo una vez')
    expect(t.vivo).toBeNull()
  })

  it('dos ataques a la vez no: ya corre', async () => {
    // un ataque colgado a mano (como si estuviera corriendo otro)
    t.vivo = { id: 'colgado', parar: () => {}, hecho: new Promise(() => {}) }
    const r = await pedir('/apps/myapp/ciber/atacar', { destino: 'copia', mia: true })
    expect(r.s).toBe(400)
    expect(r.j.error).toContain('Ya hay un ataque')
    t.vivo = null
  })

  it('repetir sin hallazgos lo dice amable', async () => {
    const r = await pedir('/apps/myapp/ciber/repetir', {})
    expect(r.s).toBe(200)
    expect(JSON.stringify(r.j)).toContain('No hay hallazgos')
  })

  it('arreglar un hallazgo que no existe: 400', async () => {
    const r = await pedir('/apps/myapp/ciber/arreglar', { hallazgo: 99 })
    expect(r.s).toBe(400)
    expect(r.j.error).toContain('No encuentro ese hallazgo')
  })

  it('publicar frena si una prueba fija volvió a entrar', async () => {
    updateEstado(join(raiz, 'myapp'), (e) => void (e.ataquesFijos = { 1: { estado: 'falta', detalle: 'volvió a entrar (GET /api/pedidos/1042)', version: 'x', cumplio: false } }))
    const r = await pedir('/apps/myapp/publicar')
    expect(r.s).toBe(200)
    expect(r.j.avisos.some((a: string) => a.includes('no publiques todavía'))).toBe(true)
  })
})
