import { spawn } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loLlevaOtro, soltarCandado, tomarCandado } from '../src/equipo/candado'
import { archivoDe, CuadernoDanado, guardarCuaderno, leerCuaderno, nuevoCuaderno, type Cuaderno, type Final, type Intento } from '../src/equipo/cuaderno'
import { cuidar, retomarCuidado } from '../src/equipo/cuidado'
import { deGo, delAvisoClaude, delCodex, delUsoClaude, leerCupo } from '../src/equipo/cupo'
import { aplicar, decidir, type Evento } from '../src/equipo/director'
import { calza, esDelicada, leerPlan, leerTareas, leerVeredicto, leerVeredictos, pedidoPlan, prohibidos } from '../src/equipo/pedidos'

afterEach(() => (vi.unstubAllEnvs(), vi.unstubAllGlobals()))
const V = (n: number) => n.toString(16).padStart(40, '0')
const H = 3_600_000
/** se vuelve un minuto después de la hora que dio el servicio */
const M = 60_000
const T0 = 1_800_000_000_000
let v = 1
/** Un trabajo ya aprobado, con esas tareas. */
function trabajo(tareas: object[], opciones = {}): Cuaderno {
  const c = nuevoCuaderno({ app: 'cafe', pedido: 'algo', a: { agente: 'claude', modelo: 'opus' }, b: { agente: 'opencode', modelo: 'x' }, opciones: { tope: 1, delicadasConB: false, retomarSola: false, ...opciones }, buena: { reglas: { cumple: 9, total: 10 }, detalles: 0 }, ahora: T0 })
  const ts = leerTareas(tareas.map((t) => ({ titulo: 'Título', que: 'algo', comoSeSabe: 'se ve', ...t })))!
  return aplicar({ ...c, estado: 'por_aprobar', tareas: ts }, { tipo: 'aprobado' }, T0)
}
const con = (c: Cuaderno, ...es: Evento[]) => es.reduce((x, e) => aplicar(x, e, T0), c)
/** Hace lo que dice el director y lo termina así. */
function turno(c: Cuaderno, final: Final, x: Partial<Intento> & { veredicto?: 'aprueba' | 'corrige' | 'devuelve' } = {}, ahora = T0): Cuaderno {
  const o = decidir(c, ahora)
  if (o.hacer !== 'lanzar') throw new Error(`no lanza: ${JSON.stringify(o)}`)
  const antes = V(v++)
  c = aplicar(c, { tipo: 'lanzado', que: o.que, quien: o.quien, tarea: o.tarea, antes, costo: 0, tokens: 0 }, ahora)
  expect(decidir(c, ahora)).toEqual({ hacer: 'nada' }) // nunca dos a la vez
  const { veredicto, ...i } = x
  const cambio = !['sin_cambios', 'respuesta_mala'].includes(final) && o.que !== 'revisar'
  const intento: Intento = { que: o.que, quien: o.quien, ia: c[o.quien], empezo: ahora, termino: ahora, antes, despues: V(v++), archivos: cambio ? ['src/a.ts'] : [], compila: cambio ? final !== 'no_compila' : null, medida: null, costo: 0, tokens: 0, final, nota: 'nota', ...i }
  return aplicar(c, { tipo: 'fin', intento, ...(veredicto ? { veredicto: { veredicto, porque: 'porque sí' } } : {}) }, ahora)
}
const sinA = (c: Cuaderno, vuelve = T0 + H) => con(c, { tipo: 'cupo', quien: 'a', cupo: { usado: 100, vuelve, ventana: 300, seguro: true } })
const sigue = (c: Cuaderno, ahora = T0) => decidir(c, ahora)

