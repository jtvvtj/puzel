import { describe, expect, it } from 'vitest'
import { conTiempos, desdeAhora, desdeContrato, etiquetaPunto, filtrar, iconoDeQuien, mensajeVacio, pedidoDe, quienDice, sesiones, type Elemento, type PuntoMotor } from './linea-tiempo'

const AHORA = Date.parse('2026-12-22T12:00:00Z')
const hace = (s: number) => AHORA - s * 1000

describe('fecha relativa (fromNow de VS Code, sin «hace»)', () => {
  it('usa los cortes y textos de VS Code en español', () => {
    expect(desdeAhora(hace(10), AHORA)).toBe('Ahora')
    expect(desdeAhora(hace(40), AHORA)).toBe('40 segundos')
    expect(desdeAhora(hace(60), AHORA)).toBe('1 min')
    expect(desdeAhora(hace(5 * 60), AHORA)).toBe('5 minutos')
    expect(desdeAhora(hace(3600), AHORA)).toBe('1 h')
    expect(desdeAhora(hace(5 * 3600), AHORA)).toBe('5 h')
    expect(desdeAhora(hace(86400), AHORA)).toBe('1 día')
    expect(desdeAhora(hace(3 * 86400), AHORA)).toBe('3 días')
    expect(desdeAhora(hace(8 * 86400), AHORA)).toBe('1 semana')
    expect(desdeAhora(hace(40 * 86400), AHORA)).toBe('1 mes')
    expect(desdeAhora(hace(800 * 86400), AHORA)).toBe('2 años')
    expect(desdeAhora(hace(5 * 3600), AHORA, true)).toBe('5 horas')
    expect(desdeAhora(AHORA + 3600_000, AHORA)).toBe('en 1 h')
  })
  it('no repite la fecha igual a la de arriba (rayita), como timelinePane', () => {
    const xs: Elemento[] = [hace(3 * 86400), hace(3 * 86400 + 60), hace(5 * 86400), hace(5 * 86400 + 5)].map((c, i) => ({ fuente: 'git', id: String(i), titulo: 't', autor: '', cuando: c, ruta: 'a' }))
    expect(conTiempos(xs, AHORA).map((x) => [x.relativo, x.repetido])).toEqual([['3 días', false], ['3 días', true], ['5 días', false], ['5 días', true]])
  })
})

describe('mezcla de fuentes', () => {
  const linea = { hayMas: false, elementos: [
    { fuente: 'local' as const, id: 'a'.repeat(40), titulo: 'Cambios de Chat', autor: 'Chat', cuando: '2026-12-22T11:00:00Z', ruta: 'src/a.ts', mas: 2, menos: 1 },
    { fuente: 'git' as const, id: 'c'.repeat(40), corto: 'ccccccc', titulo: 'Primera', autor: 'Ana', cuando: '2026-12-20T10:00:00Z', ruta: 'src/a.ts', mas: 3, menos: 0 },
    { fuente: 'git' as const, id: 'b'.repeat(40), corto: 'bbbbbbb', titulo: 'Portada', autor: 'Ana', cuando: '2026-12-22T11:30:00Z', ruta: 'src/a.ts', mas: 1, menos: 0 },
  ] }
  it('ordena más nuevos primero y enlaza cada commit con el anterior que tocó el archivo', () => {
    const xs = desdeContrato(linea)
    expect(xs.map((x) => [x.fuente, x.titulo, x.anterior?.[0] ?? null])).toEqual([['git', 'Portada', 'c'], ['local', 'Cambios de Chat', null], ['git', 'Primera', null]])
    expect(filtrar(xs, new Set(['git'])).map((x) => x.fuente)).toEqual(['local'])
  })
  it('lee el formato del contrato', () => {
    const xs = desdeContrato({ hayMas: false, elementos: [
      { fuente: 'local', id: 'a'.repeat(40), titulo: 'x', autor: 'Tú', cuando: '2026-12-20T10:00:00Z', ruta: 'a' },
      { fuente: 'git', id: 'b'.repeat(40), titulo: 'y', autor: 'Ana', cuando: '2026-12-21T10:00:00Z', ruta: 'a', corto: 'bbbbbbb' },
    ] })
    expect(xs.map((x) => x.titulo)).toEqual(['y', 'x'])
  })
  it('dice por qué está vacía, como VS Code', () => {
    expect(mensajeVacio(new Set(['local', 'git']), true)).toBe('Se filtraron todos los orígenes de escala de tiempo.')
    expect(mensajeVacio(new Set(), true)).toMatch(/^El Historial local realizará/)
    expect(mensajeVacio(new Set(['local']), true)).toBe('No se proporcionó información de escala de tiempo filtrada.')
    expect(mensajeVacio(new Set(), false)).toMatch(/No se configuró el control de código fuente\.$/)
  })
  it('abre lo mismo que VS Code al tocar cada fuente', () => {
    const l = pedidoDe('tienda', { fuente: 'local', id: 'a'.repeat(40), ruta: 'src/a.ts', titulo: 'Cambios de Chat', cuando: AHORA })
    expect(l).toMatchObject({ app: 'tienda', lado: 'punto', ref: 'a'.repeat(40), contraCarpeta: true })
    expect(l.titulo).toMatch(/^a\.ts \(Cambios de Chat • .+\) ↔ a\.ts$/)
    const g = pedidoDe('tienda', { fuente: 'git', id: 'b'.repeat(40), ruta: 'src/a.ts', titulo: 'Portada', cuando: AHORA })
    expect(g).toMatchObject({ lado: 'commit', ref: 'b'.repeat(40), titulo: 'a.ts (bbbbbbbb^) ↔ a.ts (bbbbbbbb)' })
    expect(pedidoDe('tienda', { fuente: 'local', id: 'a'.repeat(40), ruta: 'a.ts', titulo: 'x', cuando: AHORA }, false).contraCarpeta).toBeUndefined()
  })
})

