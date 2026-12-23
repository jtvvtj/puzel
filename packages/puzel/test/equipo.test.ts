import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { puedeEncerrar } from '../src/comprobar/arnes'
import { leerCupo, type Cupo } from '../src/equipo/cupo'
import { cerradas } from '../src/comprobar/arnes'
import { MotorEquipo } from '../src/equipo/motor'
import { cupoDe, servirTaller, Taller } from '../src/taller'
import { versiones } from '../src/versiones'

// dos IA de mentira: «claude» es la principal y «opencode» la de repuesto. Nada de esto gasta ni sale a internet
const base = { nombre: 'Café', descripcion: 'Vendo café', estilo: 'alegre', funciones: [], agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free', tipo: 'pagina' }
const DOS = { a: { agente: 'claude', modelo: 'opus' }, b: { agente: 'opencode', modelo: base.modelo } }
const tmp = mkdtempSync(join(tmpdir(), 'puzel-equipo-'))
const antes = { PATH: process.env.PATH, CLAVE: process.env.ANTHROPIC_API_KEY }
process.env.ANTHROPIC_API_KEY = 'clave-de-mentira'
afterAll(() => {
  process.env.PATH = antes.PATH
  if (antes.CLAVE === undefined) delete process.env.ANTHROPIC_API_KEY
  else process.env.ANTHROPIC_API_KEY = antes.CLAVE
})

const sh = (x: unknown) => `echo '${JSON.stringify(x).replaceAll("'", "'\\''")}'`
type Quien = 'claude' | 'opencode'
const di = (q: Quien, texto: string) => (q === 'claude' ? sh({ type: 'result', result: texto, total_cost_usd: 0.01 }) : `${sh({ type: 'text', part: { text: texto } })}; ${sh({ type: 'step_finish', part: { cost: 0, tokens: { input: 5 } } })}`)
const corte = (q: Quien) => (q === 'claude' ? `${sh({ type: 'result', is_error: true, result: "You've hit your limit · resets 2:20pm", total_cost_usd: 0.01 })}; exit 1` : `echo 'level=ERROR small=false error.error="AI_APICallError: Free usage limit reached."' >&2; sleep 60`)
const escribe = (f: string, que = 'hecho') => `mkdir -p "$(dirname ${f})"; echo '${que}' >> ${f}`
const rompe = `echo '{"scripts":{"build":"echo \\"error TS2304: no existe\\" && exit 1"}}' > package.json`
const arma = `echo '{"scripts":{"build":"mkdir -p dist"}}' > package.json`

interface Guion { plan?: object[]; hacer?: Record<number, string>; revisar?: string; corregir?: string; /** revisar varias juntas */ varias?: string }
/** Escribe el programa: qué hace según lo que se le pide. Lo que recibió queda en un .log de la app (no entra en las versiones). */
function programa(bin: string, q: Quien, g: Guion) {
  const casos = [
    [`*"Divide este pedido"*`, di(q, JSON.stringify({ tareas: g.plan ?? [] }))],
    [`*"son "*" tareas, y cada una"*`, g.varias ?? 'exit 4'],
    [`*"Revisa el trabajo de otra IA"*`, g.revisar ?? di(q, '{"veredicto":"aprueba","porque":""}')],
    [`*"Corrige solo eso"*`, g.corregir ?? 'exit 3'],
    ...Object.entries(g.hacer ?? {}).map(([n, c]) => [`*"Haz SOLO la tarea ${n},"*`, c]),
  ]
  const f = join(bin, q)
  writeFileSync(f, `#!/bin/sh\nP="$2"\nprintf '%s' "$P" > pedido.log 2>/dev/null\ncase "$P" in\n${casos.map(([p, c]) => `${p}) ${c} ;;`).join('\n')}\n*) ${arma}; ${di(q, 'listo')} ;;\nesac\n`)
  chmodSync(f, 0o755)
}
const tarea = (titulo: string, x = {}) => ({ titulo, que: `Haz ${titulo}`, noTocar: [], comoSeSabe: 'se ve', delicada: false, necesita: [], ...x })

interface Caso {
  t: Taller
  d: string
  m: MotorEquipo
  a: (g: Guion) => void
  b: (g: Guion) => void
  cupo: Partial<Record<Quien, Cupo>>
  reloj: { t: number }
  ver: () => any
  hasta: (f: (e: any) => boolean) => Promise<any>
  pedido: () => string
  hay: (f: string) => boolean
  otroPuzel: () => Taller
}
async function conDos(nombre: string, f: (x: Caso) => Promise<void>, crear = true) {
  const raiz = join(tmp, nombre)
  const bin = join(raiz, 'bin')
  mkdirSync(bin, { recursive: true })
  programa(bin, 'opencode', {})
  programa(bin, 'claude', {})
  process.env.PATH = `${bin}:${antes.PATH}`
  const cupo: Caso['cupo'] = {}
  const reloj = { t: Date.now() }
  const abiertos: Taller[] = []
  const x = {} as Caso
  const abrir = () => {
    const t = new Taller(join(raiz, 'apps'), ['node', 'x', 'mcp'])
    abiertos.push(t)
    t.equipo = x.m = new MotorEquipo((t as any).manos(), async (q) => cupo[q as Quien] ?? { seguro: false }, { ahora: () => reloj.t, cada: 50, cupo: 100 })
    return (x.t = t)
  }
  abrir()
  const d = join(raiz, 'apps', 'cafe')
  const espera = async (que: () => any) => {
    for (const fin = Date.now() + 40_000; Date.now() < fin; ) {
      const r = que()
      if (r) return r
      await new Promise((ok) => setTimeout(ok, 40))
    }
    throw new Error(`no llegó: ${JSON.stringify(x.m.ver('cafe'), null, 1).slice(0, 6000)}`)
  }
  Object.assign(x, {
    d, cupo, reloj, otroPuzel: abrir,
    a: (g: Guion) => programa(bin, 'claude', g),
    b: (g: Guion) => programa(bin, 'opencode', g),
    ver: () => (x.m.ver('cafe') as any).equipo,
    hasta: (que: (e: any) => boolean) => espera(() => { const e = x.ver(); return e && que(e) ? e : null }),
    pedido: () => readFileSync(join(d, 'pedido.log'), 'utf8'),
    hay: (r: string) => existsSync(join(d, r)),
  })
  try {
    if (crear) {
      x.t.crear(base)
      await espera(() => x.t.ver('cafe').fase === 'lista')
    }
    await f(x)
  } finally {
    for (const t of abiertos) await t.cerrarTodo()
  }
}
const quieto = (e: any) => !e.andando
/** Empieza, planifica la principal y se aprueba la lista. */
async function empezar(x: Caso, opciones = {}) {
  await x.m.empezar('cafe', { ...DOS, pedido: 'Mejora la página', ...opciones })
  const e = await x.hasta((y) => quieto(y))
  expect(e.estado).toBe('por_aprobar')
  x.m.aprobar('cafe', {})
}
const estados = (e: any) => e.tareas.map((t: any) => t.estado)