it('la principal hace todo mientras tenga cupo, y al 90 % entrega', () => {
  let c = trabajo([{}, {}])
  c = turno(c, 'bien')
  expect(c.tareas[0]!.estado).toBe('aprobada')
  expect(sigue(c)).toMatchObject({ que: 'hacer', quien: 'a', tarea: 2 })
  expect(sigue(con(c, { tipo: 'cupo', quien: 'a', cupo: { usado: 89, seguro: true } }))).toMatchObject({ quien: 'a' })
  c = con(c, { tipo: 'cupo', quien: 'a', cupo: { usado: 90, vuelve: T0 + H, seguro: true } })
  expect(sigue(c)).toMatchObject({ quien: 'b', tarea: 2 })
  // y cuando vuelve, sigue ella
  expect(sigue(c, T0 + H + M)).toMatchObject({ quien: 'a' })
})
it('un servicio que no dice cuánto queda no cambia nada', () => {
  const c = trabajo([{}])
  expect(con(c, { tipo: 'cupo', quien: 'a', cupo: { seguro: false } }).cupo.a).toBeNull()
})
it('lo cortado sigue si compila; si no, se parte de la última versión buena, sea quien sea', () => {
  const bien = turno(trabajo([{}]), 'sin_cupo', { compila: true })
  expect(bien.tareas[0]).toMatchObject({ empezada: true, estado: 'por_hacer' })
  expect(sigue(bien)).toMatchObject({ hacer: 'lanzar', quien: 'b', tarea: 1 })
  const mal = turno(trabajo([{}]), 'sin_cupo', { compila: false })
  const o = sigue(mal)
  expect(o).toEqual({ hacer: 'regresar', tarea: 1, version: mal.tareas[0]!.intentos[0]!.antes })
  expect(sigue(con(mal, { tipo: 'regresado', tarea: 1 }))).toMatchObject({ quien: 'b' })
  // aunque se pause o se detenga, la app no queda rota
  expect(sigue(con(mal, { tipo: 'parar', motivo: 'persona' }))).toMatchObject({ hacer: 'regresar' })
  expect(sigue(con(mal, { tipo: 'detener' }))).toMatchObject({ hacer: 'regresar' })
})
it('lo que no compila lo arregla la misma IA; al cambiar de IA o rendirse, se vuelve a lo bueno', () => {
  let c = turno(sinA(trabajo([{}, {}])), 'no_compila')
  const bueno = c.tareas[0]!.rota!.volver
  expect(sigue(c)).toMatchObject({ hacer: 'lanzar', quien: 'b', tarea: 1 })
  // si A volvió, no parte de lo roto
  expect(sigue(c, T0 + H + M)).toMatchObject({ hacer: 'regresar', version: bueno })
  c = turno(c, 'no_compila')
  expect(c.tareas[0]!.rota!.volver).toBe(bueno)
  expect(sigue(c)).toMatchObject({ hacer: 'regresar', version: bueno })
  // dos fallas: esa queda para A, y B sigue con la otra
  c = con(c, { tipo: 'regresado', tarea: 1 })
  expect(sigue(c)).toMatchObject({ quien: 'b', tarea: 2 })
})
it('las delicadas y lo que depende de ellas esperan a la principal, salvo que la persona diga otra cosa', () => {
  const ts = [{ que: 'Cambia los permisos de administración' }, { necesita: [1] }, {}]
  let c = sinA(trabajo(ts))
  expect(c.tareas[0]!.delicada).toBe(true)
  expect(sigue(c)).toMatchObject({ quien: 'b', tarea: 3 })
  c = turno(c, 'bien')
  expect(c.tareas[2]!.estado).toBe('sin_revisar')
  expect(sigue(c)).toEqual({ hacer: 'esperar', hasta: T0 + H + M })
  // al volver: primero revisa lo de la otra
  expect(sigue(c, T0 + H + M)).toMatchObject({ que: 'revisar', quien: 'a', tarea: 3 })
  expect(sigue(sinA(trabajo(ts, { delicadasConB: true })))).toMatchObject({ quien: 'b', tarea: 1 })
})
it('la revisión aprueba, manda a corregir o devuelve; y si no se puede sacar, se corrige encima', () => {
  const hecha = () => {
    const c = turno(sinA(trabajo([{}, {}])), 'bien')
    return con(c, { tipo: 'pasar', a: 'a' })
  }
  expect(turno(hecha(), 'bien', { veredicto: 'aprueba' }).tareas[0]!.estado).toBe('aprobada')
  let c = turno(hecha(), 'bien', { veredicto: 'corrige' })
  expect(sigue(c)).toMatchObject({ que: 'corregir', quien: 'a', tarea: 1 })
  c = turno(c, 'bien')
  expect(c.tareas[0]).toMatchObject({ estado: 'aprobada' })
  c = turno(hecha(), 'bien', { veredicto: 'devuelve' })
  expect(sigue(c)).toEqual({ hacer: 'deshacer', tarea: 1 })
  expect(sigue(con(c, { tipo: 'deshecho', tarea: 1, bien: true }))).toMatchObject({ que: 'hacer', quien: 'a', tarea: 1 })
  expect(sigue(con(c, { tipo: 'deshecho', tarea: 1, bien: false }))).toMatchObject({ que: 'corregir', tarea: 1 })
  // sin veredicto que calce no hay aprobación
  expect(turno(hecha(), 'respuesta_mala').tareas[0]!.estado).toBe('sin_revisar')
})
it('no hay ciclos sin fin: dos fallas, tope de gasto y tope de lanzamientos', () => {
  let c = turno(turno(trabajo([{}]), 'sin_cambios'), 'sin_cambios')
  expect(sigue(c)).toMatchObject({ hacer: 'parar', motivo: 'trabada', tarea: 1 })
  c = con(c, { tipo: 'parar', motivo: 'trabada', tarea: 1 }, { tipo: 'seguir' })
  expect(sigue(c)).toMatchObject({ hacer: 'lanzar' })
  c = turno(trabajo([{}, {}]), 'bien', { costo: 1.2 })
  expect(sigue(c)).toMatchObject({ hacer: 'parar', motivo: 'gasto' })
  // solo la persona sube el tope
  const parada = con(c, { tipo: 'parar', motivo: 'gasto' })
  expect(sigue(con(parada, { tipo: 'seguir', sola: true }))).toMatchObject({ hacer: 'parar', motivo: 'gasto' })
  expect(con(parada, { tipo: 'seguir' }).hastaCosto).toBeCloseTo(2.2)
  // un servicio que corta siempre y siempre dice que ya volvió
  let n = 0
  for (c = trabajo([{}]); sigue(c, T0 + n * H).hacer === 'lanzar' && n < 100; n++) c = turno(sinA(c, T0 + n * H - M), 'sin_cupo', { compila: true }, T0 + n * H)
  expect(n).toBeLessThan(15)
})
it('las dos sin cupo: espera a la primera que pueda hacer algo; sin hora, espera a la persona', () => {
  let c = sinA(trabajo([{}]), T0 + 5 * H)
  c = con(c, { tipo: 'cupo', quien: 'b', cupo: { usado: 100, vuelve: T0 + 2 * H, seguro: true } })
  expect(sigue(c)).toEqual({ hacer: 'esperar', hasta: T0 + 2 * H + M })
  c = turno(turno(trabajo([{}]), 'sin_cupo', { compila: true }), 'sin_cupo', { compila: true })
  expect(sigue(c)).toEqual({ hacer: 'esperar', hasta: null })
  c = con(c, { tipo: 'espera', hasta: null })
  // sola no puede inventar que volvió; la persona sí
  expect(sigue(con(c, { tipo: 'seguir', sola: true }))).toMatchObject({ hacer: 'esperar' })
  expect(sigue(con(c, { tipo: 'seguir' }))).toMatchObject({ hacer: 'lanzar', quien: 'a' })
})
it('recién cortada, que el servicio diga que queda cupo no basta', () => {
  const c = turno(trabajo([{}]), 'sin_cupo', { compila: true })
  const dice = { tipo: 'cupo', quien: 'a', cupo: { usado: 40, seguro: true } } as const
  expect(sigue(con(c, dice))).toMatchObject({ quien: 'b' })
  expect(decidir(aplicar(c, dice, T0 + H), T0 + H)).toMatchObject({ quien: 'a' })
})
it('«pasar a la otra» manda, hasta que la otra no tenga qué hacer', () => {
  let c = con(trabajo([{}, { que: 'pagos' }]), { tipo: 'pasar', a: 'b' })
  expect(sigue(c)).toMatchObject({ quien: 'b', tarea: 1 })
  c = turno(c, 'bien')
  expect(sigue(c)).toMatchObject({ que: 'revisar', quien: 'a' })
})

