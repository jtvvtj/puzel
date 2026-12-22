import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { pideServidor, tipoDe, TIPOS } from '../src/reglas'
import { t as tr } from '../src/idioma'
import { armarPedido, entornoAgente, limiteAgotado, servirTaller, Taller, traducir, validar } from '../src/taller'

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
    // una app sin foto no es un error: 204 sin cuerpo (un 404 salía en la consola de «Apps ya hechas»)
    for (const r of ['/hechas/foto?repo=nadie%2Fnada', '/hechas/imagen?repo=nadie%2Fnada']) {
      const f = await fetch(url + r, { headers: { 'x-puzel-llave': llave } })
      expect([r, f.status, (await f.arrayBuffer()).byteLength]).toEqual([r, 204, 0])
    }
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

it('distingue el uso agotado de un tropiezo pasajero', () => {
  const real = 'timestamp=2026-12-19T18:40:23.464Z level=ERROR run=d3d8b43b message="stream error" providerID=opencode modelID=hy4-flash-free small=false agent=puzel mode=primary error.error="AI_APICallError: Free usage limit reached. Free models work in OpenCode"'
  for (const x of [real, "You've hit your limit · resets 2:20pm", "You've reached your weekly limit", 'Your credit balance is too low', 'insufficient credits']) expect(limiteAgotado(x), x).toBe(true)
  for (const x of [real.replace('small=false', 'small=true'), 'error.error="AI_APICallError: Rate limit exceeded, retry in 3s"', '429 Too Many Requests', 'Overloaded', 'limit 20 rows', 'File size limit reached']) expect(limiteAgotado(x), x).toBe(false)
})

// un asistente de mentira que hace lo que diga el archivo `modo` (por si se cuelga, deja anotado su proceso)
// `espera`: cuándo avisa y corta por silencio (cortos para probar eso; largos donde el silencio no es lo que se prueba, para
// que con la máquina cargada el corte no se adelante a lo que hace la prueba)
async function conAsistente(nombre: string, f: (x: { t: Taller; d: string; modo: (m: string) => void; hasta: (que: (p: any) => boolean) => Promise<any>; pedido: () => string }) => Promise<void>, espera = { avisa: 400, corta: 1500, cada: 100 }) {
  const raiz = join(tmp, nombre)
  const bin = join(raiz, 'bin')
  mkdirSync(bin, { recursive: true })
  const guion = join(bin, 'opencode')
  const LIMITE = 'level=ERROR message="stream error" small=false error.error="AI_APICallError: Free usage limit reached. Free models work"'
  const paso = `echo '{"type":"step_finish","part":{"cost":0,"tokens":{"input":1}}}'`
  const GENERICO = `echo '{"type":"error","error":{"name":"UnknownError","data":{"message":"Unexpected server error. Check server logs for details.","ref":"err_1a2b3c4d"}}}'; exit 1`
  const modos: Record<string, string> = {
    bien: `${paso}; echo '{"scripts":{"build":"mkdir -p dist"}}' > package.json`,
    base: `echo '{"scripts":{"build":"mkdir -p dist"}}' > package.json; ${paso}; sleep 60`,
    limite: `${paso}; echo '${LIMITE}' >&2; sleep 60`,
    limiteBase: `echo '{"scripts":{"build":"mkdir -p dist"}}' > package.json; echo '${LIMITE}' >&2; sleep 60`,
    mudo: `${paso}; sleep 60`,
    tropiezo: `echo 'level=ERROR small=false error.error="Rate limit exceeded"' >&2; echo '{"type":"error","error":{"message":"Overloaded"}}'; sleep 0.3; ${paso}`,
    falla: `echo '{"type":"error","error":{"message":"se cayó"}}'`,
    porDentro: `echo 'level=ERROR message=failed ref=err_1a2b3c4d error="TypeError: algo raro con apiKey=MI-CLAVE-77 en /home/ana/Puzel/x"' >&2; ${GENERICO}`,
    sinCausa: GENERICO,
    porDentroLimite: `echo '${LIMITE.replace('message=', 'ref=err_1a2b3c4d message=')}' >&2; ${GENERICO}`,
  }
  // el encierro no deja ver archivos de afuera: el modo se escribe dentro del programa, y el pedido, en la carpeta de la app
  const modo = (m: string) => (writeFileSync(guion, `#!/bin/sh\nprintf '%s' "$2" > pedido.txt\n${modos[m]}\n`), chmodSync(guion, 0o755))
  modo('bien')
  process.env.PATH = `${bin}:${antes}`
  const t = new Taller(join(raiz, 'apps'), ['node', 'x', 'mcp'], espera)
  const d = join(raiz, 'apps', 'cafe-andino')
  const hasta = async (que: (p: any) => boolean) => {
    // por tiempo y no por vueltas: con la máquina cargada cada vuelta tarda más (sigue fallando si nunca llega)
    for (const fin = Date.now() + 20_000; Date.now() < fin; ) {
      const p = t.ver('cafe-andino')
      if (que(p)) return p
      await new Promise((ok) => setTimeout(ok, 50))
    }
    throw new Error(`no llegó: ${JSON.stringify(t.ver('cafe-andino'))}`)
  }
  try {
    await f({ t, d, modo, hasta, pedido: () => readFileSync(join(d, 'pedido.txt'), 'utf8') })
  } finally {
    await t.cerrarTodo()
  }
}
const quieta = (p: any) => !['trabajando', 'probando'].includes(p.fase)