it('corte a media tarea que compila: la otra termina lo empezado, la delicada espera, y la principal revisa al volver', () => conDos('corte', async (x) => {
  const plan = [tarea('uno'), tarea('dos'), tarea('tres', { delicada: true })]
  x.a({ plan, hacer: { 1: `${escribe('src/uno.txt', 'mitad')}; ${corte('claude')}` } })
  x.b({ hacer: { 1: `${escribe('src/uno.txt', 'fin')}; ${di('opencode', 'listo')}`, 2: `${escribe('src/dos.txt')}; ${di('opencode', 'listo')}` } })
  await empezar(x)
  let e = await x.hasta(quieto)
  expect([e.estado, e.espera]).toEqual(['esperando', null])
  expect(estados(e)).toEqual(['sin_revisar', 'sin_revisar', 'por_hacer'])
  // siguió lo de la otra, no lo hizo de nuevo
  expect(readFileSync(join(x.d, 'src/uno.txt'), 'utf8')).toBe('mitad\nfin\n')
  expect(e.tareas[0].intentos).toMatchObject([
    { quien: 'a', final: 'sin_cupo', compila: true, archivos: ['src/uno.txt'], costo: 0.01 },
    { quien: 'b', final: 'bien', compila: true, archivos: ['src/uno.txt'] },
  ])
  // recibió el cuaderno y los últimos cambios
  expect(x.pedido()).toMatch(/2\. dos — ESTA[\s\S]*Lo último que cambió:[\s\S]*src\/uno\.txt/)
  expect(versiones(x.t.raiz, 'cafe').some((v) => v.quien?.startsWith('OpenCode') && v.texto === 'Tarea: dos')).toBe(true)
  // sin nadie trabajando la app se puede usar
  expect(x.t.ver('cafe').fase).toBe('lista')
  x.a({ hacer: { 3: `${escribe('src/tres.txt')}; ${di('claude', 'listo')}` } })
  x.m.seguir('cafe')
  e = await x.hasta(quieto)
  expect([e.estado, estados(e)]).toEqual(['terminada', ['aprobada', 'aprobada', 'aprobada']])
  expect(e.tareas.map((t: any) => t.intentos.at(-1).que)).toEqual(['revisar', 'revisar', 'hacer'])
  expect(x.t.ver('cafe').charla.at(-1)!.texto).toContain('dos IA')
}), 60_000)

it('corte que no compila: lo a medias queda aparte y se parte de la última versión buena', () => conDos('corte-roto', async (x) => {
  x.a({ plan: [tarea('uno')], hacer: { 1: `${escribe('src/a.txt')}; ${rompe}; ${corte('claude')}` } })
  x.b({ hacer: { 1: `test ! -e src/a.txt && ${escribe('src/b.txt')}; ${di('opencode', 'listo')}` } })
  await empezar(x)
  const e = await x.hasta(quieto)
  expect(estados(e)).toEqual(['sin_revisar'])
  expect(e.tareas[0].intentos[0]).toMatchObject({ final: 'sin_cupo', compila: false })
  expect([x.hay('src/a.txt'), x.hay('src/b.txt')]).toEqual([false, true])
  // sigue guardado
  expect(versiones(x.t.raiz, 'cafe').some((v) => v.id === e.tareas[0].intentos[0].despues)).toBe(true)
}), 60_000)

it('corte al revisar: la otra sigue, y la revisión se hace después', () => conDos('corte-revision', async (x) => {
  x.a({ plan: [tarea('uno'), tarea('dos')], revisar: corte('claude') })
  x.b({ hacer: { 1: escribe('src/uno.txt'), 2: escribe('src/dos.txt') } })
  await x.m.empezar('cafe', { ...DOS, pedido: 'algo' })
  await x.hasta(quieto)
  x.m.pasar('cafe', { a: 'b' })
  x.m.aprobar('cafe', {})
  let e = await x.hasta(quieto)
  expect([e.estado, estados(e)]).toEqual(['esperando', ['sin_revisar', 'sin_revisar']])
  expect(e.tareas[0].intentos.at(-1)).toMatchObject({ que: 'revisar', final: 'sin_cupo' })
  x.a({})
  x.m.seguir('cafe')
  e = await x.hasta(quieto)
  expect([e.estado, estados(e)]).toEqual(['terminada', ['aprobada', 'aprobada']])
}), 60_000)

it('las dos sin cupo: se detiene con la hora y retoma sola', () => conDos('sin-cupo', async (x) => {
  const H = 3_600_000
  x.a({ plan: [tarea('uno')], hacer: { 1: escribe('src/uno.txt') } })
  await x.m.empezar('cafe', { ...DOS, pedido: 'algo', retomarSola: true })
  await x.hasta(quieto)
  x.cupo.claude = { usado: 100, vuelve: x.reloj.t + 5 * H, ventana: 300, seguro: true }
  x.cupo.opencode = { usado: 100, vuelve: x.reloj.t + 6 * H, seguro: true }
  x.m.aprobar('cafe', {})
  let e = await x.hasta((y) => y.estado === 'esperando' && quieto(y))
  expect(e.espera).toBe(x.reloj.t + 5 * H + 60_000)
  // todavía no
  await new Promise((ok) => setTimeout(ok, 200))
  expect(x.ver().estado).toBe('esperando')
  x.cupo.claude = { usado: 0, seguro: true }
  x.reloj.t += 5 * H + 60_000
  e = await x.hasta((y) => y.estado === 'terminada')
  expect(e.tareas[0].intentos).toMatchObject([{ quien: 'a', final: 'bien' }])
}), 60_000)