it('lee el plan y el veredicto solo si calzan', () => {
  const t = { titulo: 'Botón', que: 'Pon un botón', noTocar: ['./servidor/'], comoSeSabe: 'se ve', delicada: false, necesita: [] }
  expect(leerPlan('Aquí va:\n```json\n' + JSON.stringify({ tareas: [t] }) + '\n```')![0]).toMatchObject({ id: 1, noTocar: ['servidor'], delicada: false })
  for (const mala of [{ ...t, comoSeSabe: '' }, { ...t, noTocar: ['../otra'] }, { ...t, noTocar: ['**'] }, { ...t, necesita: [1] }, { ...t, noTocar: 'x' }]) expect(leerPlan(JSON.stringify({ tareas: [mala] }))).toBeNull()
  expect(leerPlan('listo')).toBeNull()
  expect(leerPlan('{"tareas":[]}')).toBeNull()
  // la IA no puede quitarle lo delicado; la persona sí
  const pago = { ...t, que: 'Cambia los pagos con reembolso' }
  expect(leerTareas([pago])![0]!.delicada).toBe(true)
  expect(leerTareas([pago], true)![0]!.delicada).toBe(false)
  expect([esDelicada('Pon tarjetas de producto'), esDelicada('Pide la contraseña')]).toEqual([false, true])
  expect(leerVeredicto('{"veredicto":"aprueba"}')).toEqual({ veredicto: 'aprueba', porque: '' })
  expect(leerVeredicto('{"veredicto":"devuelve"}')).toBeNull()
  expect(leerVeredicto('{"veredicto":"perfecto","porque":"x"}')).toBeNull()
  expect(prohibidos(['servidor/a.ts', 'servidores.ts', 'src/x/pago.css', 'src/pago.css'], ['servidor', 'src/*.css'])).toEqual(['servidor/a.ts', 'src/pago.css'])
})
it('el cupo de Codex: manda el más lleno, y entre llenos el que vuelve después', () => {
  const w = (usedPercent: number, resetsAt: number, windowDurationMins: number) => ({ usedPercent, resetsAt, windowDurationMins })
  expect(delCodex({ rateLimits: { primary: w(95, 100, 300), secondary: w(20, 900, 10080) } })).toEqual({ usado: 95, vuelve: 100_000, ventana: 300, seguro: true })
  expect(delCodex({ rateLimits: { primary: w(100, 100, 300), secondary: w(100, 900, 10080) } })).toMatchObject({ vuelve: 900_000, ventana: 10080 })
  // lo que diga de si se puede usar manda sobre el porcentaje
  expect(delCodex({ rateLimits: { primary: w(80, 100, 43200) }, ordinaryUsageAllowed: false })).toMatchObject({ usado: 100, ventana: 43200 })
  for (const x of [null, {}, { rateLimits: { primary: null } }, { rateLimits: { primary: { usedPercent: 'x' } } }]) expect(delCodex(x)).toEqual({ seguro: false })
})
it('el cupo de Claude: lo que contesta /usage y lo que avisa mientras trabaja', () => {
  const limite = (kind: string, percent: number, resets_at: string, scope: unknown = null) => ({ kind, percent, resets_at, scope })
  const uso = (...limits: object[]) => ['{"type":"system"}', 'no es json', JSON.stringify({ type: 'result', result: 'Uso', usage_report: { rate_limits: { limits } } })].join('\n')
  const [hoy, lunes] = ['2026-12-23T10:00:00+00:00', '2026-12-30T01:00:00+00:00']
  expect(delUsoClaude(uso(limite('session', 32, hoy), limite('weekly_all', 7, lunes)))).toEqual({ usado: 32, vuelve: Date.parse(hoy), ventana: 300, seguro: true })
  // el de un modelo cuenta solo para ese
  const conFable = uso(limite('session', 32, hoy), limite('weekly_scoped', 100, lunes, { model: 'Fable' }))
  expect([delUsoClaude(conFable, 'opus').usado, delUsoClaude(conFable, 'fable').usado]).toEqual([32, 100])
  for (const x of ['', '{}', uso()]) expect(delUsoClaude(x)).toEqual({ seguro: false })
  const aviso = (x: object) => delAvisoClaude(JSON.stringify({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', resetsAt: 1798020000, rateLimitType: 'five_hour', isUsingOverage: false, unifiedWindows: { five_hour: { utilization: 0.2, resetsAt: 1798020000, status: 'allowed' }, seven_day: { utilization: 0.05, resetsAt: 1798592400, status: 'allowed' } }, ...x } }))
  expect(aviso({})).toEqual({ cupo: { usado: 20, vuelve: 1798020000_000, ventana: 300, seguro: true }, cobra: false })
  expect(aviso({ status: 'rejected' })).toMatchObject({ cupo: { usado: 100 } })
  expect(aviso({ isUsingOverage: true })!.cobra).toBe(true)
  // sin lo que no está documentado, sigue sirviendo o no se sabe
  expect(aviso({ unifiedWindows: undefined })!.cupo).toEqual({ seguro: false })
  expect(delAvisoClaude('{"type":"text","texto":"rate_limit_event"}')).toBeNull()
})
it('el cupo de OpenCode Go: la clave va solo a su servicio y nunca aparece en lo que falla', async () => {
  const j = { usage: { rolling: { status: 'ok', percent: 0, resetsAt: '2026-12-23T10:00:00Z' }, weekly: { status: 'ok', percent: 40, resetsAt: '2026-12-28T00:00:00Z' }, monthly: { status: 'ok', percent: 12, resetsAt: '2027-01-10T00:00:00Z' } } }
  expect(deGo(j)).toEqual({ usado: 40, vuelve: Date.parse('2026-12-28T00:00:00Z'), ventana: 10080, seguro: true })
  // con 0 % la hora no significa nada
  expect(deGo({ usage: { rolling: j.usage.rolling } })).toEqual({ usado: 0, ventana: 300, seguro: true })
  expect(deGo({ error: {} })).toEqual({ seguro: false })
  const casa = mkdtempSync(join(tmpdir(), 'puzel-go-'))
  mkdirSync(join(casa, 'opencode'))
  writeFileSync(join(casa, 'opencode', 'auth.json'), JSON.stringify({ 'opencode-go': { type: 'api', key: 'CLAVE-DE-MENTIRA' } }))
  vi.stubEnv('XDG_DATA_HOME', casa)
  const pedidos: [string, any][] = []
  let contesta: () => Response = () => Response.json(j)
  vi.stubGlobal('fetch', async (u: string, o: any) => (pedidos.push([u, o]), contesta()))
  expect(await leerCupo('opencode', 'opencode-go/hy4-flash')).toMatchObject({ usado: 40, seguro: true })
  expect(pedidos).toMatchObject([['https://opencode.ai/inference/go/v1/usage', { redirect: 'error', headers: { authorization: 'Bearer CLAVE-DE-MENTIRA' } }]])
  // los gratis no lo dicen, y ni se pregunta
  expect(await leerCupo('opencode', 'opencode/x-free')).toEqual({ seguro: false })
  expect(pedidos).toHaveLength(1)
  for (const mala of [() => new Response('no', { status: 401 }), () => new Response('<html>'), () => { throw new Error('Bearer CLAVE-DE-MENTIRA') }]) {
    contesta = mala
    expect(await leerCupo('opencode', 'opencode-go/hy4-flash')).toEqual({ seguro: false })
  }
})
it('el cuaderno se guarda entero, aguanta un archivo dañado y nunca lo pisa', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'puzel-cuaderno-'))
  expect(leerCuaderno(raiz, 'cafe')).toBeNull()
  const c = turno(trabajo([{}]), 'bien')
  guardarCuaderno(raiz, c)
  expect(leerCuaderno(raiz, 'cafe')).toEqual(c)
  const f = archivoDe(raiz, 'cafe')
  writeFileSync(f, readFileSync(f, 'utf8').slice(0, 300))
  expect(leerCuaderno(raiz, 'cafe')).toEqual(c)
  guardarCuaderno(raiz, c)
  const quedan = readdirSync(join(raiz, '.puzel', 'equipo'))
  expect([quedan.length, quedan.some((x) => x.includes('.danado-')), quedan.some((x) => x.endsWith('.tmp'))]).toEqual([3, true, false])
  // uno de otra app, o con un estado inventado, no vale
  for (const x of [{ ...c, app: 'otra' }, { ...c, estado: 'lista' }]) for (const g of [f, f.replace('.json', '.copia.json')]) writeFileSync(g, JSON.stringify(x))
  expect(() => leerCuaderno(raiz, 'cafe')).toThrow(CuadernoDanado)
})
it('un solo Puzel lleva cada app, y si murió se cierra la IA que dejó', async () => {
  const raiz = mkdtempSync(join(tmpdir(), 'puzel-candado-'))
  mkdirSync(join(raiz, '.puzel', 'equipo'), { recursive: true })
  const f = join(raiz, '.puzel', 'equipo', 'cafe.candado')
  expect(await tomarCandado(raiz, 'cafe')).toBe(true)
  expect(await tomarCandado(raiz, 'cafe')).toBe(false)
  soltarCandado(raiz, 'cafe')
  expect(existsSync(f)).toBe(false)
  const inicio = (pid: number) => readFileSync(`/proc/${pid}/stat`, 'utf8').replace(/^.*\) /, '').split(' ')[19]!
  const h = spawn('sleep', ['60'], { detached: true, stdio: 'ignore' })
  const fin = new Promise((ok) => h.once('exit', (_c, s) => ok(s)))
  try {
    // lo tiene otro proceso vivo
    writeFileSync(f, JSON.stringify({ motor: { pid: h.pid, inicio: inicio(h.pid!) } }))
    expect([await tomarCandado(raiz, 'cafe'), loLlevaOtro(raiz, 'cafe')]).toEqual([false, true])
    // el motor murió (su número lo usa otro) y su IA sigue trabajando
    writeFileSync(f, JSON.stringify({ motor: { pid: process.pid, inicio: '1' }, agente: { pid: h.pid, inicio: inicio(h.pid!) } }))
    expect(await tomarCandado(raiz, 'cafe')).toBe(true)
    expect(await fin).toBe('SIGKILL')
  } finally {
    h.kill('SIGKILL')
  }
  soltarCandado(raiz, 'cafe')
})

