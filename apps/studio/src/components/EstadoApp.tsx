/** Cómo va cada app, en chico: para el selector de arriba y la barra de abajo. */
import { Loader2 } from '@/components/icons'
import { cn } from '@/lib/cn'
import { t as tr, useT } from '@/lib/idioma'
import { andando, type Resumen } from '@/lib/taller'

/** Terminó la copia sin IA y espera que la persona diga si es la que quería. */
export const esperaRevision = (a: Resumen) => a.pausa === 'copia' && !andando(a.fase)
const conPendientes = (a: Resumen) => a.fase === 'con_pendientes' || (!andando(a.fase) && a.detalles?.length > 0)

/** «Armo la copia (paso 2 de 4) · faltan ~5 min aprox.» */
export function dichoAvance(a: Resumen): string {
  if (esperaRevision(a)) return tr('pantalla-marco.estado.espera_revision')
  const que = (a.ahora || tr('pantalla-marco.estado.trabajando')).replace(/[.…]+$/, '')
  const paso = a.avance ? tr('pantalla-marco.estado.paso', { n: a.avance.n, de: a.avance.de }) : ''
  return `${que}${paso}${a.avance ? ` · ${a.avance.falta}` : ''}`
}

/** Junto al nombre: un círculo que gira si trabaja, «espera tu decisión» si está en pausa, un punto si tiene pendientes. */
export function IndicadorApp({ app, className }: { app: Resumen; className?: string }) {
  const t = useT()
  if (andando(app.fase))
    return (
      <span className={cn('inline-flex shrink-0 items-center', className)} title={t('pantalla-marco.estado.trabajando')}>
        <Loader2 className="size-3.5 text-enlace motion-safe:animate-spin" aria-hidden />
        <span className="sr-only">{t('pantalla-marco.estado.trabajando')}</span>
      </span>
    )
  if (esperaRevision(app)) return <span className={cn('shrink-0 text-xs font-medium whitespace-nowrap text-aviso', className)}>{t('pantalla-marco.estado.espera_decision')}</span>
  if (conPendientes(app))
    return (
      <span className={cn('inline-flex shrink-0 items-center', className)} title={t('pantalla-marco.estado.tiene_pendientes')}>
        <span className="size-2 rounded-full bg-aviso" aria-hidden />
        <span className="sr-only">{t('pantalla-marco.estado.tiene_pendientes')}</span>
      </span>
    )
  return null
}