it('si se acaba el uso, lo detiene enseguida, lo dice y deja seguir con otro asistente', () => conAsistente('limite', async ({ t, d, modo, hasta, pedido }) => {
  t.crear({ ...base, tipo: 'pagina' })
  expect(await hasta(quieta)).toMatchObject({ fase: 'lista', hecha: true, aMedias: '' })
  modo('limite')
  const t0 = Date.now()
  t.cambiar('cafe-andino', 'letra más grande')
  const p = await hasta(quieta)
  expect(Date.now() - t0).toBeLessThan(6000)
  // la app sigue usable, pero no se dice que el cambio está hecho
  expect(p).toMatchObject({ hecha: true, aMedias: 'letra más grande' })
  expect(p.error).toContain('Se acabó el uso gratis de Muse')
  // otro asistente: solo de la lista, y lo que diga la carpeta de la app no cuenta
  expect(() => t.continuar('cafe-andino', { agente: 'opencode', modelo: 'otro/caro' })).toThrow('quién la construye')
  modo('bien')
  t.continuar('cafe-andino', { agente: 'opencode', modelo: 'opencode/hy4-flash-free' })
  expect(await hasta(quieta)).toMatchObject({ fase: 'lista', aMedias: '', error: '', modelo: 'opencode/hy4-flash-free' })
  expect(pedido()).toContain('letra más grande')
  // ni el modelo, ni cuánto lleva gastado, ni hasta dónde puede gastar
  writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(d, '.puzel', 'taller.json'), 'utf8')), modelo: 'opencode-go/hy4-flash', costo: 0, tope: 1e9, pausa: '' }))
  expect(t.ver('cafe-andino').tope).toBeLessThan(10)
  expect(t.ver('cafe-andino').modelo).toBe('opencode/hy4-flash-free')
}), 30_000)
it('un error que no dice nada: busca la causa, la guarda sin claves y dice qué hacer', () => conAsistente('por-dentro', async ({ t, modo, hasta }) => {
  t.crear({ ...base, tipo: 'pagina' })
  await hasta(quieta)
  modo('porDentro')
  t.cambiar('cafe-andino', 'letra más grande')
  let p = await hasta(quieta)
  expect(p).toMatchObject({ hecha: true, aMedias: 'letra más grande' })
  expect(p.error).toBe(tr('taller.aviso.falla_con_causa', { causa: 'TypeError: algo raro con apiKey=[oculto] en ~/…' }))
  expect(p.falla).toContain('TypeError: algo raro')
  expect(JSON.stringify(p)).not.toMatch(/MI-CLAVE-77|home\/ana/)
  modo('sinCausa')
  t.continuar('cafe-andino')
  p = await hasta(quieta)
  expect(p.error).toBe(tr('taller.aviso.falla_sin_causa'))
  // el límite agotado se sigue diciendo como siempre
  modo('porDentroLimite')
  t.continuar('cafe-andino')
  p = await hasta(quieta)
  expect(p.error).toContain('Se acabó el uso gratis de Muse')
  // al terminar bien no queda nada de lo anterior
  modo('bien')
  t.continuar('cafe-andino')
  expect(await hasta(quieta)).toMatchObject({ fase: 'lista', error: '', falla: '' })
}, { avisa: 20_000, corta: 30_000, cada: 100 }), 40_000)
it('si se queda mudo, avisa y después lo detiene', () => conAsistente('mudo', async ({ t, modo, hasta }) => {
  t.crear({ ...base, tipo: 'pagina' })
  await hasta(quieta)
  modo('mudo')
  t.cambiar('cafe-andino', 'otro color')
  expect((await hasta((p) => p.lento)).fase).toBe('trabajando')
  const p = await hasta(quieta)
  expect(p).toMatchObject({ lento: false, aMedias: 'otro color' })
  expect(p.error).toContain('dejó de responder')
}), 30_000)
it('un tropiezo pasajero no lo detiene; una falla de verdad no se calla', () => conAsistente('tropiezo', async ({ t, modo, hasta }) => {
  t.crear({ ...base, tipo: 'pagina' })
  await hasta(quieta)
  modo('tropiezo')
  t.cambiar('cafe-andino', 'uno')
  expect(await hasta(quieta)).toMatchObject({ fase: 'lista', error: '', aMedias: '' })
  modo('falla')
  t.cambiar('cafe-andino', 'dos')
  expect(await hasta(quieta)).toMatchObject({ error: 'se cayó', aMedias: 'dos' })
}), 30_000)
it('detener un cambio no bloquea la app; una app nueva a medias no se da por lista', () => conAsistente('detener', async ({ t, modo, hasta, pedido }) => {
  modo('limiteBase') // alcanzó a dejar la base, que compila
  t.crear({ ...base, tipo: 'pagina' })
  expect(await hasta(quieta)).toMatchObject({ fase: 'detenida', hecha: false })
  modo('bien')
  t.continuar('cafe-andino')
  expect(await hasta(quieta)).toMatchObject({ fase: 'lista', hecha: true })
  modo('mudo')
  const { tokens } = t.cambiar('cafe-andino', 'primer cambio')
  await hasta((p) => p.tokens > tokens)
  expect(t.detener('cafe-andino')).toMatchObject({ fase: 'detenida', hecha: true, aMedias: 'primer cambio' })
  modo('bien')
  t.cambiar('cafe-andino', 'segundo cambio')
  expect(await hasta(quieta)).toMatchObject({ fase: 'lista', aMedias: '' })
  expect(pedido()).toMatch(/segundo cambio[\s\S]*a medias[\s\S]*primer cambio/)
}, { avisa: 30_000, corta: 60_000, cada: 100 }), 40_000)
it('«Arreglarla» una copia que no arma: manda a arreglar lo que no deja armarla y anota lo que tardó', () => conAsistente('arreglarla', async ({ t, d, modo, hasta, pedido }) => {
  t.crear({ ...base, tipo: 'pagina' })
  await hasta(quieta)
  // como si fuera la copia de una app, sin IA, que todavía no compila
  writeFileSync(join(d, 'package.json'), '{"scripts":{"build":"echo \\"error TS2304: no existe\\" && exit 1"}}')
  const rasgos = { paginas: 1, noSeVen: 1, paquetes: 0, errores: 1, arma: 0, servidor: 0, textos: 0, lineas: 10 }
  ;(t as any).guardar('cafe-andino', { pausa: 'copia', fase: 'detenida', base: { nombre: 'x', tipo: 'otra', servidor: false, original: { repo: 'a/b', licencia: 'MIT', autor: 'a', commit: 'c' }, paginas: 1, lineas: 10, porConectar: 0, textos: 0, traducir: false, sinFotos: false }, diagnostico: { ...rasgos, cuales: [], faltan: [], muestra: [], mirada: true } })
  modo('bien')
  t.continuar('cafe-andino')
  expect(await hasta((p) => quieta(p) && !(t as any).ocupados.has('cafe-andino') && !(t as any).trabajos.has('cafe-andino'))).toMatchObject({ fase: 'lista', arregloDesde: 0 })
  expect(pedido()).toContain('todavía no compila')
  expect(pedido()).toContain('error TS2304')
  const m = JSON.parse(readFileSync(join(t.raiz, '.puzel', 'gastos.json'), 'utf8'))
  expect(m).toHaveLength(1)
  expect(m[0]).toMatchObject({ base: true, rasgos })
  expect(m[0].minutos).toBeGreaterThan(0)
}), 30_000)
it('anota cuánto tarda cada paso y dice en cuál va y cuánto falta', () => conAsistente('tiempos', async ({ t, modo, hasta }) => {
  t.crear({ ...base, tipo: 'pagina' })
  await hasta(quieta)
  const ficha = () => JSON.parse(readFileSync(join(t.raiz, '.puzel', 'cafe-andino.json'), 'utf8'))
  expect(ficha().tiempos.length).toBeGreaterThan(0)
  expect(ficha().tiempos.at(-1)).toMatchObject({ proceso: 'crear', fin: true })
  // la lista para la pantalla no lleva los tiempos, y una app quieta no tiene avance
  expect(t.apps()[0]).toMatchObject({ id: 'cafe-andino', avance: null })
  expect(t.apps()[0]).not.toHaveProperty('tiempos')
  // primer cambio: todavía no hay cambios medidos
  modo('mudo')
  const { tokens } = t.cambiar('cafe-andino', 'otro color')
  const v = await hasta((p) => p.fase === 'trabajando' && p.avance && p.tokens > tokens)
  expect(v.avance).toMatchObject({ proceso: 'cambiar', n: 2, de: 4, falta: 'todavía no sé cuánto tarda' })
  // el mismo número que la lista de «Tu app»
  expect([v.avance.de, v.etapas[v.avance.n - 1].paso]).toEqual([v.etapas.length, v.paso])
  expect(t.apps()[0]!.avance).toMatchObject({ proceso: 'cambiar' })
  // detenido no cuenta como medida
  t.detener('cafe-andino')
  expect(ficha().tiempos.every((x: any) => x.hasta !== undefined)).toBe(true)
  modo('bien')
  t.cambiar('cafe-andino', 'letra más grande')
  await hasta(quieta)
  modo('mudo')
  const otra = t.cambiar('cafe-andino', 'botón azul')
  expect((await hasta((p) => p.fase === 'trabajando' && p.avance && p.tokens > otra.tokens)).avance.falta).toMatch(/^faltan? ~\d+ min aprox\.$/)
  t.detener('cafe-andino')
}), 30_000)