it('los comodines de «no tocar» calzan bien, y ninguno deja a Puzel calculando', () => {
  const si = [['datos/a.db', 'datos'], ['pagos/x.ts', '**/pagos'], ['src/a/pagos/x.ts', '**/pagos'], ['src/a/b.ts', 'src/**.ts'], ['src/b.ts', 'src/**/*.ts'], ['src/a/c/b.ts', 'src/**/*.ts'], ['.env.local', '.env*'], ['a/b', 'a/*'], ['ñandú/a', 'ñand*']]
  const no = [['datos2/a.db', 'datos'], ['src/mispagos/x.ts', '**/pagos'], ['src/a/b.ts', 'src/*.ts'], ['src/b.tsx', 'src/**/*.ts'], ['a', 'a/*'], ['x.env', '.env*']]
  expect(si.filter(([r, p]) => !calza(r!, p!))).toEqual([])
  expect(no.filter(([r, p]) => calza(r!, p!))).toEqual([])
  const antes = performance.now()
  expect(calza(`${'a'.repeat(4000)}/b`, `${'**a'.repeat(60)}c`)).toBe(false)
  expect(performance.now() - antes).toBeLessThan(2000)
  const t = { titulo: 'x', que: 'x', comoSeSabe: 'x' }
  expect(leerTareas([{ ...t, noTocar: ['*a*a*a*a*a*a'] }])).not.toBeNull()
  expect(leerTareas([{ ...t, noTocar: ['*a*a*a*a*a*a*a'] }])).toBeNull()
})
it('lo que Git no guarda: se sabe si cambió, y se repone. También después de un reinicio', () => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-cuidar-'))
  const en = join(mkdtempSync(join(tmpdir(), 'puzel-base-')), '.puzel', 'equipo', 'cafe')
  const pon = (f: string, x: string) => (mkdirSync(dirname(join(d, f)), { recursive: true }), writeFileSync(join(d, f), x))
  const lee = (f: string) => readFileSync(join(d, f), 'utf8')
  const nada = { cambio: [], perdido: [], aparte: '' }
  pon('.env', 'CLAVE=1'), pon('datos/app.db', 'pedidos'), pon('datos/fotos/1.png', 'foto'), pon('src/a.ts', 'a'), pon('otro.db', 'x'), pon('node_modules/p/.env', 'x')
  chmodSync(join(d, '.env'), 0o600)
  const no = ['**/.env', 'datos', 'src', 'no-existe']
  const c = cuidar(d, en, V(1), new Set(['src/a.ts']), no)
  expect(c.montar).toEqual(['datos', 'src', '.env'])
  // las copias traen claves: solo para esta persona
  const modo = (f: string) => statSync(join(en, f)).mode & 0o777
  expect([modo('.'), modo('base.json'), modo('copias'), ...readdirSync(join(en, 'copias')).map((x) => modo(`copias/${x}`))]).toEqual([0o700, 0o600, 0o700, 0o600, 0o600, 0o600])
  expect(c.revisar()).toEqual(nada)
  chmodSync(join(d, '.env'), 0o644)
  expect([c.revisar().cambio, statSync(join(d, '.env')).mode & 0o777]).toEqual([['.env'], 0o600])
  const cambia = () => (pon('.env', 'CLAVE=2'), chmodSync(join(d, '.env'), 0o000), pon('datos/nuevo.db', 'n'), pon('src/a.ts', 'b'), rmSync(join(d, 'datos/fotos'), { recursive: true }))
  const vuelta = () => [lee('.env'), lee('datos/fotos/1.png'), existsSync(join(d, 'datos/nuevo.db')), lee('src/a.ts')]
  cambia()
  // lo que sí guarda Git (src/a.ts) lo miden las versiones
  expect(c.revisar()).toEqual({ ...nada, cambio: ['.env', 'datos/fotos/1.png', 'datos/nuevo.db'] })
  expect(vuelta()).toEqual(['CLAVE=1', 'foto', false, 'b'])
  // se apagó: otro Puzel lo compara con lo que quedó en el disco, y no pisa lo que había
  cambia()
  const r = retomarCuidado(d, en, V(1), no)!.revisar(true)
  expect([r.cambio, r.perdido, vuelta()]).toEqual([['.env', 'datos/fotos/1.png', 'datos/nuevo.db'], [], ['CLAVE=1', 'foto', false, 'b']])
  expect([readFileSync(join(r.aparte, '.env'), 'utf8'), readFileSync(join(r.aparte, 'datos/nuevo.db'), 'utf8')]).toEqual(['CLAVE=2', 'n'])
  // y si se apaga otra vez, ya repuesto y sin anotar el resultado, no parece que no pasó nada
  expect(retomarCuidado(d, en, V(1), no)!.revisar(true)).toEqual(r)
  // las copias quedan a mano con sus nombres, también después de olvidar
  const copias = c.dejarCopias()
  expect([readFileSync(join(copias, '.env'), 'utf8'), readFileSync(join(copias, 'datos/fotos/1.png'), 'utf8'), statSync(join(copias, '.env')).mode & 0o777]).toEqual(['CLAVE=1', 'foto', 0o600])
  // la de otro turno, otra lista o dañada no sirve; sin nada que cuidar no hace falta
  expect([retomarCuidado(d, en, V(2), no), retomarCuidado(d, en, V(1), ['datos']), retomarCuidado(d, en, V(2), [])?.revisar()]).toEqual([null, null, nada])
  // una copia cambiada no se usa
  writeFileSync(join(en, 'copias', '0'), 'otra cosa')
  pon('.env', 'CLAVE=3')
  expect(c.revisar().perdido).toEqual(['.env'])
  c.olvidar()
  expect(readFileSync(join(copias, 'datos/app.db'), 'utf8')).toBe('pedidos')
  expect([retomarCuidado(d, en, V(1), no), readdirSync(en).every((x) => x.startsWith('apartado-'))]).toEqual([null, true])
  // de uno muy grande no se guarda copia: se dice que no se pudo reponer
  pon('datos/grande.db', 'x'.repeat(2_100_000))
  const g = cuidar(d, en, V(3), new Set(), ['datos'])
  pon('datos/grande.db', 'y'.repeat(2_100_000))
  expect(g.revisar()).toMatchObject({ cambio: ['datos/grande.db'], perdido: ['datos/grande.db'] })
})
it('«no tocar»: se escribe de una sola forma, y lo que no se entiende no vale', () => {
  const lee = (noTocar: string[], hay: string[] = []) => leerTareas([{ titulo: 'x', que: 'x', comoSeSabe: 'x', noTocar }], false, (r) => hay.includes(r))?.[0]!.noTocar ?? null
  expect(lee(['./datos//', 'a/./b//c', '/.env', '', ' '])).toEqual(['datos', 'a/b/c', '.env'])
  for (const mala of ['a/../b', '..', '.', './/', 'a\nb', 'src/{a,b}.ts', 'a?.ts', 'src/[ab].ts', '!src', 'src\\a.ts']) expect([mala, lee([mala])]).toEqual([mala, null])
  expect(lee(['app/[id]', 'app/[id]/*.ts'], ['app/[id]'])).toEqual(['app/[id]', 'app/[id]/*.ts'])
  expect(lee(['*/[id]'], ['*/[id]'])).toBeNull()
})
it('si la principal no puede planificar, planifica la de repuesto; se espera solo si no puede ninguna', () => {
  const c = nuevoCuaderno({ app: 'cafe', pedido: 'algo', a: { agente: 'claude', modelo: 'opus' }, b: { agente: 'opencode', modelo: 'x' }, opciones: { tope: 1, delicadasConB: false, retomarSola: false }, buena: { reglas: null, detalles: 0 }, ahora: T0 })
  const cupo = (quien: 'a' | 'b', h: number): Evento => ({ tipo: 'cupo', quien, cupo: { usado: 99, vuelve: T0 + h * H, seguro: true } })
  expect(sigue(con(c, cupo('a', 3)))).toEqual({ hacer: 'lanzar', que: 'planificar', quien: 'b' })
  expect(sigue(con(c, cupo('b', 3)))).toMatchObject({ quien: 'a' })
  expect(sigue(con(c, cupo('a', 3), cupo('b', 2)))).toEqual({ hacer: 'esperar', hasta: T0 + 2 * H + M })
})
it('la que toma la persona no la hace ninguna IA; cuando solo queda eso, se avisa', () => {
  let c = con(trabajo([{}, {}, { necesita: [1] }]), { tipo: 'marcar', tarea: 1, como: 'mia' })
  expect(sigue(c)).toMatchObject({ hacer: 'lanzar', tarea: 2 })
  c = turno(c, 'bien')
  expect(sigue(c)).toEqual({ hacer: 'parar', motivo: 'te_toca', tarea: 1 })
  // también si ninguna IA tiene cupo: no hay a quién esperar
  expect(sigue(sinA(c))).toMatchObject({ motivo: 'te_toca' })
  c = con(c, { tipo: 'parar', motivo: 'te_toca', tarea: 1 })
  // la devuelve, o dice que ya la hizo
  expect(sigue(con(c, { tipo: 'marcar', tarea: 1, como: 'por_hacer' }, { tipo: 'seguir' }))).toMatchObject({ tarea: 1 })
  expect(sigue(con(c, { tipo: 'marcar', tarea: 1, como: 'aprobada' }, { tipo: 'seguir', sola: true }))).toMatchObject({ tarea: 3 })
})
it('la persona puede cambiar una tarea que falta, y lo que falló antes ya no cuenta', () => {
  const como = { titulo: 'Otra', que: 'Haz otra cosa', noTocar: [], comoSeSabe: 'se ve', delicada: false }
  let c = turno(turno(trabajo([{}]), 'sin_cambios'), 'sin_cambios')
  c = con(c, { tipo: 'parar', motivo: 'trabada', tarea: 1 }, { tipo: 'cambiar', tarea: 1, como })
  expect(c.tareas[0]).toMatchObject({ ...como, perdonados: 2 })
  expect(sigue(con(c, { tipo: 'seguir', sola: true }))).toMatchObject({ hacer: 'lanzar', tarea: 1 })
  // una hecha no se cambia
  c = turno(trabajo([{}, {}]), 'bien')
  expect(con(c, { tipo: 'cambiar', tarea: 1, como }).tareas[0]!.titulo).not.toBe('Otra')
})
it('si la principal vuelve en días, la persona puede dejar que la de repuesto termine también lo delicado', () => {
  const c = con(sinA(trabajo([{ que: 'pagos' }]), T0 + 90 * H), { tipo: 'espera', hasta: T0 + 90 * H })
  expect(sigue(con(c, { tipo: 'pasar', a: 'b' }))).toMatchObject({ hacer: 'esperar' })
  expect(sigue(con(c, { tipo: 'pasar', a: 'b', delicadasConB: true }))).toMatchObject({ hacer: 'lanzar', quien: 'b', tarea: 1 })
})
it('mandó a corregir y dos veces no halló qué cambiar: la da por buena y sigue; lo delicado lo decide la persona', () => {
  const hastaCorregir = (delicada: boolean) => {
    // la hace la de repuesto; una delicada también, si la persona lo permitió
    let c = turno(sinA(trabajo([{ delicada }, {}], { delicadasConB: true })), 'bien')
    c = turno(c, 'bien', { veredicto: 'corrige' }, T0 + 2 * H)
    c = turno(c, 'sin_cambios', {}, T0 + 2 * H)
    expect(c.tareas[0]).toMatchObject({ estado: 'sin_revisar', corregir: 'porque sí' })
    return turno(c, 'sin_cambios', {}, T0 + 2 * H)
  }
  const c = hastaCorregir(false)
  expect(c.tareas[0]!.estado).toBe('aprobada')
  expect(sigue(c, T0 + 2 * H)).toMatchObject({ hacer: 'lanzar', tarea: 2 })
  expect(sigue(hastaCorregir(true), T0 + 2 * H)).toMatchObject({ hacer: 'parar', motivo: 'trabada' })
  // si una de las dos veces fue otra falla, no se sabe: se detiene
  let d = turno(turno(sinA(trabajo([{}, {}])), 'bien'), 'bien', { veredicto: 'corrige' }, T0 + 2 * H)
  d = turno(turno(d, 'falla', { archivos: [], compila: null }, T0 + 2 * H), 'sin_cambios', {}, T0 + 2 * H)
  expect(d.tareas[0]!.estado).toBe('sin_revisar')
  expect(sigue(d, T0 + 2 * H)).toMatchObject({ hacer: 'parar', motivo: 'trabada' })
})

