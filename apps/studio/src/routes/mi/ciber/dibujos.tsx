/** Los dos trazos del artefacto (escudo y palomita), con el color por tono: en oscuro calcado, en claro con contraste AA. */
import { cn } from '@/lib/cn'

const TONO = {
  ok: 'text-[#2b8a4b] dark:text-[#86cf9a]',
  mal: 'text-[#b3261e] dark:text-[#f0857c]',
  azul: 'text-enlace',
} as const

/** El escudo de los grupos de reglas (20 px) y de «Qué resistió» (18 px). */
export function Escudo({ tono, size = 20 }: { tono: 'ok' | 'mal'; size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={cn('shrink-0', TONO[tono])}>
      <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />
    </svg>
  )
}

/** La palomita azul de «Cómo se comprueban» y la verde de los límites. */
export function Palomita({ tono = 'azul', size = 18 }: { tono?: 'azul' | 'ok'; size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={cn('shrink-0', TONO[tono])}>
      <path d="M5 12l5 5 9-10" />
    </svg>
  )
}