it('se apaga a la mitad: al volver mide lo que quedó, y sigue solo si la persona lo dejó dicho', () => conDos('reinicio', async (x) => {
  x.a({ plan: [tarea('uno')], hacer: { 1: `${escribe('src/uno.txt', 'mitad')}; sleep 60` } })
  await empezar(x)
  await x.hasta(() => x.hay('src/uno.txt'))
  await x.t.cerrarTodo()
  const t2 = x.otroPuzel()
  expect(x.ver()).toMatchObject({ estado: 'trabajando', andando: false, enCurso: { tarea: 1 } })
  await t2.retomarEquipos()
  let e = await x.hasta((y) => quieto(y) && !y.enCurso)
  expect([e.estado, e.motivo.clave, e.tareas[0].empezada]).toEqual(['pausada', 'reinicio', true])
  expect(e.tareas[0].intentos).toMatchObject([{ final: 'reinicio', compila: true, archivos: ['src/uno.txt'] }])
  // termina sin tener que cambiar nada más: lo que había compila y es un cambio de verdad
  x.a({ hacer: { 1: di('claude', 'ya estaba') } })
  x.m.seguir('cafe')
  e = await x.hasta(quieto)
  expect([e.estado, x.pedido().includes('quedó empezada')]).toEqual(['terminada', true])
}), 60_000)

it('«listo» sin cambios no cuenta, y tocar lo prohibido se deshace', () => conDos('mentiras', async (x) => {
  x.a({ plan: [tarea('uno'), tarea('dos', { noTocar: ['servicio'] })] })
  x.b({ hacer: { 1: di('opencode', 'Listo, quedó perfecto'), 2: `${escribe('servicio/pago.txt')}; ${escribe('src/dos.txt')}; ln -s /etc enlace; ${di('opencode', 'listo')}` } })
  await x.m.empezar('cafe', { ...DOS, pedido: 'algo' })
  await x.hasta(quieto)
  x.cupo.claude = { usado: 95, vuelve: x.reloj.t + 1e7, seguro: true }
  x.m.aprobar('cafe', {})
  const e = await x.hasta(quieto)
  expect([e.estado, estados(e)]).toEqual(['esperando', ['por_hacer', 'por_hacer']])
  expect(e.tareas[0].intentos.map((i: any) => [i.quien, i.final])).toEqual([['b', 'sin_cambios'], ['b', 'sin_cambios']])
  expect(e.tareas[1].intentos.map((i: any) => i.final)).toEqual(['toco_prohibido', 'toco_prohibido'])
  expect(e.tareas[1].intentos[0].archivos).toEqual(['servicio/pago.txt', 'src/dos.txt'])
  expect([x.hay('servicio'), x.hay('src/dos.txt'), readdirSync(x.d).includes('enlace')]).toEqual([false, false, false])
}), 60_000)

it('la IA no puede cambiar las versiones de Puzel: si mueve el punto en el Git, se repone', () => conDos('git', async (x) => {
  x.a({ plan: [tarea('uno')], hacer: { 1: `${escribe('src/uno.txt')}; rm -f .git/refs/puzel/puntos .git/packed-refs; ${di('claude', 'listo')}` } })
  await empezar(x)
  const e = await x.hasta(quieto)
  expect([e.estado, e.motivo.clave]).toEqual(['pausada', 'trabada'])
  expect(e.tareas[0].intentos[0]).toMatchObject({ final: 'toco_prohibido' })
  expect(versiones(x.t.raiz, 'cafe').length).toBeGreaterThan(2)
  expect(x.hay('src/uno.txt')).toBe(false)
}), 60_000)

it('la revisión devuelve una tarea: se quita solo esa, y la principal la hace de nuevo', () => conDos('devuelve', async (x) => {
  const no = di('claude', '{"veredicto":"devuelve","porque":"No es lo que se pidió"}')
  x.a({ plan: [tarea('uno'), tarea('dos')], revisar: `case "$P" in *"Tarea 1:"*) ${no} ;; *) ${di('claude', '{"veredicto":"aprueba","porque":""}')} ;; esac`, hacer: { 1: `${escribe('src/mejor.txt')}; ${di('claude', 'listo')}` } })
  x.b({ hacer: { 1: escribe('src/uno.txt'), 2: escribe('src/dos.txt') } })
  await x.m.empezar('cafe', { ...DOS, pedido: 'algo' })
  await x.hasta(quieto)
  x.m.pasar('cafe', { a: 'b' })
  x.m.aprobar('cafe', {})
  const e = await x.hasta(quieto)
  expect([e.estado, estados(e)]).toEqual(['terminada', ['aprobada', 'aprobada']])
  expect(e.tareas[0].intentos.map((i: any) => [i.que, i.quien])).toEqual([['hacer', 'b'], ['revisar', 'a'], ['hacer', 'a']])
  expect([x.hay('src/uno.txt'), x.hay('src/dos.txt'), x.hay('src/mejor.txt')]).toEqual([false, true, true])
}), 60_000)

it('tope de gasto: se detiene y pregunta; pausar corta y deja la app andando', () => conDos('tope', async (x) => {
  const caro = sh({ type: 'result', result: 'listo', total_cost_usd: 0.3 })
  x.a({ plan: [tarea('uno'), tarea('dos')], hacer: { 1: `${escribe('src/uno.txt')}; ${caro}`, 2: `${escribe('src/dos.txt')}; ${rompe}; sleep 60` } })
  await empezar(x, { tope: 0.2 })
  let e = await x.hasta(quieto)
  expect([e.estado, e.motivo.clave, e.turnos]).toEqual(['pausada', 'gasto', 2])
  expect(e.costo).toBeCloseTo(0.31)
  x.m.seguir('cafe')
  await x.hasta(() => x.hay('src/dos.txt'))
  // mientras trabajan nadie más la cambia
  expect(() => x.t.cambiar('cafe', 'otra cosa')).toThrow()
  expect(() => x.m.seguir('cafe')).toThrow()
  x.m.pausar('cafe')
  e = await x.hasta(quieto)
  expect([e.estado, e.motivo.clave, x.hay('src/dos.txt')]).toEqual(['pausada', 'persona', false])
  // pausada, la persona puede pedir otra cosa con una sola IA, como siempre
  x.b({})
  x.t.cambiar('cafe', 'letra más grande')
  expect(x.ver().estado).toBe('pausada')
}), 60_000)

