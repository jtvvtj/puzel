/**
 * La lógica del tablero de notas (los post-it de «Anotar»): qué notas se ven, de qué color es cada papel, y cómo se dice
 * dónde y cuándo se escribió cada una. Sin React, para probarla sola.
 */
import { t } from '@/lib/idioma'
import { COLORES_NOTA, type ColorNota, type Ligada, type NotaT } from '@/lib/notas'

/** Lo que se ve: las notas de lo que se está mirando (el archivo abierto, la pieza…) o las de toda la app. */
export type Vista = 'aqui' | 'todas'

export const COLOR_POR_DEFECTO: ColorNota = 'amarillo'
export const esColor = (x: unknown): x is ColorNota => typeof x === 'string' && (COLORES_NOTA as readonly string[]).includes(x)
/** El color de la nota; las de antes de que hubiera colores (o con un color raro) son amarillas. */
export const colorDe = (n: Pick<NotaT, 'color'>): ColorNota => (esColor(n.color) ? n.color : COLOR_POR_DEFECTO)

/**
 * Los papeles: apagados en el tema oscuro, un poco más vivos en el claro. `doblez` es la esquina doblada, un tono más
 * oscuro del mismo papel. El texto encima es siempre oscuro (#24221a), que se lee bien en los diez.
 */
export const PAPELES: Record<ColorNota, { oscuro: string; doblezOscuro: string; claro: string; doblezClaro: string }> = {
  amarillo: { oscuro: '#e9dd9a', doblezOscuro: '#cfc27c', claro: '#f6e27c', doblezClaro: '#dcc65a' },
  rosado: { oscuro: '#e6b9c4', doblezOscuro: '#cc9dab', claro: '#f5b5c6', doblezClaro: '#de93a8' },
  celeste: { oscuro: '#b3d1e6', doblezOscuro: '#95b6cc', claro: '#a9d6f5', doblezClaro: '#83b9de' },
  verde: { oscuro: '#bcd9b0', doblezOscuro: '#9fbf93', claro: '#b4e3a2', doblezClaro: '#8fc87a' },
  naranjo: { oscuro: '#e8c69c', doblezOscuro: '#cdaa7f', claro: '#f7c78a', doblezClaro: '#e0a865' },
}

/** El color que se eligió la última vez (queda en este computador). */
const CLAVE_COLOR = 'puzel-notas-color'
export function colorGuardado(): ColorNota {
  try {
    const c = localStorage.getItem(CLAVE_COLOR)
    return esColor(c) ? c : COLOR_POR_DEFECTO
  } catch {
    return COLOR_POR_DEFECTO
  }
}
export function guardarColor(c: ColorNota) {
  try {
    localStorage.setItem(CLAVE_COLOR, c)
  } catch {}
}

/** «Lo mismo»: el mismo archivo (sin importar los renglones), la misma página, la misma pieza o la app entera. */
export function claveDe(l: Ligada): string {
  if (l.tipo === 'archivo') return `archivo:${l.ruta}`
  if (l.tipo === 'pagina') return `pagina:${l.ruta}`
  if (l.tipo === 'pieza') return `pieza:${l.nombre}`
  if (l.tipo === 'infra') return `infra:${l.id}`
  return 'app'
}
export const deLoMismo = (n: Pick<NotaT, 'ligada'>, l: Ligada) => claveDe(n.ligada) === claveDe(l)

/** Las notas que se ven: las de lo que se mira o todas; primero las pendientes, cada grupo como venía (lo nuevo arriba). */
export function filtrar<N extends Pick<NotaT, 'ligada' | 'estado'>>(notas: readonly N[], vista: Vista, aqui: Ligada): N[] {
  const ver = vista === 'todas' ? [...notas] : notas.filter((n) => deLoMismo(n, aqui))
  return [...ver.filter((n) => n.estado !== 'hecha'), ...ver.filter((n) => n.estado === 'hecha')]
}
export const cuantas = (notas: readonly Pick<NotaT, 'ligada'>[], aqui: Ligada) => notas.filter((n) => deLoMismo(n, aqui)).length

/** Lo que se está mirando, corto (para el selector): la ruta del archivo o de la página, o el nombre de la pieza. */
export function nombreCorto(l: Ligada): string {
  if (l.tipo === 'archivo' || l.tipo === 'pagina') return l.ruta
  if (l.tipo === 'pieza' || l.tipo === 'infra') return l.nombre
  return t('pantalla-archivos.notas.tablero.toda_la_app')
}
/** Los renglones como «12» o «12–14». */
const renglones = (desde: number, hasta: number) => (desde === hasta ? `${desde}` : `${desde}–${hasta}`)
/** Dónde va la nota, corto (para el pie del papel): «src/page.tsx:12–14», «/carrito», «Pagos» o «Toda la app». */
export function dondeCorto(n: Pick<NotaT, 'ligada' | 'donde'>): string {
  const l = n.ligada
  if (l.tipo === 'archivo' && l.desde) {
    const d = n.donde?.esta ? n.donde : null
    return `${l.ruta}:${d ? renglones(d.desde, d.hasta) : renglones(l.desde, l.hasta ?? l.desde)}`
  }
  return nombreCorto(l)
}
/** Si es una ruta (va en letra de código) o un nombre. */
export const esRuta = (l: Ligada) => l.tipo === 'archivo' || l.tipo === 'pagina'

/** Cuándo se escribió: «recién», «hoy 23:41», «ayer», «lunes» (en la última semana) o «12 dic». */
export function cuandoCorto(iso: string, ahora: Date = new Date(), loc = 'es'): string {
  const f = new Date(iso)
  if (Number.isNaN(f.getTime())) return ''
  const seg = (ahora.getTime() - f.getTime()) / 1000
  if (seg >= 0 && seg < 60) return t('pantalla-archivos.notas.tablero.recien')
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const dias = Math.round((dia(ahora) - dia(f)) / 86_400_000)
  if (dias === 0) return t('pantalla-archivos.notas.tablero.hoy', { hora: f.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', hour12: false }) })
  if (dias === 1) return t('pantalla-archivos.notas.tablero.ayer')
  if (dias > 1 && dias < 7) return f.toLocaleDateString(loc, { weekday: 'long' })
  return f.toLocaleDateString(loc, { day: 'numeric', month: 'short', ...(f.getFullYear() !== ahora.getFullYear() ? { year: 'numeric' } : {}) })
}
