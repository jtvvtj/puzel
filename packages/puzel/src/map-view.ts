/**
 * Vista de `puzel mapa` en la terminal. Colores ANSI a mano (sin dependencias); sin color si no es una terminal o
 * con NO_COLOR. Con `ascii`, símbolos que se ven en cualquier consola.
 */
import type { MapSlot, PuzzleMap } from './map'

export interface ViewOptions {
  color?: boolean
  ascii?: boolean
  /** ancho de la terminal (para recortar) */
  width?: number
}

const ESC = '\x1b['
const paint = (on: boolean) => (code: string, s: string) => (on ? `${ESC}${code}m${s}${ESC}0m` : s)

/** Quita caracteres de control (secuencias de escape de terminal) de todo texto que viene del proyecto. */
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g
export function sanitizeMap(m: PuzzleMap): PuzzleMap {
  return JSON.parse(JSON.stringify(m), (_k, v: unknown) => (typeof v === 'string' ? v.replace(CONTROL, '') : v)) as PuzzleMap
}

export function renderMap(raw: PuzzleMap, o: ViewOptions = {}): string {
  // primero limpiar, después colorear: nombre, pedidos, rutas e ids salen de archivos del proyecto
  const m = sanitizeMap(raw)
  const c = paint(!!o.color)
  const sym = o.ascii
    ? { encajada: '[x]', cambiada: '[~]', 'a-mano': '[m]', falta: '[ ]', full: '#', empty: '.', ok: 'ok', bad: 'x', arrow: '->', dot: '|' }
    : { encajada: '■', cambiada: '■', 'a-mano': '◆', falta: '□', full: '█', empty: '░', ok: '✔', bad: '✖', arrow: '→', dot: '·' }
  const tone: Record<MapSlot['state'], string> = { encajada: '32', cambiada: '34', 'a-mano': '35', falta: '33' }
  const width = o.width ?? 100
  const out: string[] = []

  const bar = m.total ? c('32', sym.full.repeat(m.llenas)) + c('2', sym.empty.repeat(m.total - m.llenas)) : ''
  const build = m.compila ? (m.compila.ok ? c('32', `  compila ${sym.ok}`) : c('31', `  no compila ${sym.bad} ${m.compila.errores} error(es)`)) : ''
  out.push(`${c('1', m.nombre)} ${sym.dot} ${m.total ? `${m.llenas}/${m.total} piezas  ${bar}` : 'sin ranuras'}${build}`)
  if (m.pedidos.length) out.push(c('2', `«${m.pedidos.join('» + «')}»`))
  out.push('')

  const labelW = Math.max(8, ...m.slots.map((s) => s.label.length)) + 2
  const planoW = Math.max(6, ...m.slots.map((s) => s.planoLabel.length)) + 2
  let last: string | null = null
  for (const s of m.slots) {
    const plano = s.planoLabel !== last ? s.planoLabel : ''
    last = s.planoLabel
    out.push(`${c('1', plano.padEnd(planoW))}${c(tone[s.state], sym[s.state])} ${s.label.padEnd(labelW)}${detail(s)}`)
  }
  if (m.extras.length) {
    out.push('', c('1', 'Otras piezas encajadas'))
    for (const e of m.extras) out.push(`${' '.repeat(planoW)}${c(tone[e.state], sym[e.state])} ${e.pieza}${e.state === 'cambiada' ? c('34', `  cambiada${diff(e.cambios)}`) : ''}`)
  }

  const gaps = m.slots.filter((s) => s.state === 'falta' && s.sugerencias[0]).map((s) => s.sugerencias[0]!)
  const swaps = m.slots.filter((s) => s.state === 'a-mano' && s.sugerencias[0])
  if (gaps.length || swaps.length) out.push('')
  if (gaps.length) out.push(`${c('1', 'Encajar lo que falta:')}  puzel add ${gaps.join(' ')}`)
  for (const s of swaps) out.push(c('2', `${s.label} está escrito a mano (${s.archivo}); la biblioteca tiene ${s.sugerencias[0]} si prefieres una pieza probada.`))
  for (const a of m.avisos) out.push(c('33', `Aviso: ${a}`))
  out.push('', c('2', `${sym.encajada} encajada  ${c(tone.cambiada, sym.cambiada)} cambiada  ${c(tone['a-mano'], sym['a-mano'])} a mano  ${c(tone.falta, sym.falta)} falta`))
  return out.map((l) => clipLine(l, width)).join('\n')

  function detail(s: MapSlot): string {
    if (s.state === 'encajada') return s.pieza!
    if (s.state === 'cambiada') return `${s.pieza}  ${c('34', `cambiada${diff(s.cambios)}`)}`
    if (s.state === 'a-mano') return `${c('35', `a mano: ${s.archivo}`)}${s.sugerencias[0] ? c('2', `  ${sym.arrow} sugerida ${s.sugerencias[0]}`) : ''}`
    return `${c('33', 'falta')}${s.sugerencias.length ? `  ${sym.arrow} ${s.sugerencias.join(` ${sym.dot} `)}` : '  (sin piezas: escríbela tú)'}`
  }
  function diff(ch?: { mas?: number; menos?: number; archivos: string[] }) {
    if (!ch) return ''
    if (ch.mas != null) return ` +${ch.mas} −${ch.menos ?? 0}`
    return ch.archivos.length > 1 ? ` (${ch.archivos.length} archivos)` : ''
  }
}

/** Recorta por ancho visible (sin contar los códigos de color). */
function clipLine(line: string, width: number): string {
  // eslint-disable-next-line no-control-regex
  const visible = line.replace(/\x1b\[[0-9;]*m/g, '')
  if ([...visible].length <= width) return line
  // eslint-disable-next-line no-control-regex
  return [...visible].slice(0, width - 1).join('') + '…'
}
