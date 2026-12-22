import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { puedeEncerrar } from '../src/comprobar/arnes'
import { paqueteQueFalta, paquetesSinInstalar } from '../src/paquetes-app'
import { Aviso, Taller } from '../src/taller'

const tmp = mkdtempSync(join(tmpdir(), 'puzel-paquetes-'))
afterAll(() => rmSync(tmp, { recursive: true, force: true }))

// lo que dijo Node en la app de la persona (la vista previa de «Así va quedando»)
const DIJO = `node:internal/modules/package_json_reader:316
  throw new ERR_MODULE_NOT_FOUND(packageName, fileURLToPath(base), null);
        ^

Error [ERR_MODULE_NOT_FOUND]: Cannot find package '@hono/node-server' imported from /home/x/app/servidor/base/app.ts
    at Object.getPackageJSONURL (node:internal/modules/package_json_reader:316:9)`

describe('las piezas de la app', () => {
  it('sabe cuál le faltó a Node al arrancar', () => {
    expect(paqueteQueFalta(DIJO)).toBe('@hono/node-server')
    expect(paqueteQueFalta("Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'hono' imported from ./servidor/index.ts")).toBe('hono')
    expect(paqueteQueFalta("Cannot find module '@hono/node-server/serve-static'")).toBe('@hono/node-server')
    // un archivo propio que falta no es una pieza
    expect(paqueteQueFalta("Cannot find module '/home/x/app/servidor/rutas.ts'")).toBeNull()
    expect(paqueteQueFalta("Cannot find module './rutas.ts'")).toBeNull()
    expect(paqueteQueFalta('EADDRINUSE')).toBeNull()
  })
  it('ve las que package.json nombra y no están instaladas', () => {
    const d = join(tmp, 'lista')
    mkdirSync(join(d, 'node_modules', 'hono'), { recursive: true })
    writeFileSync(join(d, 'node_modules', 'hono', 'package.json'), '{}')
    writeFileSync(join(d, 'package.json'), JSON.stringify({ dependencies: { '@hono/node-server': '^2.1.13', hono: '^5.0.3' }, devDependencies: { vite: '^8.0.0', '../malo': '1.0.0' } }))
    expect(paquetesSinInstalar(d)).toEqual(['@hono/node-server', 'vite'])
  })
})

/** Una app con servidor como las de Puzel, con una pieza propia («pieza-de-prueba») que el servidor importa. */
function app(raiz: string, id: string, o: { nombrada?: boolean; lock?: 'sano' | 'raro' | 'sin' } = {}) {
  const { nombrada = true, lock = 'sano' } = o
  const d = join(raiz, id)
  mkdirSync(join(d, '.puzel'), { recursive: true })
  mkdirSync(join(d, 'dist'), { recursive: true })
  mkdirSync(join(raiz, '.puzel'), { recursive: true })
  writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ id, nombre: id, creado: '2026-12-20T00:00:00.000Z' }))
  writeFileSync(join(raiz, '.puzel', `${id}.json`), JSON.stringify({ id, nombre: id, tipo: 'otra', agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free', creado: '2026-12-20T00:00:00.000Z', fase: 'lista', paso: 4, ahora: '', error: '', reglas: null, costo: 0, tokens: 0, cambios: [], hecha: true, aMedias: '', lento: false }))
  const deps = nombrada ? { 'pieza-de-prueba': '1.0.0' } : {}
  writeFileSync(join(d, 'package.json'), JSON.stringify({ name: id, type: 'module', scripts: { start: 'node servidor.js' }, dependencies: deps }))
  const resuelto = lock === 'raro' ? 'git+https://ejemplo.cl/pieza.git' : 'https://registry.npmjs.org/pieza-de-prueba/-/pieza-de-prueba-1.0.0.tgz'
  if (lock !== 'sin') writeFileSync(join(d, 'package-lock.json'), JSON.stringify({ name: id, lockfileVersion: 3, requires: true, packages: { '': { name: id, dependencies: deps }, 'node_modules/pieza-de-prueba': { version: '1.0.0', resolved: resuelto, integrity: 'sha512-AAAA' } } }))
  writeFileSync(join(d, 'servidor.js'), `import { saludo } from 'pieza-de-prueba'
import { createServer } from 'node:http'
createServer((q, r) => r.end(q.url === '/api/salud' ? 'ok' : saludo)).listen(process.env.PORT, '127.0.0.1')`)
  return d
}
/** Instalar de verdad pide internet: aquí la instalación deja la pieza como lo haría npm ci. */
class TallerDePrueba extends Taller {
  instaladas = 0
  protected override async instalarPaquetes(d: string) {
    this.instaladas++
    const p = join(d, 'node_modules', 'pieza-de-prueba')
    mkdirSync(p, { recursive: true })
    writeFileSync(join(p, 'package.json'), JSON.stringify({ name: 'pieza-de-prueba', version: '1.0.0', type: 'module', exports: './index.js' }))
    writeFileSync(join(p, 'index.js'), "export const saludo = 'hola desde la pieza'")
    return { codigo: 0, salida: '' }
  }
}
const aviso = async (p: Promise<unknown>) => {
  const e = await p.then(() => null, (x: unknown) => x)
  expect(e).toBeInstanceOf(Aviso)
  return e as Aviso
}

describe.skipIf(!puedeEncerrar())('encender una app que llegó sin sus paquetes', () => {
  it('instala lo que package.json nombra antes de «npm start», y la app abre', async () => {
    const raiz = join(tmp, 'sin-paquetes')
    app(raiz, 'tienda')
    const t = new TallerDePrueba(raiz)
    try {
      const v = await t.abrir('tienda')
      expect(t.instaladas).toBe(1)
      expect(await (await fetch(v.vista!.url)).text()).toBe('hola desde la pieza')
    } finally {
      await t.cerrarTodo()
    }
  }, 40_000)

  it('si el servidor usa una pieza que la lista no nombra, lo dice en simple y deja la pila en el detalle', async () => {
    const raiz = join(tmp, 'sin-nombrar')
    app(raiz, 'tienda', { nombrada: false })
    const t = new TallerDePrueba(raiz)
    try {
      const e = await aviso(t.abrir('tienda'))
      expect(t.instaladas).toBe(0)
      expect(e.message).toContain('pieza-de-prueba')
      expect(e.message).toContain('package.json')
      expect(e.message).not.toMatch(/ERR_MODULE_NOT_FOUND|throw new|npm start/)
      expect(e.detalle).toContain('ERR_MODULE_NOT_FOUND')
    } finally {
      await t.cerrarTodo()
    }
  }, 40_000)

  it('no instala de un lugar que no conoce ni sin package-lock.json: lo dice en simple', async () => {
    for (const lock of ['raro', 'sin'] as const) {
      const raiz = join(tmp, `lock-${lock}`)
      app(raiz, 'tienda', { lock })
      const t = new TallerDePrueba(raiz)
      try {
        const e = await aviso(t.abrir('tienda'))
        expect(t.instaladas).toBe(0)
        expect(e.message).toContain('pieza-de-prueba')
        expect(e.message).not.toMatch(/ERR_|npm start/)
      } finally {
        await t.cerrarTodo()
      }
    }
  }, 40_000)
})
