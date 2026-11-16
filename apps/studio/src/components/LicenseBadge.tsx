import { cn } from '@/lib/cn'

export const LICENSE_INFO = {
  permissive: {
    label: 'Libre',
    cls: 'border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/20 dark:text-emerald-300',
    dot: 'bg-emerald-500',
    title: 'Licencia permisiva (MIT/Apache/ISC/BSD): uso libre, conservando el aviso de licencia',
  },
  attribution: {
    label: 'Atribución',
    cls: 'border-amber-600/25 bg-amber-500/10 text-amber-800 dark:border-amber-400/20 dark:text-amber-300',
    dot: 'bg-amber-500',
    title: 'Requiere atribución visible al autor original',
  },
  restricted: {
    label: 'Uso privado',
    cls: 'border-rose-600/20 bg-rose-500/10 text-rose-800 dark:border-rose-400/20 dark:text-rose-300',
    dot: 'bg-rose-500',
    title: 'Licencia restrictiva: úsalo dentro de tus apps, pero no redistribuyas los componentes',
  },
} as const

export function LicenseBadge({ kind, className }: { kind: keyof typeof LICENSE_INFO; className?: string }) {
  const m = LICENSE_INFO[kind] ?? LICENSE_INFO.permissive
  return (
    <span
      title={m.title}
      className={cn('inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-px text-[10px] leading-4 font-medium', m.cls, className)}
    >
      <span aria-hidden className={cn('size-1.5 rounded-full', m.dot)} />
      {m.label}
      <span className="sr-only">: {m.title}</span>
    </span>
  )
}
