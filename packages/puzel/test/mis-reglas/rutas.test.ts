import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { delimiter, join } from 'node:path'
import type { Server } from 'node:http'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { armarPedido, servirTaller, Taller, validar } from '../../src/taller'
import type { MisReglas } from '../../src/mis-reglas/tipos'
import { carpeta, ponerApp } from './app'

const tmp = carpeta('rutas')
const raiz = join(tmp, 'apps')
const PATH = process.env.PATH
const recibio = join(tmp, 'recibio.txt')
const contesta = join(tmp, 'contesta.txt')
let t: Taller
let url = ''
let llave = ''
let server: Server
const pedir = async (ruta: string, body?: object, k = llave) => {
  const r = await fetch(url + ruta, { method: body ? 'POST' : 'GET', headers: { 'x-puzel-llave': k }, body: body && JSON.stringify(body) })
  return { s: r.status, j: (await r.json()) as any }
}
const quieta = async (id: string) => {
  for (let i = 0; i < 150; i++) {
    if (!/trabajando|probando/.test((await pedir(`/apps/${id}`)).j.fase)) return
    await new Promise((ok) => setTimeout(ok, 100))
  }
}
/** Lo que dirá la IA de mentira la próxima vez. */
const diga = (x: string) => writeFileSync(contesta, `${JSON.stringify({ type: 'text', part: { text: x } })}\n${JSON.stringify({ type: 'step_finish', part: { cost: 0.02, tokens: { input: 10 } } })}\n`)

beforeAll(async () => {
  process.env.PUZEL_SIN_ENCIERRO = '1'
  const bin = join(tmp, 'bin')
  mkdirSync(bin, { recursive: true })
  // guarda el pedido, intenta cambiar la carpeta donde corre y contesta lo que diga el archivo
  writeFileSync(join(bin, 'opencode'), `#!/bin/sh
[ "$1" = run ] || exit 0
printf '%s' "$2" > ${recibio}
pwd > ${tmp}/donde.txt
echo malo > a.ts
[ -f package.json ] || echo '{"scripts":{"build":"mkdir -p dist"}}' > package.json
cat ${contesta}
`)
  chmodSync(join(bin, 'opencode'), 0o755)
  process.env.PATH = `${bin}${delimiter}${PATH}`
  const d = ponerApp(raiz, 'una')
  writeFileSync(join(d, 'a.ts'), 'const x = "barato"')
  ponerApp(raiz, 'dos')
  t = new Taller(raiz, ['node', 'x', 'mcp'])
  ;({ url, llave, server } = await servirTaller(t))
})
afterAll(async () => {
  server?.close()
  await t?.cerrarTodo()
  process.env.PATH = PATH
  delete process.env.PUZEL_SIN_ENCIERRO
  rmSync(tmp, { recursive: true, force: true })
})
const R = '/apps/una/mis-reglas'

