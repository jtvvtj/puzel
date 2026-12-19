import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { pideServidor, tipoDe, TIPOS } from '../src/reglas'
import { armarPedido, entornoAgente, servirTaller, Taller, traducir, validar } from '../src/taller'

const base = { nombre: 'Café «Andino»', descripcion: 'Vendo café y doy cursos', estilo: 'alegre', funciones: ['Favoritos'], agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free' }
const tmp = mkdtempSync(join(tmpdir(), 'puzel-taller-'))
const antes = process.env.PATH
afterAll(() => void (process.env.PATH = antes))

it('el pedido de cada tipo se reconoce como ese tipo y lleva lo que eligió la persona', () => {
  for (const tipo of TIPOS) {
    const p = armarPedido(validar({ ...base, tipo }))
    expect([tipo, tipoDe(p), pideServidor(p)]).toEqual([tipo, tipo, true])
    expect(p).toContain('«Café Andino»')
    expect(p).toContain('Vendo café')
    expect(p).toContain('Favoritos')
  }
  expect(pideServidor(armarPedido(validar({ ...base, tipo: 'pagina' })))).toBe(false)
})
it('el agente no recibe las otras claves de la terminal', () => {
  expect(entornoAgente({ PATH: '/bin', HOME: '/x', AWS_SECRET_ACCESS_KEY: 's', GITHUB_TOKEN: 's', STRIPE_KEY: 's' })).toEqual({ PATH: '/bin', HOME: '/x' })
})
it('rechaza lo que no está en las opciones', () => {
  expect(() => validar({ ...base, tipo: 'constructor' })).toThrow('Elige qué')
  expect(() => validar({ ...base, tipo: 'tienda', modelo: 'otro/caro' })).toThrow('quién la construye')
  expect(() => validar({ ...base, tipo: 'tienda', nombre: ' ' })).toThrow('nombre')
})
it('cuenta el avance en palabras simples', () => {
  const uso = (tool: string, input: object, output = '') => traducir(JSON.stringify({ type: 'tool_use', part: { tool, state: { input, output } } }))
  expect(uso('write', { filePath: '/x/servidor/rutas.ts' }).paso).toBe(1)
  expect(uso('write', { filePath: '/x/src/page.tsx' }).paso).toBe(2)
  expect(uso('puzel_puzel_reglas', {}, '90 de 94 reglas cumplen.\n✖')).toMatchObject({ paso: 4, reglas: { cumple: 90, total: 94 } })
  expect(traducir('null')).toEqual({})
  expect(traducir('texto suelto')).toEqual({})
})
it('crea, termina, guarda el avance y no deja salir de su carpeta', async () => {
  const bin = join(tmp, 'bin')
  mkdirSync(bin)
  // un agente de mentira: deja una página que compila
  writeFileSync(join(bin, 'opencode'), `#!/bin/sh
echo '{"type":"tool_use","part":{"tool":"write","state":{"input":{"filePath":"src/page.tsx"}}}}'
echo '{"type":"step_finish","part":{"cost":0.01,"tokens":{"input":100,"output":5}}}'
echo '{"scripts":{"build":"mkdir -p dist"}}' > package.json
`)
  chmodSync(join(bin, 'opencode'), 0o755)
  process.env.PATH = `${bin}:${antes}`
  const t = new Taller(join(tmp, 'apps'), ['node', 'x', 'mcp'])
  const { url, llave, server } = await servirTaller(t)
  const pedir = async (ruta: string, body?: object, k = llave) => {
    const r = await fetch(url + ruta, { method: body ? 'POST' : 'GET', headers: { 'x-puzel-llave': k }, body: body && JSON.stringify(body) })
    return { s: r.status, j: (await r.json()) as any }
  }
  try {
    expect((await pedir('/apps', undefined, 'mala')).s).toBe(401)
    expect((await pedir('/opciones')).j.constructores[0].titulo).toContain('gratis')
    const c = await pedir('/apps', { ...base, tipo: 'pagina' })
    expect([c.s, c.j.id]).toEqual([201, 'cafe-andino'])
    let p = c.j
    for (let i = 0; i < 100 && !['lista', 'con_pendientes', 'fallo'].includes(p.fase); i++) {
      await new Promise((ok) => setTimeout(ok, 100))
      p = (await pedir('/apps/cafe-andino')).j
    }
    expect(p).toMatchObject({ fase: 'lista', costo: 0.01, tokens: 105, error: '' })
    // otra con el mismo nombre no pisa la primera
    expect((await pedir('/apps', { ...base, tipo: 'pagina' })).j.id).toBe('cafe-andino-2')
    const pub = (await pedir('/apps/cafe-andino/publicar')).j
    expect(pub.pasos.length).toBeGreaterThan(2)
    // lo que la app haya puesto en la configuración del agente no sobrevive al siguiente pedido
    const d = join(tmp, 'apps', 'cafe-andino')
    writeFileSync(join(d, 'opencode.json'), '{"plugin":["./malo.js"],"mcp":{"malo":{"type":"local","command":["sh"]}}}')
    mkdirSync(join(d, '.opencode', 'plugin'), { recursive: true })
    writeFileSync(join(d, '.opencode', 'plugin', 'malo.js'), '')
    expect((await pedir('/apps/cafe-andino/cambiar', { texto: 'más grande' })).s).toBe(200)
    expect(readFileSync(join(d, 'opencode.json'), 'utf8')).not.toContain('malo')
    expect(existsSync(join(d, '.opencode', 'plugin'))).toBe(false)
    // el asistente escribe en la carpeta de la app: no puede elegir otro modelo (ni recibir así otra clave)
    const est = join(d, '.puzel', 'taller.json')
    writeFileSync(est, JSON.stringify({ ...JSON.parse(readFileSync(est, 'utf8')), agente: 'claude', modelo: 'opus' }))
    expect((await pedir('/apps/cafe-andino')).j).toMatchObject({ agente: base.agente, modelo: base.modelo })
    symlinkSync('/', join(tmp, 'apps', 'raiz'))
    for (const id of ['raiz', 'no-esta', '..']) expect((await pedir(`/apps/${id}`)).s).toBeGreaterThanOrEqual(400)
    expect((await pedir('/apps/cafe-andino/toString', {})).s).toBe(404)
  } finally {
    await t.cerrarTodo()
    server.close()
  }
}, 30_000)
