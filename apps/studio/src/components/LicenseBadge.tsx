import { cn } from '@/lib/cn'
import { t, useT } from '@/lib/idioma'

export const LICENSE_INFO = {
  permissive: {
    get label() { return t('piezas.facetas.licencia_libre') },
    cls: 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
    dot: 'bg-emerald-500',
    get title() { return t('pantalla-barrido.licencia.permissive') },
  },
  attribution: {
    get label() { return t('piezas.facetas.licencia_atribucion') },
    cls: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
    dot: 'bg-amber-500',
    get title() { return t('pantalla-barrido.licencia.attribution') },
  },
  restricted: {
    get label() { return t('piezas.facetas.licencia_uso_privado') },
    cls: 'bg-rose-500/10 text-rose-800 dark:text-rose-300',
    dot: 'bg-rose-500',
    get title() { return t('pantalla-barrido.licencia.restricted') },
  },
} as const

export function LicenseBadge({ kind, className }: { kind: keyof typeof LICENSE_INFO; className?: string }) {
  useT() // se vuelve a dibujar al cambiar de idioma
  const m = LICENSE_INFO[kind] ?? LICENSE_INFO.permissive
  return (
    <span
      title={m.title}
      className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-px text-[10px] leading-4 font-medium', m.cls, className)}
    >
      <span aria-hidden className={cn('size-1.5 rounded-full', m.dot)} />
      {m.label}
      <span className="sr-only">: {m.title}</span>
    </span>
  )
}