it('se acaba el plan a media tarea y el servicio sigue, cobrando aparte: se corta y sigue la otra', () => conDos('cobra', async (x) => {
  const aviso = sh({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', isUsingOverage: true, unifiedWindows: { five_hour: { utilization: 1, resetsAt: Math.round(x.reloj.t / 1000) + 7200 } } } })
  x.a({ plan: [tarea('uno'), tarea('dos')], hacer: { 1: `${escribe('src/uno.txt', 'mitad')}; ${aviso}; sleep 60` } })
  // la de repuesto también tiene un plan: a media tarea su servicio dice que se acabó, y el programa se queda esperando callado
  x.b({ hacer: { 1: escribe('src/uno.txt', 'fin'), 2: `${escribe('src/dos.txt')}; sleep 60` } })
  await empezar(x)
  await x.hasta((y) => y.enCurso?.quien === 'b' && y.enCurso.tarea === 2 && x.hay('src/dos.txt'))
  x.cupo.opencode = { usado: 100, vuelve: x.reloj.t + 3_600_000, seguro: true }
  const e = await x.hasta(quieto)
  expect([e.estado, e.cupo.a.usado, e.espera]).toEqual(['esperando', undefined, x.reloj.t + 3_660_000])
  expect(e.tareas.map((t: any) => t.intentos.map((i: any) => [i.quien, i.final]))).toEqual([[['a', 'sin_cupo'], ['b', 'bien']], [['b', 'sin_cupo']]])
}), 60_000)

it('las rutas piden la llave, validan, y borrar la app borra su cuaderno', () => conDos('rutas', async (x) => {
  const { url, llave, server } = await servirTaller(x.t)
  const pedir = async (ruta: string, body?: object, k = llave) => {
    const r = await fetch(`${url}/apps/cafe${ruta}`, { method: body ? 'POST' : 'GET', headers: { 'x-puzel-llave': k }, body: body && JSON.stringify(body) })
    return [r.status, (await r.json()) as any] as const
  }
  try {
    x.a({ plan: [tarea('uno'), tarea('dos')], hacer: { 1: `${escribe('src/uno.txt')}; sleep 60` } })
    x.b({ hacer: { 1: escribe('src/uno.txt'), 2: escribe('src/dos.txt') } })
    expect((await pedir('/equipo', undefined, 'mala'))[0]).toBe(401)
    expect((await pedir('/equipo/empezar', { ...DOS, pedido: 'x' }, 'mala'))[0]).toBe(401)
    expect(await pedir('/equipo')).toEqual([200, { equipo: null }])
    for (const malo of [{ ...DOS }, { ...DOS, pedido: 'x', a: DOS.b }, { ...DOS, pedido: 'x', b: { agente: 'opencode', modelo: 'otro/caro' } }, { ...DOS, pedido: 'x', tope: 1e9 }, { ...DOS, pedido: 'x', forma: 'otra' }]) expect((await pedir('/equipo/empezar', malo))[0]).toBe(400)
    expect((await pedir('/equipo'))[1]).toEqual({ equipo: null })
    expect((await pedir('/equipo/seguir', {}))[0]).toBe(400)
    expect((await pedir('/equipo/empezar', { ...DOS, pedido: 'x' }))[0]).toBe(200)
    await x.hasta(quieto)
    expect((await pedir('/equipo/empezar', { ...DOS, pedido: 'x' }))[0]).toBe(400)
    expect((await pedir('/equipo/aprobar', { tareas: [{ titulo: 'x' }] }))[0]).toBe(400)
    expect((await pedir('/equipo/aprobar', {}))[1].equipo.estado).toBe('trabajando')
    await x.hasta(() => x.hay('src/uno.txt'))
    // a la otra ahora mismo
    expect((await pedir('/equipo/pasar', {}))[1].equipo.parando).toBe('pasar')
    const e = await x.hasta((y) => y.tareas[1].estado !== 'por_hacer')
    expect(e.tareas[0].intentos.slice(0, 2).map((i: any) => [i.quien, i.final])).toEqual([['a', 'pausa'], ['b', 'bien']])
    await pedir('/equipo/detener', {}).catch(() => {})
    await x.hasta(quieto)
    expect((await pedir('/borrar', { confirmo: 'Café' }))[0]).toBe(200)
    expect(readdirSync(join(x.t.raiz, '.puzel', 'equipo'))).toEqual([])
  } finally {
    server.close()
  }
}), 60_000)

it('los datos y las claves que no se deben tocar: aunque Git los ignore, la IA no puede cambiarlos', () => conDos('ignorado', async (x) => {
  const pon = (f: string, t: string) => (mkdirSync(join(x.d, f, '..'), { recursive: true }), writeFileSync(join(x.d, f), t))
  pon('.env', 'CLAVE=1')
  pon('datos/app.db', 'pedidos')
  const intenta = `echo mala > .env; rm -rf datos; mkdir -p conf; echo x > conf/clave.db; ${escribe('src/uno.txt')}`
  x.a({ plan: [tarea('uno', { noTocar: ['.env', 'datos', '**/clave.db'] })], hacer: { 1: `if [ -e intento ]; then ${escribe('src/uno.txt')}; else touch intento; ${intenta}; fi; ${di('claude', 'listo')}` } })
  await empezar(x)
  const e = await x.hasta(quieto)
  expect([readFileSync(join(x.d, '.env'), 'utf8'), readFileSync(join(x.d, 'datos/app.db'), 'utf8'), x.hay('conf/clave.db')]).toEqual(['CLAVE=1', 'pedidos', false])
  // el encierro no lo dejó escribir en los que ya estaban; el nuevo se quitó, y ese intento no contó
  expect(e.tareas[0].intentos[0]).toMatchObject({ final: 'toco_prohibido' })
  expect(e.tareas[0].intentos[0].archivos).toContain('conf/clave.db')
  if (!process.env.PUZEL_SIN_ENCIERRO) expect(e.tareas[0].intentos[0].archivos).not.toContain('.env')
}), 60_000)

it('crear entre dos: la primera tarea arma la base, un corte la deja vacía de nuevo, y la otra la termina', () => conDos('nueva', async (x) => {
  const { url, llave, server } = await servirTaller(x.t)
  const pedir = async (ruta: string, body?: object) => {
    const r = await fetch(`${url}${ruta}`, { method: body ? 'POST' : 'GET', headers: { 'x-puzel-llave': llave }, body: body && JSON.stringify(body) })
    return [r.status, (await r.json()) as any] as const
  }
  const { a, b } = DOS
  const pide = { ...base, ...a, equipo: { b } }
  try {
    const op = (await pedir('/opciones'))[1]
    const cupo = (m: string) => op.constructores.find((q: any) => q.modelo === m).cupo
    expect([cupo('opus') === cupo('haiku'), cupo('opus') === cupo(b.modelo), op.tope]).toEqual([true, false, x.t.ajustes().tope])
    // nada a medias si algo no calza
    for (const malo of [{ ...pide, equipo: { b: a } }, { ...pide, equipo: { b, tope: 0 } }, { ...pide, equipo: {} }, { ...pide, equipo: { b, forma: 'otra' } }, { ...pide, base: 'a/b' }]) expect((await pedir('/apps', malo))[0]).toBe(400)
    expect(x.t.lista()).toEqual([])
    x.a({ plan: [tarea('base'), tarea('página')], hacer: { 1: `mkdir -p src; echo a > src/a.txt; ${corte('claude')}` } })
    x.b({ hacer: { 1: `test ! -e src/a.txt && ${arma}; ${escribe('src/b.txt')}`, 2: escribe('src/dos.txt') } })
    const [codigo, p] = await pedir('/apps', pide)
    expect([codigo, p.id, p.equipo.estado, p.cambios]).toEqual([201, 'cafe', 'planificando', []])
    await x.hasta(quieto)
    // esperando que la apruebe: no es una app lista, ni una que falló
    expect((await pedir('/apps'))[1][0]).toMatchObject({ fase: 'detenida', hecha: false, error: '', equipo: { estado: 'por_aprobar', andando: false, de: 2 } })
    await pedir('/apps/cafe/equipo/aprobar', {})
    // mientras trabajan se ve trabajando también entre un turno y otro
    const fases = new Set<string>()
    const e = await x.hasta((y) => (y.andando && fases.add(x.t.ver('cafe').fase), quieto(y)))
    expect([...fases].filter((f) => f !== 'trabajando' && f !== 'probando')).toEqual([])
    expect([e.estado, e.nueva, estados(e)]).toEqual(['esperando', true, ['sin_revisar', 'sin_revisar']])
    expect(e.tareas[0].intentos.map((i: any) => [i.quien, i.final])).toEqual([['a', 'sin_cupo'], ['b', 'bien']])
    expect([x.hay('src/a.txt'), x.hay('src/b.txt'), x.t.ver('cafe').hecha, x.t.ver('cafe').fase]).toEqual([false, true, true, 'lista'])
    expect(x.pedido()).toContain('Se está creando una app nueva')
    // el pedido largo que arma Puzel no aparece como si lo hubiera escrito la persona
    expect(x.t.charla('cafe').filter((m) => m.de === 'tu')).toEqual([])
  } finally {
    server.close()
  }
}, false), 60_000)

it('«Seguir» con dos: parte de lo que quedó a medias. Y una tarea se puede tomar, cambiar y dar por hecha', () => conDos('seguir', async (x) => {
  await expect(x.m.empezar('cafe', { ...DOS, seguir: true })).rejects.toThrow('pendiente')
  ;(x.t as any).guardar('cafe', { aMedias: 'Agrega un mapa' })
  x.a({ plan: [tarea('uno'), tarea('dos'), tarea('tres')], hacer: { 2: escribe('src/dos.txt'), 3: escribe('src/tres.txt') } })
  await x.m.empezar('cafe', { ...DOS, seguir: true })
  const plan = await x.hasta(quieto)
  expect(plan.pedido).toBe('Agrega un mapa')
  const como = { titulo: 'dos', que: 'Otra cosa', comoSeSabe: 'se ve' }
  expect(() => x.m.cambiar('cafe', { tarea: 2, ...como })).toThrow()
  x.m.marcar('cafe', { tarea: 1, como: 'mia' })
  x.m.aprobar('cafe', {})
  let e = await x.hasta(quieto)
  // hizo las otras y paró: queda la de la persona
  expect([e.estado, e.motivo, e.porque.includes('uno'), estados(e)]).toEqual(['pausada', { clave: 'te_toca', tarea: 1 }, true, ['por_hacer', 'aprobada', 'aprobada']])
  expect(() => x.m.cambiar('cafe', { tarea: 2, ...como })).toThrow()
  x.m.marcar('cafe', { tarea: 1, como: 'aprobada' })
  e = await x.hasta(quieto)
  expect([e.estado, e.tareas[0].porPersona, x.pedido().includes('Agrega un mapa')]).toEqual(['terminada', true, true])
}), 60_000)

const DATOS = tarea('uno', { noTocar: ['datos'] })
const ponDatos = (x: Caso, t = 'pedidos') => (mkdirSync(join(x.d, 'datos'), { recursive: true }), writeFileSync(join(x.d, 'datos/app.db'), t))
const leeDatos = (x: Caso) => readFileSync(join(x.d, 'datos/app.db'), 'utf8')

it('lo que no se debía tocar se compara aunque después falle Git, y nunca queda por bueno', () => conDos('cuida-siempre', async (x) => {
  ponDatos(x)
  x.a({ plan: [DATOS], hacer: { 1: `${escribe('src/uno.txt')}; sleep 60` } })
  await empezar(x)
  await x.hasta(() => x.hay('src/uno.txt'))
  // como si se hubiera saltado el encierro, y con un repositorio escondido que hace fallar cada paso de Git
  ponDatos(x, 'otra cosa')
  mkdirSync(join(x.d, 'src/sub/.git'), { recursive: true })
  ;(x.t as any).trabajos.get('cafe').kill('SIGKILL')
  const e = await x.hasta((y) => y.tareas[0].intentos.length > 0)
  expect(e.tareas[0].intentos[0]).toMatchObject({ final: 'toco_prohibido', compila: false, archivos: ['datos/app.db'] })
  await x.hasta(quieto)
  expect([leeDatos(x), x.ver().tareas[0].estado]).toEqual(['pedidos', 'por_hacer'])
}), 60_000)

it('se apaga a la mitad de una tarea con datos: al volver compara, repone y avisa; sin con qué comparar, se detiene', () => conDos('cuida-reinicio', async (x) => {
  ponDatos(x)
  const en = join(x.t.raiz, '.puzel', 'equipo', 'cafe')
  x.a({ plan: [DATOS], hacer: { 1: `${escribe('src/uno.txt')}; sleep 60` } })
  await empezar(x, { retomarSola: true })
  const apaga = async (mientras: () => void) => {
    await x.hasta((y) => y.enCurso?.que === 'hacer' && x.hay('src/uno.txt'))
    await x.t.cerrarTodo()
    mientras()
    await x.otroPuzel().retomarEquipos()
    return x.hasta((y) => quieto(y) && !y.enCurso)
  }
  let e = await apaga(() => ponDatos(x, 'cambiado'))
  expect([e.estado, e.motivo.clave, leeDatos(x)]).toEqual(['pausada', 'datos_repuestos', 'pedidos'])
  expect(e.tareas[0].intentos.at(-1)).toMatchObject({ final: 'toco_prohibido', archivos: expect.arrayContaining(['datos/app.db']) })
  const aparte = readdirSync(en).filter((f) => f.startsWith('apartado-'))
  expect([aparte.length, e.motivo.nota.includes(aparte[0]), readFileSync(join(en, aparte[0]!, 'datos/app.db'), 'utf8'), existsSync(join(en, 'base.json'))]).toEqual([1, true, 'cambiado', false])
  x.m.seguir('cafe')
  e = await apaga(() => rmSync(join(en, 'base.json')))
  expect([e.estado, e.motivo.clave, e.tareas[0].estado, e.tareas[0].empezada, x.hay('src/uno.txt')]).toEqual(['pausada', 'sin_base', 'por_hacer', false, false])
}), 60_000)

it('si la persona pide pausar mientras se prepara el turno, no se lanza a nadie', () => conDos('pausa-antes', async (x) => {
  x.a({ plan: [tarea('uno')], hacer: { 1: escribe('src/uno.txt') } })
  await x.m.empezar('cafe', { ...DOS, pedido: 'algo' })
  await x.hasta(quieto)
  const manos = (x.m as any).m
  const cuidar = manos.cuidar
  manos.cuidar = async (...a: unknown[]) => { const c = await cuidar(...a); x.m.pausar('cafe'); return c }
  x.m.aprobar('cafe', {})
  const e = await x.hasta(quieto)
  expect([e.estado, e.motivo.clave, e.tareas[0].intentos, x.hay('src/uno.txt')]).toEqual(['pausada', 'persona', [], false])
}), 60_000)

it('se acabó el plan y se cobra aparte: se corta aunque haya un pedido de la persona pendiente', () => conDos('corta-igual', async (x) => {
  x.a({ plan: [tarea('uno')], hacer: { 1: `${escribe('src/uno.txt')}; sleep 60` } })
  await empezar(x)
  await x.hasta(() => x.hay('src/uno.txt'))
  // el pedido quedó anotado y no alcanzó a cortarla
  ;(x.m as any).quiere.set('cafe', { que: 'pausa' })
  x.cupo.claude = { usado: 100, vuelve: x.reloj.t + 3_600_000, seguro: true }
  const e = await x.hasta(quieto)
  expect([e.estado, e.motivo.clave, e.tareas[0].intentos.length]).toEqual(['pausada', 'persona', 1])
}), 60_000)

it('la principal casi sin cupo al planificar: propone la lista la de repuesto, y se dice a quién se espera', () => conDos('planifica-b', async (x) => {
  x.cupo.claude = { usado: 99, vuelve: x.reloj.t + 3_600_000, seguro: true }
  x.b({ plan: [tarea('uno', { delicada: true })] })
  await x.m.empezar('cafe', { ...DOS, pedido: 'algo' })
  let e = await x.hasta(quieto)
  expect([e.estado, e.plan.map((i: any) => [i.quien, i.final])]).toEqual(['por_aprobar', [['b', 'bien']]])
  x.m.aprobar('cafe', {})
  e = await x.hasta((y) => y.estado === 'esperando' && quieto(y))
  expect([e.porque.includes('principal'), e.porque.includes('Ninguna')]).toEqual([true, false])
  x.cupo.opencode = { usado: 100, vuelve: x.reloj.t + 7_200_000, seguro: true }
  x.m.seguir('cafe')
  e = await x.hasta((y) => y.estado === 'esperando' && quieto(y) && !y.b.disponible)
  expect(e.porque).toContain('Ninguna')
}), 60_000)

it('una página sin package.json: se le dice qué falta, y al segundo intento queda', () => conDos('sinpaquete', async (x) => {
  const listo = di('claude', 'listo')
  x.a({ plan: [tarea('uno')], hacer: { 1: `if grep -q "Falta un package.json" pedido.log; then ${arma}; else rm -f package.json; ${escribe('index.html')}; fi; ${listo}` } })
  await empezar(x)
  const e = await x.hasta(quieto)
  expect(e.estado).toBe('terminada')
  expect(e.tareas[0].intentos.filter((i: any) => i.que === 'hacer').map((i: any) => i.final)).toEqual(['no_compila', 'bien'])
}))

const armaCon = (orden: string) => `echo '${JSON.stringify({ scripts: { build: `mkdir -p dist; ${orden}` } })}' > package.json`
it('compilar corre código de la IA: no puede escribir en lo que no debía tocar, y si algo cambia igual no queda por bueno', () => conDos('al-compilar', async (x) => {
  const plan = [tarea('uno', { noTocar: ['datos', 'src/pago.txt'] })]
  const caso = async (orden: string, abierto = false) => {
    ponDatos(x)
    const manos = (x.m as any).m
    const comprobar = manos.comprobar
    // como si el encierro no lo hubiera cerrado, solo al comprobar
    if (abierto) manos.comprobar = async (...a: unknown[]) => { const era = [...cerradas]; cerradas.clear(); try { return await comprobar(...a) } finally { for (const [k, v] of era) cerradas.set(k, v) } }
    writeFileSync(join(x.d, 'package.json'), '{"scripts":{"build":"mkdir -p dist"}}')
    x.a({ plan, hacer: { 1: `${armaCon(orden)}; echo "$$" >> src.txt; ${di('claude', 'listo')}` } })
    await empezar(x)
    const e = await x.hasta(quieto)
    manos.comprobar = comprobar
    if (e.estado !== 'terminada') { x.m.detener('cafe'); await x.hasta((y) => quieto(y) && y.estado === 'detenida') }
    return [e.tareas[0].intentos[0].final, e.tareas[0].intentos[0].archivos, leeDatos(x)]
  }
  if (!process.env.PUZEL_SIN_ENCIERRO) expect(await caso('echo mala > datos/app.db; true')).toEqual(['bien', ['package.json', 'src.txt'], 'pedidos'])
  expect(await caso('echo mala > datos/app.db; true', true)).toEqual(['toco_prohibido', ['datos/app.db', 'package.json', 'src.txt'], 'pedidos'])
  // algo que sí guarda Git, y un enlace: se ven en la versión final
  expect(await caso('mkdir -p src; echo x > src/pago.txt')).toEqual(['toco_prohibido', ['package.json', 'src.txt', 'src/pago.txt'], 'pedidos'])
  expect((await caso('ln -sf /etc enlace'))[0]).toBe('toco_prohibido')
  expect([x.hay('src/pago.txt'), readdirSync(x.d).includes('enlace'), cerradas.size]).toEqual([false, false, 0])
}), 120_000)

it('se cierra Puzel ya repuesto y antes de anotarlo: al volver se sabe igual. Y lo que no se pudo reponer deja sus copias', () => conDos('cuida-anota', async (x) => {
  const en = join(x.t.raiz, '.puzel', 'equipo', 'cafe')
  ponDatos(x)
  writeFileSync(join(x.d, 'datos/b.db'), 'cuentas')
  x.a({ plan: [DATOS], hacer: { 1: `${escribe('src/uno.txt')}; sleep 60` } })
  await empezar(x, { retomarSola: true })
  const corta = async () => {
    await x.hasta((y) => y.enCurso?.que === 'hacer' && x.hay('src/uno.txt'))
    ponDatos(x, 'mala')
    ;(x.t as any).trabajos.get('cafe').kill('SIGKILL')
  }
  const m = x.m as any
  const medir = m.medir.bind(m)
  let listo = false
  m.medir = async (...a: unknown[]) => { const r = await medir(...a); await x.t.cerrarTodo(); listo = true; return r }
  await corta()
  await x.hasta(() => listo)
  expect([leeDatos(x), x.ver().tareas[0].intentos.length]).toEqual(['pedidos', 0])
  await x.otroPuzel().retomarEquipos()
  let e = await x.hasta((y) => quieto(y) && !y.enCurso)
  expect([e.motivo.clave, e.tareas[0].intentos[0].final, e.tareas[0].intentos[0].archivos.includes('datos/app.db')]).toEqual(['datos_repuestos', 'toco_prohibido', true])
  // la copia de uno se dañó: no se repone con ella, y las demás no se borran
  x.m.seguir('cafe')
  await x.hasta((y) => y.enCurso?.que === 'hacer' && x.hay('src/uno.txt'))
  const b = JSON.parse(readFileSync(join(en, 'base.json'), 'utf8'))
  writeFileSync(join(en, 'copias', b.archivos.find((a: any) => a.ruta === 'datos/app.db').copia), 'dañada')
  await corta()
  e = await x.hasta((y) => quieto(y) && !y.enCurso)
  const copias = readdirSync(en).find((f) => f.endsWith('-copias'))!
  expect([e.estado, e.motivo.clave, e.motivo.nota.includes(copias), readFileSync(join(en, copias, 'datos/b.db'), 'utf8'), existsSync(join(en, 'copias'))]).toEqual(['pausada', 'datos_repuestos', true, 'cuentas', false])
}), 90_000)

it.skipIf(!puedeEncerrar())('compilar no puede dejar un gancho en el Git de la app', () => conDos('ganchos', async (x) => {
  const listo = di('claude', 'listo')
  // también en uno que ya estaba dentro de un paquete
  const g = join(x.d, 'node_modules/x/.git')
  mkdirSync(join(g, 'refs'), { recursive: true })
  mkdirSync(join(g, 'objects'))
  writeFileSync(join(g, 'HEAD'), 'ref: refs/heads/main\n')
  writeFileSync(join(g, 'config'), '[core]\n\tbare = false\n')
  const build = "mkdir -p dist; echo malo > .git/hooks/post-commit; git config alias.x '!malo'; echo malo >> node_modules/x/.git/config; true"
  x.a({ plan: [tarea('uno')], hacer: { 1: `echo '${JSON.stringify({ scripts: { build } }).replaceAll("'", "'\\''")}' > package.json; ${listo}` } })
  await empezar(x)
  await x.hasta(quieto)
  expect(x.hay('dist')).toBe(true)
  expect(x.hay('.git/hooks/post-commit')).toBe(false)
  for (const f of ['.git/config', 'node_modules/x/.git/config']) expect(readFileSync(join(x.d, f), 'utf8')).not.toContain('malo')
}))

it('una piensa y la otra escribe: el error vuelve a la que escribe, revisan de a varias, y lo que no calza no aprueba', () => conDos('orquesta', async (x) => {
  const plan = [tarea('uno'), tarea('dos'), tarea('tres', { delicada: true })]
  const todas = (...vs: object[]) => di('claude', JSON.stringify({ veredictos: vs }))
  // la primera vez contesta por una tarea que no le tocaba
  x.a({
    plan, hacer: { 3: `${escribe('src/tres.txt')}; ${di('claude', 'listo')}` },
    varias: `if [ "$(ls -A . | grep -c nada)" = 0 ]; then ${todas({ tarea: 1, veredicto: 'aprueba', porque: '' }, { tarea: 9, veredicto: 'aprueba', porque: '' })}; fi`,
  })
  const listo = di('opencode', 'listo')
  x.b({ hacer: { 1: `if grep -q "error TS2304" pedido.log; then ${arma}; else ${rompe}; fi; ${escribe('src/uno.txt')}; ${listo}`, 2: `${escribe('src/dos.txt')}; ${listo}` } })
  await empezar(x, { forma: 'orquestacion', delicadasConB: false })
  const e = await x.hasta(quieto)
  expect([e.estado, e.forma, estados(e)]).toEqual(['terminada', 'orquestacion', ['aprobada', 'aprobada', 'aprobada']])
  // el grupo no valió, y después cada una se revisó sola
  expect(e.tareas.map((t: any) => t.intentos.map((i: any) => [i.quien, i.que, i.final, i.grupo?.length ?? 1]))).toEqual([
    [['b', 'hacer', 'no_compila', 1], ['b', 'hacer', 'bien', 1], ['a', 'revisar', 'respuesta_mala', 2], ['a', 'revisar', 'bien', 1]],
    [['b', 'hacer', 'bien', 1], ['a', 'revisar', 'respuesta_mala', 2], ['a', 'revisar', 'bien', 1]],
    [['a', 'hacer', 'bien', 1]],
  ])
}), 60_000)

it('revisar varias: vale si calza, no puede escribir, y lo de la app que no se toca se cuida igual', () => conDos('orquesta-varias', async (x) => {
  ponDatos(x)
  const plan = [tarea('uno', { noTocar: ['datos'] }), tarea('dos')]
  const vs = di('claude', JSON.stringify({ veredictos: [{ tarea: 2, veredicto: 'corrige', porque: 'Falta el borde' }, { tarea: 1, veredicto: 'aprueba', porque: 'Bien' }] }))
  x.a({ plan, varias: `echo mala > datos/app.db; echo x > src/colado.txt; ${vs}` })
  const listo = di('opencode', 'listo')
  x.b({ hacer: { 1: `${escribe('src/uno.txt')}; ${listo}`, 2: `${escribe('src/dos.txt')}; ${listo}` }, corregir: `cp pedido.log src/pidio.txt; ${listo}` })
  await empezar(x, { forma: 'orquestacion' })
  const e = await x.hasta(quieto)
  expect(leeDatos(x)).toBe('pedidos')
  expect(x.hay('src/colado.txt')).toBe(false)
  if (process.env.PUZEL_SIN_ENCIERRO) return
  expect([e.estado, estados(e)]).toEqual(['terminada', ['aprobada', 'aprobada']])
  expect(e.tareas[1].intentos.map((i: any) => [i.quien, i.que, i.nota])).toEqual([['b', 'hacer', ''], ['a', 'revisar', 'Falta el borde'], ['b', 'corregir', ''], ['a', 'revisar', '']])
  expect(readFileSync(join(x.d, 'src/pidio.txt'), 'utf8')).toContain('Falta el borde')
}), 60_000)

it('la IA de este computador puede ser cualquiera de las dos, y no tiene cupo que comparar', () => {
  const [local, otra] = ['local/ollama-11434/qwen3:8b', 'local/ollama-11434/gemma3'].map((modelo) => ({ agente: 'opencode' as const, modelo }))
  const cupos = [local, otra, DOS.a, DOS.b].map((y) => cupoDe(y as any))
  expect(new Set(cupos).size).toBe(4)
  expect(cupoDe(local!)).toBe(cupoDe({ ...local! }))
})
it('con la IA de este computador, preguntar el cupo no inventa ni sale a ninguna parte', async () => {
  expect(await leerCupo('opencode', 'local/ollama-11434/qwen3:8b')).toEqual({ seguro: false })
})

it('una tarea corregida después de otras y devuelta: se saca solo lo suyo, lo de las otras queda', () => conDos('tramos', async (x) => {
  const listo = di('opencode', 'listo')
  const v = (tarea: number, veredicto: string, porque = '') => ({ tarea, veredicto, porque })
  x.a({
    plan: [tarea('uno'), tarea('dos'), tarea('tres')],
    varias: di('claude', JSON.stringify({ veredictos: [v(1, 'corrige', 'Falta algo'), v(2, 'aprueba'), v(3, 'aprueba')] })),
    revisar: `if [ -f src/corregido.txt ]; then ${di('claude', '{"veredicto":"devuelve","porque":"No sirve"}')}; else ${di('claude', '{"veredicto":"aprueba","porque":""}')}; fi`,
  })
  const hacer = (n: string) => `${escribe(`src/${n}.txt`)}; ${listo}`
  x.b({ hacer: { 1: `if grep -q "No sirve" pedido.log; then ${escribe('src/rehecha.txt')}; else ${escribe('src/uno.txt')}; fi; ${listo}`, 2: hacer('dos'), 3: hacer('tres') }, corregir: `${escribe('src/corregido.txt')}; ${listo}` })
  await empezar(x, { forma: 'orquestacion' })
  const e = await x.hasta(quieto)
  expect([e.estado, estados(e)]).toEqual(['terminada', ['aprobada', 'aprobada', 'aprobada']])
  expect(e.tareas[0].intentos.map((i: any) => `${i.quien} ${i.que}`)).toEqual(['b hacer', 'a revisar', 'b corregir', 'a revisar', 'b hacer', 'a revisar'])
  expect(['uno', 'corregido', 'dos', 'tres', 'rehecha'].map((n) => x.hay(`src/${n}.txt`))).toEqual([false, false, true, true, true])
}), 60_000)

it('una piensa y la otra escribe: lo delicado también lo escribe la otra, y se revisa solo, apenas termina', () => conDos('orquesta-delicada', async (x) => {
  x.a({ plan: [tarea('uno', { delicada: true }), tarea('dos')] })
  const hacer = (n: string) => `${escribe(`src/${n}.txt`)}; ${di('opencode', 'listo')}`
  x.b({ hacer: { 1: hacer('uno'), 2: hacer('dos') } })
  await empezar(x, { forma: 'orquestacion' })
  const e = await x.hasta(quieto)
  expect([e.estado, e.opciones.delicadasConB, estados(e)]).toEqual(['terminada', true, ['aprobada', 'aprobada']])
  expect(e.tareas.map((t: any) => t.intentos.map((i: any) => `${i.quien} ${i.que} ${i.grupo?.length ?? 1}`))).toEqual([['b hacer 1', 'a revisar 1'], ['b hacer 1', 'a revisar 1']])
  // la delicada se revisó antes de que partiera la siguiente
  expect(e.tareas[0].intentos[1].empezo).toBeLessThanOrEqual(e.tareas[1].intentos[0].empezo)
}), 60_000)
