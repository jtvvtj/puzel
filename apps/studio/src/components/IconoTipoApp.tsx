/**
 * El ícono de cada tipo de app. Un juego propio de Puzel, hermano del de «Arquitectura» (escritorio/iconos-mapa.tsx):
 * cuadrado de un color plano según su familia y un dibujo blanco de línea pareja. Sin degradados, sombras ni contornos.
 *
 * Todos se dibujan en una cuadrícula de 24 con la misma línea y el mismo margen, y se entienden a 16 px.
 * Son decorativos: el nombre del tipo siempre va escrito al lado.
 */
import type { ReactNode } from 'react'

/** Un color por familia. El blanco contrasta al menos 4,5:1 con todos. */
export const FAMILIA = {
  negocio: '#2e7d5b',
  salir: '#b0581a',
  personas: '#bf4059',
  saber: '#177a85',
  entretener: '#7453b5',
  pantallas: '#2f6fd6',
  otra: '#5a6b86',
} as const

const W = '#fff'
const punto = (cx: number, cy: number, r = 1.1) => <circle cx={cx} cy={cy} r={r} fill={W} stroke="none" />

/** Cada tipo: su familia y su dibujo (la línea la pone el componente). */
export const ICONOS: Record<string, { color: string; dibujo: ReactNode }> = {
  tienda: {
    color: FAMILIA.negocio,
    dibujo: (
      <>
        <path d="M4.8 9.8 6.6 5.4h10.8l1.8 4.4a2.4 2.4 0 0 1-4.8 0 2.4 2.4 0 0 1-4.8 0 2.4 2.4 0 0 1-4.8 0z" />
        <path d="M6.4 12.4v5.2A1.4 1.4 0 0 0 7.8 19h8.4a1.4 1.4 0 0 0 1.4-1.4v-5.2" />
      </>
    ),
  },
  suscripciones: {
    color: FAMILIA.negocio,
    dibujo: (
      <>
        <path d="M5.4 11.2a6.7 6.7 0 0 1 12-3.2M18.6 12.8a6.7 6.7 0 0 1-12 3.2" />
        <path d="M17.8 4.8v3.5h-3.5M6.2 19.2v-3.5h3.5" />
        {punto(12, 12, 1.7)}
      </>
    ),
  },
  contabilidad: {
    color: FAMILIA.negocio,
    dibujo: (
      <>
        <rect x="5.6" y="4.8" width="12.8" height="14.4" rx="1.8" />
        <path d="M9.2 8.1h5.6" />
        {punto(9.75, 11.9, 1.2)}
        {punto(14.25, 11.9, 1.2)}
        {punto(9.75, 15.75, 1.2)}
        {punto(14.25, 15.75, 1.2)}
      </>
    ),
  },
  reservas: {
    color: FAMILIA.salir,
    dibujo: (
      <>
        <rect x="5" y="6.4" width="14" height="12.6" rx="1.8" />
        <path d="M5 10.2h14M8.8 4.8v3M15.2 4.8v3" />
        <path d="M9.4 14.5l1.9 1.9 3.4-3.5" />
      </>
    ),
  },
  delivery: {
    color: FAMILIA.salir,
    dibujo: (
      <>
        <path d="M6.2 16.2H6a1.4 1.4 0 0 1-1.4-1.4V7.8A1.4 1.4 0 0 1 6 6.4h6.2a1.4 1.4 0 0 1 1.4 1.4v8.4h-3.4" />
        <path d="M13.6 9.8h2.5a1.4 1.4 0 0 1 1.1.5l1.9 2.3a1.4 1.4 0 0 1 .3.9v1.3a1.4 1.4 0 0 1-1.4 1.4" />
        <circle cx="8.2" cy="16.4" r="1.9" />
        <circle cx="15.9" cy="16.4" r="1.9" />
      </>
    ),
  },
  chat: {
    color: FAMILIA.personas,
    dibujo: (
      <>
        <path d="M6.8 5.6h10.4A1.8 1.8 0 0 1 19 7.4v6.8a1.8 1.8 0 0 1-1.8 1.8h-5.4L8.2 19v-3H6.8A1.8 1.8 0 0 1 5 14.2V7.4a1.8 1.8 0 0 1 1.8-1.8z" />
        {punto(8.6, 10.8)}
        {punto(12, 10.8)}
        {punto(15.4, 10.8)}
      </>
    ),
  },
  salud: {
    color: FAMILIA.personas,
    dibujo: (
      <>
        <path d="M12 19C7.4 15.6 4.8 12.9 4.8 9.6a3.9 3.9 0 0 1 7.2-2.1 3.9 3.9 0 0 1 7.2 2.1c0 3.3-2.6 6-7.2 9.4z" />
        <path d="M12 10.2v4M10 12.2h4" />
      </>
    ),
  },
  aprendizaje: {
    color: FAMILIA.saber,
    dibujo: (
      <>
        <path d="M12 5.6 19.4 9.4 12 13.2 4.6 9.4z" />
        <path d="M7.6 11.4v4.4c0 1.4 2 2.5 4.4 2.5s4.4-1.1 4.4-2.5v-4.4M19.4 9.4v5" />
      </>
    ),
  },
  contenido: {
    color: FAMILIA.saber,
    dibujo: (
      <>
        <path d="M16 18.6V7a1.4 1.4 0 0 0-1.4-1.4H6.4A1.4 1.4 0 0 0 5 7v9.9a1.8 1.8 0 0 0 1.8 1.8h10.7a1.5 1.5 0 0 0 1.5-1.5V9.4h-3" />
        <path d="M8.2 10h4.6M8.2 14h4.6" />
      </>
    ),
  },
  ia: {
    color: FAMILIA.saber,
    dibujo: (
      <>
        <rect x="7.2" y="7.2" width="9.6" height="9.6" rx="1.8" />
        <path d="M10 7.2V4.8M14 7.2V4.8M10 19.2v-2.4M14 19.2v-2.4M7.2 10H4.8M7.2 14H4.8M19.2 10h-2.4M19.2 14h-2.4" />
        <path d="M12 9.2c.3 1.8 1 2.5 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.3 2.5-1 2.8-2.8z" fill={W} stroke="none" />
      </>
    ),
  },
  juego: {
    color: FAMILIA.entretener,
    dibujo: (
      <>
        <path d="M8.4 7.2h7.2a3.4 3.4 0 0 1 3.3 2.7l.9 4.6a2.2 2.2 0 0 1-3.9 1.8l-1.3-1.7H9.4l-1.3 1.7a2.2 2.2 0 0 1-3.9-1.8l.9-4.6a3.4 3.4 0 0 1 3.3-2.7z" />
        <path d="M9.4 9.7v2.8M8 11.1h2.8" />
        {punto(14.9, 11.1)}
      </>
    ),
  },
  video: {
    color: FAMILIA.entretener,
    dibujo: (
      <>
        <rect x="4.8" y="6" width="14.4" height="12" rx="1.8" />
        <path d="M10.4 9.6v4.8l4-2.4z" fill={W} />
      </>
    ),
  },
  archivos: {
    color: FAMILIA.pantallas,
    dibujo: <path d="M4.8 16.4V7.6A1.6 1.6 0 0 1 6.4 6h3.4l2 2.4h5.8a1.6 1.6 0 0 1 1.6 1.6v6.4a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6zM4.8 11.6h14.4" />,
  },
  celular: {
    color: FAMILIA.pantallas,
    dibujo: (
      <>
        <rect x="7.2" y="4.8" width="9.6" height="14.4" rx="1.8" />
        <path d="M11 16.2h2" />
      </>
    ),
  },
  pagina: {
    color: FAMILIA.pantallas,
    dibujo: (
      <>
        <rect x="4.8" y="5.6" width="14.4" height="12.8" rx="1.8" />
        <path d="M4.8 9.4h14.4M8 12.6h4M8 15.4h7" />
      </>
    ),
  },
  otra: {
    color: FAMILIA.otra,
    dibujo: <path d="M6 8.6h2.7a2.1 2.1 0 1 1 3.8 0h2.3a1.4 1.4 0 0 1 1.4 1.4v2.1a2.1 2.1 0 1 1 0 3.8v1.7a1.4 1.4 0 0 1-1.4 1.4H6A1.4 1.4 0 0 1 4.6 17.6V10A1.4 1.4 0 0 1 6 8.6z" />,
  },
}

/** Sobre una pieza de color, la pieza ya es el fondo: queda solo el dibujo, del color de su texto. */
export const SOBRE_PIEZA = "[&>rect]:fill-none [&>g]:stroke-current [&_[fill='#fff']]:fill-current"

export function IconoTipoApp({ tipo, tamano = 20, className }: { tipo: string; tamano?: number; className?: string }) {
  const { color, dibujo } = (Object.hasOwn(ICONOS, tipo) && ICONOS[tipo]) || ICONOS.otra!
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 24 24" aria-hidden className={className} style={{ display: 'block', flexShrink: 0 }}>
      <rect width="24" height="24" rx="5" fill={color} />
      <g fill="none" stroke={W} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {dibujo}
      </g>
    </svg>
  )
}