describe('quién', () => {
  it('traduce lo que guarda el motor y elige el ícono', () => {
    expect(quienDice('Tú')).toBe('Tú')
    expect(quienDice('Chat')).toBe('la IA del chat')
    expect(quienDice('OpenCode en la terminal')).toBe('OpenCode en la terminal')
    expect(quienDice('Afuera')).toBe('Un programa de afuera')
    expect(quienDice('deshace a Chat')).toBe('deshace a la IA del chat')
    expect(quienDice('Tú o Chat')).toBe('Tú o la IA del chat')
    expect(['Tú', 'Chat', 'Claude en la terminal', 'Afuera', 'deshace a Tú', undefined].map(iconoDeQuien)).toEqual(['account', 'sparkle', 'terminal', 'globe', 'discard', 'history'])
  })
})

describe('puntos de regreso compactos', () => {
  const p = (id: string, cuando: string, extra: Partial<PuntoMotor> = {}): PuntoMotor => ({ id, cuando, texto: 'x', archivos: [], mas: 0, menos: 0, ...extra })
  it('agrupa en sesiones los que están a menos de 30 minutos', () => {
    const ss = sesiones([p('1', '2026-12-22T11:50:00Z'), p('2', '2026-12-22T11:30:00Z'), p('3', '2026-12-22T11:05:00Z'), p('4', '2026-12-22T09:00:00Z')])
    expect(ss.map((s) => s.puntos.map((x) => x.id))).toEqual([['1', '2', '3'], ['4']])
  })
  it('no repite quién fue: si el texto solo dice eso, dice los archivos', () => {
    expect(etiquetaPunto(p('1', '', { texto: 'Cambios de OpenCode en la terminal', quien: 'OpenCode en la terminal', archivos: [{ ruta: 'src/App.tsx', mas: 1, menos: 0 }] }))).toBe('App.tsx')
    expect(etiquetaPunto(p('1', '', { texto: 'Changes by Chat', quien: 'Chat', archivos: ['a/x.ts', 'b/y.ts', 'z.ts', 'w.ts'].map((ruta) => ({ ruta, mas: 0, menos: 0 })) }))).toBe('x.ts, y.ts y 2 más')
    expect(etiquetaPunto(p('1', '', { texto: 'La tienda quedó lista', quien: 'Chat', archivos: [{ ruta: 'a.ts', mas: 1, menos: 0 }] }))).toBe('La tienda quedó lista')
  })
})