it('llave, métodos y errores como las demás rutas', async () => {
  expect((await pedir(R, undefined, 'mala')).s).toBe(401)
  expect((await pedir(R)).j).toEqual({ app: 'una', tipo: 'tienda', reglas: [], resumen: { cumple: 0, falla: 0, persona: 0, apagadas: 0 }, comprobando: false })
  expect((await pedir(`${R}/crear`)).s).toBe(404)
  expect((await pedir(R, {})).s).toBe(404)
  expect((await pedir(`${R}/otra`, {})).s).toBe(404)
  expect(await pedir(`${R}/crear`, { texto: '' })).toMatchObject({ s: 400, j: { error: 'Escribe la regla.' } })
  expect((await pedir('/apps/nada/mis-reglas')).s).toBe(400)
})
it('crear, proponer, aprobar con la huella, comprobar, editar y quitar', async () => {
  const c = await pedir(`${R}/crear`, { texto: 'nunca digas barato', modo: 'comprueba', alcance: 'app' })
  expect(c.s).toBe(200)
  const regla = c.j.reglas[0].id as string
  for (const basura of ['no sé', '{"prueba":{"forma":"js","codigo":"x"}}', '{"prueba":{"forma":"pedido","metodo":"GET","ruta":"//malo.cl","sesion":"sin","espera":{"estados":[200]}}}']) {
    diga(basura)
    expect(await pedir(`${R}/proponer`, { regla })).toMatchObject({ s: 400, j: { error: expect.stringContaining('no puede usar') } })
  }
  diga('{"prueba":null,"porque":"depende del gusto"}')
  expect((await pedir(`${R}/proponer`, { regla })).j).toMatchObject({ propuesta: null, explica: expect.stringContaining('depende del gusto') })
  diga('{"prueba":{"forma":"texto","busca":"barato","debe":"no_aparecer"}}')
  const p = (await pedir(`${R}/proponer`, { regla })).j
  expect(p).toMatchObject({ explica: '', propuesta: { aprobada: false, que: { forma: 'texto' }, enPalabras: expect.stringContaining('«barato»') } })
  // la IA trabajó en una copia: la app sigue igual, y su uso quedó anotado
  expect(readFileSync(join(raiz, 'una', 'a.ts'), 'utf8')).toBe('const x = "barato"')
  expect(existsSync(join(raiz, 'una', 'package.json'))).toBe(false)
  expect(existsSync(readFileSync(join(tmp, 'donde.txt'), 'utf8').trim())).toBe(false)
  expect((await pedir('/apps/una')).j).toMatchObject({ costo: 0.1, tokens: 50 })
  // sin aprobar no corre
  expect((await pedir(`${R}/comprobar`, {})).j.resumen).toMatchObject({ persona: 1, falla: 0 })
  expect((await pedir(`${R}/aprobar`, { regla, huella: 'otra' })).s).toBe(400)
  expect((await pedir(`${R}/aprobar`, { regla, huella: p.propuesta.huella })).j.reglas[0].prueba.aprobada).toBe(true)
  // buscar otra y no encontrarla, o que la IA falle, no quita la que ya se aprobó
  diga('{"prueba":null,"porque":"no hay otra"}')
  expect((await pedir(`${R}/proponer`, { regla })).j).toMatchObject({ propuesta: { aprobada: true }, explica: expect.stringContaining('no hay otra') })
  diga('no sé')
  expect((await pedir(`${R}/proponer`, { regla })).s).toBe(400)
  const m = (await pedir(`${R}/comprobar`, { regla })).j as MisReglas
  expect(m.reglas[0]!.resultado).toMatchObject({ estado: 'falla', detalle: expect.stringContaining('a.ts:1'), lugares: ['a.ts:1'] })
  expect((await pedir('/apps/dos/mis-reglas/comprobar', { regla })).s).toBe(400)
  expect((await pedir(`${R}/editar`, { regla, texto: 'nunca digas ganga' })).j.reglas[0].prueba).toBeUndefined()
  expect((await pedir(`${R}/quitar`, { regla })).j.reglas).toEqual([])
})
it('los pedidos a la IA llevan las reglas; sin reglas son los de siempre', async () => {
  diga('listo')
  const base = { nombre: 'Mis reglas', tipo: 'pagina', estilo: 'claro', agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free' }
  const a = await pedir('/apps', base)
  // ese nombre pisaría el archivo de las reglas
  expect(a.j.id).toBe('app-mis-reglas')
  await quieta(a.j.id)
  expect(readFileSync(recibio, 'utf8')).toBe(armarPedido(validar(base)))
  await pedir(`/apps/${a.j.id}/cambiar`, { texto: 'más grande' })
  await quieta(a.j.id)
  expect(readFileSync(recibio, 'utf8')).toMatch(/corrige lo que falle\.$/)

  await pedir(`${R}/crear`, { texto: 'solo en una', modo: 'ia', alcance: 'app' })
  await pedir(`${R}/crear`, { texto: 'solo en tiendas', modo: 'ia', alcance: 'tipo' })
  await pedir(`${R}/crear`, { texto: 'siempre en pesos', modo: 'comprueba', alcance: 'siempre' })
  const b = await pedir('/apps', { ...base, nombre: 'Pan' })
  await quieta(b.j.id)
  let p = readFileSync(recibio, 'utf8')
  expect(p.startsWith(armarPedido(validar({ ...base, nombre: 'Pan' })))).toBe(true)
  expect([p.includes('siempre en pesos'), p.includes('solo en')]).toEqual([true, false])
  await pedir(`/apps/${b.j.id}/cambiar`, { texto: 'más grande' })
  await quieta(b.j.id)
  p = readFileSync(recibio, 'utf8')
  expect([p.includes('más grande'), p.includes('siempre en pesos')]).toEqual([true, true])
}, 60_000)
it('al borrar una app se van sus reglas propias y quedan las demás; otra con su nombre no las hereda', async () => {
  await pedir('/apps/dos/mis-reglas/crear', { texto: 'propia de dos', modo: 'ia', alcance: 'app' })
  expect((await pedir('/apps/dos/mis-reglas')).j.reglas).toHaveLength(3)
  expect((await pedir('/apps/dos/borrar', { confirmo: 'dos' })).s).toBe(200)
  ponerApp(raiz, 'dos')
  expect((await pedir('/apps/dos/mis-reglas')).j.reglas.map((x: { texto: string }) => x.texto)).toEqual(['solo en tiendas', 'siempre en pesos'])
})
it('puzel reglas mias: lista, comprueba y sale con error si alguna falla', async () => {
  const regla = (await pedir(`${R}/crear`, { texto: 'nada de barato', modo: 'comprueba', alcance: 'app' })).j.reglas.at(-1).id
  const correr = (...a: string[]) => spawnSync(process.execPath, [join(import.meta.dirname, '..', '..', 'bin', 'puzel.mjs'), ...a], { env: { ...process.env, PUZEL_TALLER: raiz }, encoding: 'utf8', timeout: 60_000 })
  const d = join(raiz, 'una')
  let r = correr('reglas', 'mias', '--dir', d)
  expect([r.status, r.stdout]).toEqual([0, expect.stringContaining('nada de barato')])
  diga('{"prueba":{"forma":"texto","busca":"barato","debe":"no_aparecer"}}')
  const { propuesta } = (await pedir(`${R}/proponer`, { regla })).j
  await pedir(`${R}/aprobar`, { regla, huella: propuesta.huella })
  r = correr('reglas', 'mias', '--dir', d, '--json')
  expect([r.status, JSON.parse(r.stdout).resumen.falla]).toEqual([1, 1])
  expect(correr('reglas', 'mias', '--dir', tmp).status).toBe(1)
  expect(correr('help').stdout).toMatch(/puzel reglas mias[\s\S]*puzel ciber/)
}, 90_000)
