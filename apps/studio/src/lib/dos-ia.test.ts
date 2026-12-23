import { describe, expect, it } from 'vitest'
import { agregar, avisoEquipo, borrador, completa, deOtroCupo, dichoCupo, propuesta, enDias, enVela, hora, linea, MAX_VELA, paraMotor, queda, quitar, reemplazo, sobraAviso, subir, teNecesita, topes, type Equipo, type IaEquipo, type ResumenEquipo, type Tarea } from './dos-ia'
import { t } from './idioma'

const AHORA = new Date(2026, 11, 23, 14, 0).getTime()
const H = 3_600_000
const ia = (x: Partial<IaEquipo> = {}): IaEquipo => ({ agente: 'claude', modelo: 'opus', nombre: 'Claude Opus', cupo: null, disponible: true, ...x })
const tarea = (id: number, x: Partial<Tarea> = {}): Tarea => ({ id, titulo: `T${id}`, que: 'q', noTocar: [], comoSeSabe: 'c', delicada: false, necesita: [], estado: 'por_hacer', intentos: [], archivos: [], ...x })
const resumen = (x: Partial<ResumenEquipo> = {}): ResumenEquipo => ({ estado: 'trabajando', andando: false, hechas: 1, de: 3, motivo: null, porque: '', espera: null, retomarSola: true, ...x })

