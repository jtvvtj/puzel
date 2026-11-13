import { cn } from '@/lib/cn'

const MAP = {
  permissive: { label: 'Libre', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400', title: 'MIT/Apache/ISC: libre uso, conservar licencia' },
  attribution: { label: 'Atribución', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400', title: 'Requiere atribución visible' },
  restricted: { label: 'Uso privado', cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-400', title: 'Licencia restrictiva: solo dentro de apps, no redistribuir los componentes' },
} as const

export function LicenseBadge({ kind, className }: { kind: keyof typeof MAP; className?: string }) {
  const m = MAP[kind]
  return (
    <span title={m.title} className={cn('inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-medium', m.cls, className)}>
      {m.label}
    </span>
  )
}