describe('una piensa y la otra escribe', () => {
  const orq = (ts: object[], opciones = {}): Cuaderno => ({ ...trabajo(ts, opciones), forma: 'orquestacion' })
  const sinB = (c: Cuaderno, vuelve = T0 + H) => con(c, { tipo: 'cupo', quien: 'b', cupo: { usado: 100, vuelve, seguro: true } })
  const veces = (c: Cuaderno, n: number) => { for (; n; n--) c = turno(c, 'bien'); return c }
  /** Revisa el grupo que toca, con esos veredictos. */
  const revisa = (c: Cuaderno, vs: ('aprueba' | 'corrige' | 'devuelve')[] | null, final: Final = 'bien') => {
    const o = decidir(c, T0)
    if (o.hacer !== 'lanzar' || !o.tareas) throw new Error(`no revisa varias: ${JSON.stringify(o)}`)
    const antes = V(v++)
    c = aplicar(c, { tipo: 'lanzado', que: 'revisar', quien: 'a', tareas: o.tareas, antes, costo: 0, tokens: 0 }, T0)
    expect(decidir(c, T0)).toEqual({ hacer: 'nada' })
    const intento: Intento = { que: 'revisar', quien: 'a', ia: c.a, empezo: T0, termino: T0, antes, despues: antes, archivos: [], compila: null, medida: null, costo: 0.1, tokens: 5, final, nota: '' }
    return aplicar(c, { tipo: 'fin', intento, ...(vs ? { veredictos: Object.fromEntries(o.tareas.map((n, i) => [n, { veredicto: vs[i]!, porque: `por ${n}` }])) } : {}) }, T0)
  }

  it('la otra escribe, y la principal revisa de a cuatro o cuando no queda nada que hacer', () => {
    let c = orq([{}, {}, {}, {}, {}])
    expect(sigue(c)).toMatchObject({ que: 'hacer', quien: 'b', tarea: 1 })
    c = veces(c, 4)
    expect(sigue(c)).toEqual({ hacer: 'lanzar', que: 'revisar', quien: 'a', tareas: [1, 2, 3, 4] })
    c = revisa(c, ['aprueba', 'corrige', 'devuelve', 'aprueba'])
    expect(c.tareas.map((t) => t.estado)).toEqual(['aprobada', 'sin_revisar', 'sin_revisar', 'aprobada', 'por_hacer'])
    // un turno, un solo gasto
    expect([c.costo, c.tareas.map((t) => t.intentos.at(-1)?.costo ?? null)]).toEqual([0.1, [0.1, 0, 0, 0, null]])
    expect(sigue(c)).toEqual({ hacer: 'deshacer', tarea: 3 })
    c = con(c, { tipo: 'deshecho', tarea: 3, bien: true })
    // corrige la que escribe, con lo que dijo la revisión; y vuelve a revisarse
    expect(sigue(c)).toMatchObject({ que: 'corregir', quien: 'b', tarea: 2 })
    c = veces(c, 3)
    expect([c.tareas[1]!.estado, sigue(c)]).toEqual(['sin_revisar', { hacer: 'lanzar', que: 'revisar', quien: 'a', tareas: [2, 3, 5] }])
    // si no bastó, la corrige la principal
    c = revisa(c, ['corrige', 'aprueba', 'aprueba'])
    expect(sigue(c)).toMatchObject({ que: 'corregir', quien: 'a', tarea: 2 })
    expect(sigue(turno(c, 'bien'))).toEqual({ hacer: 'terminar' })
  })
  it('si falla vuelve a la que escribe; a la segunda, la toma la principal desde lo bueno', () => {
    let c = turno(orq([{}, {}]), 'no_compila')
    expect(sigue(c)).toMatchObject({ que: 'hacer', quien: 'b', tarea: 1 })
    c = turno(c, 'no_compila')
    expect(sigue(c)).toMatchObject({ hacer: 'regresar', tarea: 1 })
    c = con(c, { tipo: 'regresado', tarea: 1 })
    expect(sigue(c)).toMatchObject({ quien: 'b', tarea: 2 })
    c = turno(c, 'bien')
    // una sola por revisar: como siempre, y después la que no salió
    expect(sigue(c)).toMatchObject({ que: 'revisar', quien: 'a', tarea: 2 })
    expect(sigue(turno(c, 'bien', { veredicto: 'aprueba' }))).toMatchObject({ que: 'hacer', quien: 'a', tarea: 1 })
  })
  it('lo delicado lo hace la principal; con permiso lo hace la otra, y se revisa solo y al tiro', () => {
    const ts = [{ que: 'pagos' }, { necesita: [1] }, {}, {}]
    let c = orq(ts)
    expect(sigue(c)).toMatchObject({ quien: 'b', tarea: 3 })
    c = revisa(veces(c, 2), ['aprueba', 'aprueba'])
    expect(sigue(c)).toMatchObject({ que: 'hacer', quien: 'a', tarea: 1 })
    expect(sigue(turno(c, 'bien'))).toMatchObject({ que: 'hacer', quien: 'b', tarea: 2 })
    c = turno(orq(ts, { delicadasConB: true }), 'bien')
    expect(sigue(c)).toEqual({ hacer: 'lanzar', que: 'revisar', quien: 'a', tarea: 1 })
  })
  it('sin la principal, la otra sigue y nada queda aprobado; sin la otra, escribe la principal', () => {
    let c = veces(sinA(orq([{}, {}, {}, {}, {}])), 5)
    expect(c.tareas.every((t) => t.estado === 'sin_revisar')).toBe(true)
    expect(sigue(c)).toEqual({ hacer: 'esperar', hasta: T0 + H + M })
    expect(sigue(c, T0 + H + M)).toMatchObject({ que: 'revisar', tareas: [1, 2, 3, 4] })
    c = turno(orq([{}, {}]), 'sin_cupo', { compila: true })
    expect(sigue(c)).toMatchObject({ que: 'hacer', quien: 'a', tarea: 1 })
    c = turno(c, 'bien')
    expect([c.tareas[0]!.estado, sigue(c)]).toMatchObject(['aprobada', { quien: 'a', tarea: 2 }])
    // y cuando vuelve, sigue escribiendo ella
    expect(sigue(con(c, { tipo: 'pasar', a: 'b' }))).toMatchObject({ quien: 'b', tarea: 2 })
    expect(sigue(sinA(sinB(orq([{}]), T0 + 2 * H)))).toEqual({ hacer: 'esperar', hasta: T0 + H + M })
  })
  it('«pasar» vale para las dos, y si revisar juntas no sirve se revisa de a una', () => {
    const c = con(orq([{}, {}]), { tipo: 'pasar', a: 'a' })
    expect(sigue(c)).toMatchObject({ que: 'hacer', quien: 'a' })
    expect(sigue(turno(c, 'bien'))).toMatchObject({ que: 'hacer', quien: 'a', tarea: 2 })
    expect(sigue(con(c, { tipo: 'pasar', a: 'b' }))).toMatchObject({ quien: 'b' })
    const mala = revisa(veces(orq([{}, {}]), 2), null, 'respuesta_mala')
    expect(mala.tareas.map((t) => t.estado)).toEqual(['sin_revisar', 'sin_revisar'])
    expect(sigue(mala)).toEqual({ hacer: 'lanzar', que: 'revisar', quien: 'a', tarea: 1 })
  })
  it('un veredicto que no calza con las tareas pedidas no aprueba ninguna', () => {
    const uno = (tarea: unknown, veredicto = 'aprueba', porque = '') => ({ tarea, veredicto, porque })
    const lee = (...veredictos: unknown[]) => leerVeredictos(JSON.stringify({ veredictos }), [2, 5])
    expect(lee(uno(5, 'corrige', 'falta el borde'), uno(2))).toEqual({ 2: { veredicto: 'aprueba', porque: '' }, 5: { veredicto: 'corrige', porque: 'falta el borde' } })
    for (const mala of [[uno(2)], [uno(2), uno(2)], [uno(2), uno(3)], [uno(2), uno(5), uno(6)], [uno(2), uno('5')], [uno(2), uno(5, 'corrige')], [uno(2), uno(5, 'perfecto')], [uno(2), null]]) expect([mala, lee(...mala)]).toEqual([mala, null])
    expect(leerVeredictos('{"veredicto":"aprueba"}', [2, 5])).toBeNull()
  })
  it('un cuaderno de antes, sin lo nuevo, abre igual', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'puzel-cuaderno-'))
    const c = trabajo([{}])
    expect([c.forma, 'conA' in c]).toEqual(['rotacion', false])
    guardarCuaderno(raiz, c)
    expect(leerCuaderno(raiz, 'cafe')).toEqual(c)
    expect(sigue(c)).toMatchObject({ que: 'hacer', quien: 'a' })
  })
})

