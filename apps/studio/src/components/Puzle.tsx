/** El rompecabezas de Puzel: partes de una app, avance y pruebas. Las piezas encajan de verdad entre vecinas. */
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { t } from '@/lib/idioma'

export type Tono = 1 | 2 | 3 | 4 | 5 | 'falta' | 'espera'
export interface PiezaT { nombre: ReactNode; tono: Tono; icono?: ReactNode; titulo?: string; alElegir?: () => void; activa?: boolean }
const COLOR = { 1: '#1b5b7b', 2: '#297aa0', 3: '#3994bc', 4: '#62b4d8', 5: '#a6d5e9' } as const
const TEXTO = { 1: '#fff', 2: '#fff', 3: '#06202c', 4: '#06202c', 5: '#06202c' } as const
// la pestaña de una pieza, en proporción a su tamaño (cuello angosto y cabeza redonda)
const CURVA = [0.15, 0, 0.42, -0.02, 0.41, 0.07, 0.4, 0.12, 0.34, 0.13, 0.34, 0.19, 0.34, 0.28, 0.66, 0.28, 0.66, 0.19, 0.66, 0.13, 0.6, 0.12, 0.59, 0.07, 0.58, -0.02, 0.85, 0, 1, 0]

/** Un azar que siempre da lo mismo para el mismo tablero. */
const azar = (n: number) => {
  let x = n * 2654435761
  return () => ((x = Math.imul(x ^ (x >>> 15), 2246822519) + 0x6d2b79f5) >>> 0) % 2 ? 1 : -1
}
function trazos(filas: number, cols: number, w: number, h: number, semilla: number, pestana = 0.5) {
  const r = azar(semilla)
  const H = Array.from({ length: filas + 1 }, (_, f) => Array.from({ length: cols }, () => (f && f < filas ? r() : 0)))
  const V = Array.from({ length: filas }, () => Array.from({ length: cols + 1 }, (_, c) => (c && c < cols ? r() : 0)))
  const k = Math.min(w, h) * pestana
  return (f: number, c: number) => {
    const [x, y] = [c * w, f * h]
    let d = `M${x} ${y}`
    const lado = (g: number, L: number, p: (u: number, v: number) => [number, number]) => {
      if (g) {
        const a = (L - k) / 2
        d += `L${p(a, 0).map((n) => n.toFixed(1)).join(' ')}`
        for (let i = 0; i < CURVA.length; i += 6) d += `C${[0, 2, 4].map((j) => p(a + CURVA[i + j]! * k, CURVA[i + j + 1]! * k * g).map((n) => n.toFixed(1)).join(' ')).join(' ')}`
      }
      d += `L${p(L, 0).map((n) => n.toFixed(1)).join(' ')}`
    }
    lado(-H[f]![c]!, w, (u, v) => [x + u, y - v])
    lado(V[f]![c + 1]!, h, (u, v) => [x + w + v, y + u])
    lado(H[f + 1]![c]!, w, (u, v) => [x + w - u, y + h + v])
    lado(-V[f]![c]!, h, (u, v) => [x - v, y + h - u])
    return `${d}Z`
  }
}

