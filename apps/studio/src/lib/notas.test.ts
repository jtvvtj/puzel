import { beforeEach, expect, it } from 'vitest'
import { dondeEnPalabras, irA, IR, ligadaEnPalabras, pedirALaIa, pendientes, tomarIr, type NotaT } from './notas'

const guardado = new Map<string, string>()
beforeEach(() => {
  guardado.clear()
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, String(v)), removeItem: (k: string) => void guardado.delete(k) } })
})
const nota = (x: Partial<NotaT>): NotaT => ({ id: 'n0123456789ab', texto: 'falta revisar este bug', ligada: { tipo: 'app' }, estado: 'pendiente', creada: '2026-12-21T00:00:00Z', cambiada: '', ...x })

it('dice en palabras a qué va ligada y si el archivo cambió', () => {
  expect(ligadaEnPalabras({ tipo: 'archivo', ruta: 'src/a.ts', desde: 3, hasta: 3 })).toBe('src/a.ts, renglón 3')
  expect(ligadaEnPalabras({ tipo: 'archivo', ruta: 'src/a.ts', desde: 3, hasta: 5 })).toBe('src/a.ts, renglones 3 a 5')
  expect(ligadaEnPalabras({ tipo: 'pagina', ruta: '/carrito' })).toBe('Página /carrito')
  expect(dondeEnPalabras(nota({ donde: { esta: true, desde: 3, hasta: 3, movida: false } }))).toBe('')
  expect(dondeEnPalabras(nota({ donde: { esta: true, desde: 7, hasta: 9, movida: true } }))).toMatch(/renglones 7 a 9/)
  expect(dondeEnPalabras(nota({ donde: { esta: false, por: 'sin-renglones' } }))).toMatch(/no encuentro/)
  const ns = [nota({ ligada: { tipo: 'pieza', nombre: 'Pagos' } }), nota({ ligada: { tipo: 'pieza', nombre: 'Pagos' }, estado: 'hecha' }), nota({ ligada: { tipo: 'pieza', nombre: 'Carrito' } })]
  expect(pendientes(ns, (l) => l.tipo === 'pieza' && l.nombre === 'Pagos')).toBe(1)
})

it('ir a lo ligado deja anotado qué abrir, una sola vez', () => {
  expect(irA('tienda', nota({ ligada: { tipo: 'pieza', nombre: 'Pagos' } }))).toBe('/mi/mapa')
  expect(tomarIr(IR.mapa)).toBe('Pagos')
  expect(tomarIr(IR.mapa)).toBeNull()
  expect(irA('tienda', nota({ ligada: { tipo: 'infra', id: 'entrada', nombre: 'La entrada' } }))).toBe('/mi/mapa-app')
  expect(irA('tienda', nota({ ligada: { tipo: 'pagina', ruta: '/carrito' } }))).toBe('/')
  expect(tomarIr(IR.pagina('tienda'))).toBe('/carrito')
  // el archivo: en sus pestañas, y en el renglón donde está hoy (no donde estaba)
  expect(irA('tienda', nota({ ligada: { tipo: 'archivo', ruta: 'src/a.ts', desde: 2, hasta: 3, texto: 'x' }, donde: { esta: true, desde: 5, hasta: 6, movida: true } }))).toBe('/archivos')
  expect(JSON.parse(guardado.get('puzel-pestanas:tienda')!)).toEqual({ pestanas: ['src/a.ts'], activa: 'src/a.ts' })
  expect(tomarIr(IR.renglon('tienda'), true)).toEqual({ ruta: 'src/a.ts', desde: 5, hasta: 6 })
  expect(irA('tienda', nota({}))).toBeNull()
})

it('pedírselo a la IA deja la nota escrita en el chat con lo ligado, sin enviarla', () => {
  pedirALaIa('tienda', nota({ ligada: { tipo: 'archivo', ruta: 'src/a.ts', desde: 2, hasta: 3, texto: 'cobrar()\npagar()' }, donde: { esta: true, desde: 2, hasta: 3, movida: false } }))
  const t = guardado.get('puzel-chat-borrador-tienda')!
  expect(t).toContain('falta revisar este bug')
  expect(t).toContain('src/a.ts, renglones 2 a 3')
  expect(t).toContain('cobrar()\npagar()')
  expect(JSON.parse(guardado.get('puzel-ia-panel:archivos')!).abierto).toBe(true)
})