it('el resumen de la IA no le quita lo delicado a sus instrucciones: solo se perdona lo que se nombra de paso', () => {
  const una = (x: object) => leerPlan(JSON.stringify({ tareas: [{ titulo: 'Frase al pie', que: 'En src/page.tsx, con el esquema de colores de siempre, agrega el <p>.', comoSeSabe: 'se ve', noTocar: [], ...x }] }))![0]!
  const resumen = 'Tu página de inicio dirá «Hecho con cariño»'
  expect(una({ resumen })).toMatchObject({ delicada: false, resumen })
  // si la IA no la escribió, la tarea vale igual
  expect(una({}).resumen).toBeUndefined()
  expect(una({ resumen, comoSeSabe: 'se entra sin contraseña' }).delicada).toBe(true)
  for (const que of ['Agrega el login', 'Si no hay sesión, muestra los pedidos', 'Guarda la sesión en una cookie', 'Cambia los roles', 'Pon la clave', 'Cobrará al enviar', 'Agrega una tabla al esquema', 'Lee las cuentas'])
    expect([que, una({ resumen, que }).delicada]).toEqual([que, true])
  expect(una({ resumen: 'Se podrá entrar con una cuenta' }).delicada).toBe(true)
  expect(una({ resumen, delicada: true }).delicada).toBe(true)
})

it('en las dos formas se pide la frase para la persona, y sin ella la lista vale igual', () => {
  const c = trabajo([{}])
  for (const forma of ['rotacion', 'orquestacion'] as const) expect(pedidoPlan({ ...c, forma })).toMatch(/"resumen": una frase simple[\s\S]*\{"tareas":\[\{"titulo":"…","resumen":"…","que"/)
  const plan = (x: object) => leerPlan(JSON.stringify({ tareas: [{ titulo: 'Pie', que: 'Agrega un <p>', comoSeSabe: 'se ve', noTocar: [], ...x }] }))
  expect(plan({ resumen: 'Tu portada dirá hola' })![0]).toMatchObject({ resumen: 'Tu portada dirá hola', que: 'Agrega un <p>' })
  expect(plan({})).toHaveLength(1)
})