/** Partes con nombre. Donde no caben (según el ancho del recuadro, no de la pantalla) usa menos columnas. */
export function Tablero({ piezas, cols = 5, colsChico = 3, alto = 0.62, altoChico = 0.86, semilla = 5, etiqueta, className }: { piezas: PiezaT[]; cols?: number; colsChico?: number; alto?: number; altoChico?: number; semilla?: number; etiqueta: string; className?: string }) {
  return (
    <div className={cn('@container', className)}>
      <Cuadro piezas={piezas} cols={colsChico} alto={altoChico} semilla={semilla} etiqueta={etiqueta} className={cols > 5 ? '@2xl:hidden' : '@lg:hidden'} />
      <Cuadro piezas={piezas} cols={cols} alto={alto} semilla={semilla} etiqueta={etiqueta} className={cols > 5 ? '@max-2xl:hidden' : '@max-lg:hidden'} />
    </div>
  )
}
function Cuadro({ piezas, cols, alto, semilla, etiqueta, className }: { piezas: PiezaT[]; cols: number; alto: number; semilla: number; etiqueta: string; className: string }) {
  const filas = Math.ceil(piezas.length / cols)
  const [w, h] = [200, 200 * alto]
  const d = trazos(filas, cols, w, h, semilla)
  const orden = piezas.map((p, i) => [p, i] as const).sort(([a], [b]) => Number(typeof a.tono === 'number') - Number(typeof b.tono === 'number'))
  return (
    <div className={cn('relative', className)} style={{ aspectRatio: `${cols * w} / ${filas * h}` }}>
      <svg viewBox={`0 0 ${cols * w} ${filas * h}`} className="absolute inset-0 size-full overflow-visible" aria-hidden>
        {orden.map(([p, i]) => {
          const puesta = typeof p.tono === 'number'
          return (
            <path
              key={i}
              d={d(Math.floor(i / cols), i % cols)}
              fill={puesta ? COLOR[p.tono as 1] : 'var(--card)'}
              stroke={puesta ? 'var(--fondo)' : p.tono === 'falta' ? 'var(--ring)' : 'var(--input)'}
              strokeWidth={puesta ? 3 : 2}
              strokeDasharray={p.tono === 'falta' ? '7 7' : undefined}
              className="transition-[fill] duration-500"
            />
          )
        })}
      </svg>
      <ul aria-label={etiqueta} className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${filas}, minmax(0, 1fr))` }}>
        {piezas.map((p, i) => {
          const clase = cn('flex size-full flex-col items-center justify-center gap-1.5 px-[15%] text-center text-[13px] leading-tight font-semibold sm:text-sm', p.alElegir && 'cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-[-8px] focus-visible:outline-current', p.activa && 'underline decoration-2 underline-offset-4')
          const estilo = { color: typeof p.tono === 'number' ? TEXTO[p.tono] : p.tono === 'falta' ? 'var(--enlace)' : 'var(--muted-foreground)' }
          return (
            <li key={i} className="min-w-0">
              {p.alElegir ? (
                <button type="button" onClick={p.alElegir} aria-pressed={p.activa} title={p.titulo} className={clase} style={estilo}>
                  {p.icono}
                  {p.nombre}
                </button>
              ) : (
                <span className={clase} style={estilo} title={p.titulo}>
                  {p.icono}
                  {p.nombre}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Una pieza por prueba pasada. */
export function Muro({ hechas, total, className }: { hechas: number; total: number; className?: string }) {
  const filas = total > 60 ? 5 : total > 20 ? 4 : 3
  const cols = Math.max(1, Math.ceil(total / filas))
  const [w, h] = [40, 40]
  const d = trazos(filas, cols, w, h, 3, 0.8)
  return (
    <svg viewBox={`0 0 ${cols * w} ${filas * h}`} className={cn('block w-full overflow-visible', className)} role="img" aria-label={t('pantalla-barrido.pruebas_pasadas', { n: hechas, total })}>
      {Array.from({ length: total }, (_, i) => {
        const [c, f] = [Math.floor(i / filas), i % filas]
        const on = i < hechas
        return <path key={i} d={d(f, c)} fill={on ? COLOR[(Math.min(3, Math.floor((c * 4) / cols)) + 1) as 1] : 'var(--card)'} stroke={on ? 'var(--fondo)' : 'var(--input)'} strokeWidth={1.4} />
      })}
    </svg>
  )
}
/** El logo de Puzel: una pieza cuadrada con una muesca redonda hacia adentro en cada lado (mismo dibujo que src/assets/logo-puzel.svg). */
export const LOGO_PIEZA = 'M2 2H9.5v1a2.5 2.5 0 0 0 5 0V2H22v7.5h-1a2.5 2.5 0 0 0 0 5h1V22h-7.5v-1a2.5 2.5 0 0 0-5 0v1H2v-7.5h1a2.5 2.5 0 0 0 0-5H2Z'
export const Logo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={cn('size-6 shrink-0 fill-[#2f6fd6] dark:fill-[#3d8fd1]', className)}>
    <path d={LOGO_PIEZA} />
  </svg>
)
