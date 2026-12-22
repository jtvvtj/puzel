import { beforeEach, expect, it } from 'vitest'
import type { NotaT } from '@/lib/notas'
import { claveDe, colorDe, colorGuardado, cuandoCorto, cuantas, dondeCorto, filtrar, guardarColor, nombreCorto, PAPELES } from './tablero'

const guardado = new Map<string, string>()
beforeEach(() => {
  guardado.clear()
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, String(v)), removeItem: (k: string) => void guardado.delete(k) } })
})
let i = 0
const nota = (x: Partial<NotaT>): NotaT => ({ id: `n${String(++i).padStart(12, '0')}`, texto: 'x', ligada: { tipo: 'app' }, estado: 'pendiente', creada: '2026-12-21T00:00:00Z', cambiada: '', ...x })

it('filtra por el archivo abierto (sin importar los renglones) o muestra toda la app, con las pendientes primero', () => {
  const a1 = nota({ ligada: { tipo: 'archivo', ruta: 'src/page.tsx' } })
  const a2 = nota({ ligada: { tipo: 'archivo', ruta: 'src/page.tsx', desde: 3, hasta: 5 }, estado: 'hecha' })
  const a3 = nota({ ligada: { tipo: 'archivo', ruta: 'src/page.tsx', desde: 9, hasta: 9 } })
  const otro = nota({ ligada: { tipo: 'archivo', ruta: 'public/logo.png' } })
  const general = nota({})
  const pieza = nota({ ligada: { tipo: 'pieza', nombre: 'Pagos' } })
  const todas = [a1, a2, a3, otro, general, pieza]
  const aqui = { tipo: 'archivo', ruta: 'src/page.tsx', desde: 1, hasta: 1 } as const
  expect(filtrar(todas, 'aqui', aqui)).toEqual([a1, a3, a2])
  expect(cuantas(todas, aqui)).toBe(3)
  expect(filtrar(todas, 'todas', aqui)).toEqual([a1, a3, otro, general, pieza, a2])
  expect(filtrar(todas, 'aqui', { tipo: 'pieza', nombre: 'Pagos' })).toEqual([pieza])
  expect(filtrar(todas, 'aqui', { tipo: 'app' })).toEqual([general])
  expect(filtrar([], 'aqui', aqui)).toEqual([])
  expect(claveDe({ tipo: 'pagina', ruta: '/carrito' })).not.toBe(claveDe({ tipo: 'archivo', ruta: '/carrito' }))
})

it('el color por defecto es amarillo (también para las notas viejas o con un color raro) y se recuerda el elegido', () => {
  expect(colorDe({})).toBe('amarillo')
  expect(colorDe({ color: 'morado' as never })).toBe('amarillo')
  expect(colorDe({ color: 'celeste' })).toBe('celeste')
  expect(colorGuardado()).toBe('amarillo')
  guardarColor('verde')
  expect(colorGuardado()).toBe('verde')
  guardado.set('puzel-notas-color', 'fucsia')
  expect(colorGuardado()).toBe('amarillo')
  expect(Object.keys(PAPELES)).toEqual(['amarillo', 'rosado', 'celeste', 'verde', 'naranjo'])
})

it('dice dónde va y cuándo se escribió, corto', () => {
  expect(dondeCorto({ ligada: { tipo: 'archivo', ruta: 'src/page.tsx' } })).toBe('src/page.tsx')
  expect(dondeCorto({ ligada: { tipo: 'archivo', ruta: 'src/a.ts', desde: 3, hasta: 5 } })).toBe('src/a.ts:3–5')
  // si el archivo cambió, los renglones de hoy
  expect(dondeCorto({ ligada: { tipo: 'archivo', ruta: 'src/a.ts', desde: 3, hasta: 3 }, donde: { esta: true, desde: 7, hasta: 7, movida: true } })).toBe('src/a.ts:7')
  expect(dondeCorto({ ligada: { tipo: 'pieza', nombre: 'Pagos' } })).toBe('Pagos')
  expect(nombreCorto({ tipo: 'app' })).toBe('Toda la app')
  const ahora = new Date(2026, 11, 22, 23, 50)
  expect(cuandoCorto(new Date(2026, 11, 22, 23, 49, 30).toISOString(), ahora)).toBe('recién')
  expect(cuandoCorto(new Date(2026, 11, 22, 23, 41).toISOString(), ahora)).toBe('hoy 23:41')
  expect(cuandoCorto(new Date(2026, 11, 21, 8, 0).toISOString(), ahora)).toBe('ayer')
  expect(cuandoCorto(new Date(2026, 11, 21 - 2, 8, 0).toISOString(), ahora)).toBe('sábado')
  expect(cuandoCorto(new Date(2026, 10, 3).toISOString(), ahora)).toMatch(/3 nov/)
  expect(cuandoCorto('nada', ahora)).toBe('')
})
