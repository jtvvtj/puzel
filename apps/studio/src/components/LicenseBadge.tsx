import { cn } from '@/lib/cn'

export const LICENSE_INFO = {
  permissive: {
    label: 'Libre',
    cls: 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
    dot: 'bg-emerald-500',
    title: 'Licencia permisiva (MIT/Apache/ISC/BSD): uso libre, conservando el aviso de licencia',
  },
  attribution: {
    label: 'Atribución',
    cls: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
    dot: 'bg-amber-500',
    title: 'Requiere atribución visible al autor original',
  },
  restricted: {
    label: 'Uso privado',
    cls: 'bg-rose-500/10 text-rose-800 dark:text-rose-300',
    dot: 'bg-rose-500',
    title: 'Licencia restrictiva: úsalo dentro de tus apps, pero no redistribuyas los componentes',
  },
} as const

export function LicenseBadge({ kind, className }: { kind: keyof typeof LICENSE_INFO; className?: string }) {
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
