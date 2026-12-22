/** Lo que comparten las cuatro pestañas de «Ciberseguridad»: el encabezado, las secciones, y qué se ve si algo falla o todavía no hay nada. */
import type { ReactNode } from 'react'
import { Dicho } from '@/components/piezas-ui'
import { btn } from '@/components/ui'
import { useT } from '@/lib/idioma'
import type { Hallazgo } from './tipos'

export const SECCION = 'rounded-[10px] bg-card p-5'
export const KPI_GRID = 'grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]'
const TAM = 'h-11 rounded-lg px-[18px] text-[15px] font-semibold'
export const BOTON_AZUL = btn({ variant: 'primary', size: 'md', className: TAM })
export const BOTON_GRIS = btn({ size: 'md', className: TAM })
export const BOTON_ROJO = btn({ variant: 'danger', size: 'md', className: TAM })

export const SEVERIDAD: Record<Hallazgo['severidad'], string> = {
  alta: 'bg-[#f6d7d3] text-[#8c2b23] dark:bg-[#5a2723] dark:text-[#ffd2cd]',
  media: 'bg-[#f3e3bd] text-[#7a5b10] dark:bg-[#4a3b1c] dark:text-[#ffe2a8]',
}

export function Encabezado({ titulo, bajada, children }: { titulo: ReactNode; bajada?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="min-w-0 flex-1 basis-[420px]">
        <h1 className="mb-1.5 text-[30px] leading-[1.15] font-bold tracking-tight text-balance">{titulo}</h1>
        {bajada && <p className="max-w-[68ch] text-pretty text-muted-foreground">{bajada}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  )
}

export function CabezaSe({ titulo, nota }: { titulo: ReactNode; nota?: ReactNode }) {
  return (
    <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 className="text-[17px] font-semibold">{titulo}</h2>
      {nota && <span className="text-sm text-muted-foreground">{nota}</span>}
    </div>
  )
}

/** El motor falló: lo que dijo y cómo pedirlo de nuevo. Nunca datos en su lugar. */
export function Falla({ error, otraVez }: { error: string; otraVez: () => void }) {
  const t = useT()
  return (
    <Dicho titulo={t('pantalla-ciber.comun.error')} der={<button type="button" onClick={otraVez} className={BOTON_GRIS}>{t('pantalla-mi-3.comun.reintentar')}</button>}>
      {error}
    </Dicho>
  )
}

/** Todavía no hay ataque: una frase y el botón para prepararlo. */
export function Vacio({ titulo, texto, alPreparar }: { titulo: string; texto: string; alPreparar: () => void }) {
  const t = useT()
  return (
    <section className={`${SECCION} flex flex-col items-start gap-4 py-8`}>
      <div>
        <h1 className="text-xl font-semibold">{titulo}</h1>
        <p className="mt-1.5 max-w-[60ch] text-muted-foreground">{texto}</p>
      </div>
      <button type="button" onClick={alPreparar} className={BOTON_AZUL}>{t('pantalla-ciber.pasos.preparar')}</button>
    </section>
  )
}