describe('elegir las dos', () => {
  it('la de repuesto nunca gasta del mismo cupo que la principal', () => {
    const q = (agente: string, modelo: string, cupo?: string) => ({ agente, programa: agente, modelo, titulo: modelo, cupo })
    const todas = [q('claude', 'opus', 'claude'), q('claude', 'haiku', 'claude'), q('opencode', 'opencode/x-free', 'opencode gratis'), q('opencode', 'opencode-go/y', 'opencode-go plan'), q('codex', 'gpt')]
    expect(deOtroCupo(todas, todas[0]).map((x) => x.modelo)).toEqual(['opencode/x-free', 'opencode-go/y', 'gpt'])
    expect(deOtroCupo(todas, todas[2]).map((x) => x.modelo)).toEqual(['opus', 'haiku', 'opencode-go/y', 'gpt'])
    expect(deOtroCupo(todas, undefined)).toEqual([])
    // de repuesto se propone otro programa; si no hay, la primera de otro cupo
    expect(propuesta(deOtroCupo(todas, todas[2]), todas[2])?.modelo).toBe('opus')
    const deOpencode = todas.filter((q) => q.agente === 'opencode')
    expect(propuesta(deOtroCupo(deOpencode, deOpencode[0]), deOpencode[0])?.modelo).toBe('opencode-go/y')
    expect([topes(0.2), topes(1)]).toEqual([[0.2, 0.5, 1, 2, 5, 10, 20], [0.5, 1, 2, 5, 10, 20]])
  })
})
describe('cuánto cupo le queda', () => {
  const dice = (x: Partial<IaEquipo>) => dichoCupo(ia(x), AHORA, t, 'es')
  it('si el servicio no lo dice, no se inventa', () => {
    expect([queda(ia()), dice({})]).toEqual([null, t('pantalla-equipo.cupo.no_se')])
    expect(dice({ disponible: false, cupo: { agotado: true, corte: AHORA } })).toBe(t('pantalla-equipo.cupo.sin_hora'))
  })
  it('dice el porcentaje, y la hora solo si está sin cupo', () => {
    expect(dice({ cupo: { usado: 62, vuelve: AHORA + H, agotado: false } })).toBe('Le queda 38 % del cupo')
    expect(dice({ disponible: false, cupo: { usado: 100, vuelve: AHORA + H, agotado: true } })).toBe('Vuelve: 15:00')
    expect(dice({ disponible: false, cupo: { usado: 92, vuelve: AHORA + H, agotado: false } })).toContain('8 %')
    expect(hora(AHORA + 24 * H, AHORA, 'es')).toBe('jueves 24, 14:00')
  })
  it('distingue horas de días', () => {
    const vuelve = (h: number, disponible = false) => enDias(ia({ disponible, cupo: { usado: 100, vuelve: AHORA + h * H, agotado: true } }), AHORA)
    expect([vuelve(5), vuelve(70), vuelve(70, true), enDias(ia(), AHORA)]).toEqual([false, true, false, false])
  })
})
describe('la lista antes de aprobarla', () => {
  const bs = borrador([tarea(1), tarea(2, { necesita: [1] }), tarea(3), tarea(4, { necesita: [2, 3] })])
  it('al mover o quitar, cada una sigue dependiendo de las mismas', () => {
    expect(subir(bs, 1)).toBe(bs) // necesita la de arriba
    const movida = subir(bs, 2)
    expect(movida.map((b) => b.titulo)).toEqual(['T1', 'T3', 'T2', 'T4'])
    expect(paraMotor(movida).map((b) => b.necesita)).toEqual([[], [], [1], [3, 2]])
    expect(paraMotor(quitar(bs, 1)).map((b) => [b.titulo, b.necesita])).toEqual([['T2', []], ['T3', []], ['T4', [1, 2]]])
    expect(subir(bs, 0)).toBe(bs)
  })
  it('una nueva hay que llenarla', () => {
    const n = agregar(bs).at(-1)!
    expect([n.clave, completa(n), completa({ ...n, titulo: 'a', que: 'b', comoSeSabe: ' ' }), completa({ ...n, titulo: 'a', que: 'b', comoSeSabe: 'c' })]).toEqual([5, false, false, true])
  })
})
it('la línea de tiempo junta el plan y las tareas, lo último primero', () => {
  const i = (empezo: number, que: 'planificar' | 'hacer') => ({ que, quien: 'a' as const, empezo, termino: empezo + 1, archivos: [], compila: null, costo: 0, final: 'bien', nota: '', resultado: '' })
  const e = { plan: [i(1, 'planificar')], tareas: [tarea(1, { intentos: [i(2, 'hacer'), i(5, 'hacer')] }), tarea(2, { intentos: [i(3, 'hacer')] })] } as unknown as Equipo
  expect(linea(e).map((x) => [x.empezo, x.titulos])).toEqual([[5, ['T1']], [3, ['T2']], [2, ['T1']], [1, []]])
})
it('no deja dormir al computador mientras trabajan, ni si falta poco para seguir solas', () => {
  const vela = (x: Partial<ResumenEquipo>) => enVela([{ equipo: null }, { equipo: resumen(x) }], AHORA)
  expect(vela({ andando: true })).toBe(true)
  expect(vela({ estado: 'esperando', espera: AHORA + 5 * H })).toBe(true)
  for (const x of [{ estado: 'esperando', espera: AHORA + MAX_VELA + H }, { estado: 'esperando', espera: null }, { estado: 'esperando', espera: AHORA + H, retomarSola: false }, { estado: 'pausada' }, { estado: 'por_aprobar' }, { estado: 'terminada' }, {}] as Partial<ResumenEquipo>[]) expect([x, vela(x)]).toEqual([x, false])
})
it('avisa al terminar o si necesita a la persona, y se calla si lo pausó ella', () => {
  const dice = (x: Partial<ResumenEquipo>) => avisoEquipo({ nombre: 'Café', equipo: resumen(x) }, AHORA, t, 'es')
  expect(dice({ estado: 'terminada' })).toBe('Café: las dos IA terminaron')
  expect(dice({ estado: 'por_aprobar' })).toContain('apruebes')
  expect(dice({ estado: 'esperando', espera: AHORA + H })).toContain('Siguen solas a esta hora: 15:00')
  expect(dice({ estado: 'pausada', motivo: 'gasto', porque: 'Llegué al tope.' })).toBe('Café te necesita. Llegué al tope.')
  expect([dice({ estado: 'pausada', motivo: 'persona' }), dice({ estado: 'detenida' }), avisoEquipo({ nombre: 'x' }, AHORA, t, 'es')]).toEqual([null, null, null])
  expect([resumen({ estado: 'por_aprobar' }), resumen({ estado: 'pausada', motivo: 'persona' }), resumen({ estado: 'esperando', espera: AHORA }), resumen({ estado: 'esperando' }), resumen({ estado: 'pausada', motivo: 'gasto', andando: true })].map(teNecesita)).toEqual([true, false, false, true, false])
})
it('el aviso se quita si ya mira esa app, o si lo que decía dejó de ser cierto', () => {
  const lista = resumen({ estado: 'por_aprobar' })
  expect(sobraAviso(lista, 'por_aprobar', false)).toBe(false)
  expect(sobraAviso(lista, 'por_aprobar', true)).toBe(true)
  // la aprobó, la descartó o borró la app
  expect([resumen({ estado: 'trabajando' }), resumen({ estado: 'detenida' }), null].map((e) => sobraAviso(e, 'por_aprobar', false))).toEqual([true, true, true])
})
it('una revisión de varias tareas es un solo renglón, con lo que dijo de cada una', () => {
  const i = (nota: string) => ({ que: 'revisar' as const, quien: 'a' as const, empezo: 7, termino: 8, archivos: [], compila: null, costo: 0, final: 'bien', nota, resultado: '', grupo: [1, 2] })
  const x = linea({ plan: [], tareas: [tarea(1, { intentos: [i('')] }), tarea(2, { intentos: [i('Falta el borde')] })] })
  expect(x.map((y) => [y.titulos, y.nota])).toEqual([[['T1', 'T2'], 'T2: Falta el borde']])
})
it('dice quién reemplaza a quién solo si una piensa y la otra escribe', () => {
  const e = (a: boolean, b: boolean, forma: 'rotacion' | 'orquestacion' = 'orquestacion') => reemplazo({ forma, estado: 'trabajando', a: ia({ disponible: a }), b: ia({ disponible: b }) })
  expect([e(true, true), e(true, false), e(false, true), e(false, false), e(true, false, 'rotacion')]).toEqual([null, 'escribe_a', 'sin_revisar', null, null])
  expect(dichoCupo(ia({ modelo: 'local/ollama-11434/x' }), AHORA, t, 'es')).toBe(t('pantalla-equipo.cupo.local'))
})
