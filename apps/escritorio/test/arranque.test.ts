import { describe, expect, it } from 'vitest'
import { Arranque, cuantoVa, dondeCorre, separaError, type Foto } from '../src/arranque'

const nuevo = (o: { linux?: boolean; copiar?: boolean } = {}) => {
  let t = 1000
  const fotos: Foto[] = []
  const a = new Arranque({ ...o, version: '0.6.1', sistema: 'WSL' }, (f) => fotos.push(f), () => t)
  return { a, fotos, pasa: (ms: number) => (t += ms) }
}
const estados = (f: Foto) => f.pasos.map((p) => `${p.id}:${p.estado}`).join(' ')

describe('pasos al abrir Puzel', () => {
  it('lo normal son 4 pasos; en Mac se suma Linux y al actualizar, dejar el motor', () => {
    expect(nuevo().a.foto().pasos.map((p) => p.id)).toEqual(['revisar', 'encender', 'esperar', 'abrir'])
    expect(nuevo({ linux: true, copiar: true }).a.foto().pasos.map((p) => p.id)).toEqual(['revisar', 'linux', 'copiar', 'encender', 'esperar', 'abrir'])
    const { a } = nuevo({ linux: true })
    a.conCopia()
    a.conCopia()
    expect(a.foto().pasos.map((p) => p.id)).toEqual(['revisar', 'linux', 'copiar', 'encender', 'esperar', 'abrir'])
  })
  it('anota cuánto tardó cada paso y avisa cada cambio', () => {
    const { a, fotos, pasa } = nuevo()
    a.empieza('revisar')
    pasa(40)
    a.termina('revisar')
    a.empieza('encender')
    pasa(2100)
    a.empieza('esperar')
    const f = a.foto()
    expect(estados(f)).toBe('revisar:hecho encender:hecho esperar:ahora abrir:falta')
    expect(f.pasos[0]!.ms).toBe(40)
    expect(f.pasos[1]!.ms).toBe(2100)
    expect(fotos.length).toBe(4)
    expect(f).toMatchObject({ version: '0.6.1', sistema: 'WSL' })
    expect(a.sigue()).toBe(true)
  })
  it('un paso hecho no vuelve a empezar (en Mac, Linux se enciende dos veces al actualizar)', () => {
    const { a, pasa } = nuevo({ linux: true })
    a.empieza('linux')
    pasa(500)
    a.termina('linux')
    pasa(9999)
    a.empieza('linux')
    a.termina('linux')
    expect(a.foto().pasos[1]).toMatchObject({ estado: 'hecho', ms: 500 })
  })
  it('el avance del motor que se copia cuenta en la barra', () => {
    const { a, fotos } = nuevo({ copiar: true })
    a.empieza('copiar')
    a.avance('copiar', 0.5)
    a.avance('copiar', 0.5)
    expect(fotos.length).toBe(2)
    expect(a.foto().pasos[1]!.parte).toBe(0.5)
    expect(cuantoVa(a.foto())).toBeCloseTo(1.5 / 5)
    a.avance('encender', 0.3)
    expect(a.foto().pasos[2]!.parte).toBeUndefined()
    a.termina('copiar')
    expect(a.foto().pasos[1]!.parte).toBeUndefined()
  })
  it('la barra va de 0 a 1', () => {
    const { a } = nuevo()
    expect(cuantoVa(a.foto())).toBe(0)
    a.empieza('revisar')
    expect(cuantoVa(a.foto())).toBeCloseTo(0.5 / 4)
    for (const id of ['revisar', 'encender', 'esperar', 'abrir'] as const) a.termina(id)
    expect(cuantoVa(a.foto())).toBe(1)
    expect(a.sigue()).toBe(false)
  })
  it('si algo falla, queda en rojo el paso que iba y se puede intentar de nuevo desde ahí', () => {
    const { a, pasa } = nuevo()
    a.termina('revisar')
    a.empieza('encender')
    pasa(300)
    a.falla({ detalle: 'connect ECONNREFUSED' })
    expect(estados(a.foto())).toBe('revisar:hecho encender:mal esperar:falta abrir:falta')
    expect(a.foto().fallo).toEqual({ paso: 'encender', detalle: 'connect ECONNREFUSED' })
    expect(a.sigue()).toBe(false)
    // después de fallar no se mueve nada
    a.empieza('esperar')
    expect(a.foto().pasos[2]!.estado).toBe('falta')
    a.reintenta()
    expect(estados(a.foto())).toBe('revisar:hecho encender:falta esperar:falta abrir:falta')
    expect(a.foto().fallo).toBeUndefined()
    expect(a.sigue()).toBe(true)
  })
  it('sin un paso en curso, falla el siguiente que faltaba (o el que se dice)', () => {
    const { a } = nuevo()
    a.termina('revisar')
    a.falla({ simple: 'x' })
    expect(a.foto().fallo?.paso).toBe('encender')
    const b = nuevo().a
    b.falla({}, 'abrir')
    expect(b.foto().fallo?.paso).toBe('abrir')
    expect(estados(b.foto())).toBe('revisar:hecho encender:hecho esperar:hecho abrir:mal')
    expect(b.foto().pasos[0]!.ms).toBeUndefined()
  })
})

describe('errores en simple', () => {
  const simples = ['El motor de Puzel no partió.', 'No pude preparar Linux: {x}', '我无法准备 Linux：{x}']
  it('un texto que el programa ya dice en simple va tal cual', () => {
    expect(separaError('El motor de Puzel no partió.', simples)).toEqual({ simple: 'El motor de Puzel no partió.' })
  })
  it('lo técnico va a los detalles', () => {
    expect(separaError('  node: not found  ', simples)).toEqual({ detalle: 'node: not found' })
    expect(separaError('', simples)).toEqual({})
  })
  it('un texto con algo técnico al final se parte: lo simple arriba, todo en los detalles', () => {
    expect(separaError('No pude preparar Linux: exit 3', simples)).toEqual({ simple: 'No pude preparar Linux.', detalle: 'No pude preparar Linux: exit 3' })
    expect(separaError('我无法准备 Linux：exit 3', simples).simple).toBe('我无法准备 Linux。')
  })
  it('dice dónde corre el motor', () => {
    expect(['windows', 'linux', 'mac'].map((s) => dondeCorre(s as 'mac'))).toEqual(['WSL', 'Linux', 'Lima'])
  })
})
