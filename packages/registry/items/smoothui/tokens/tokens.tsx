import { cn } from '@reg/lib/utils'

const BRAND = ['brand', 'brand-secondary', 'brand-light', 'brand-lighter', 'brand-ink'] as const
const STATUS = ['blue', 'amber', 'green', 'success', 'warning', 'info', 'destructive'] as const
const SMOOTH = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950', '1000'] as const

export type SmoothuiTokensProps = {
  /** Título de la paleta */
  title?: string
  /** Mostrar la escala neutra smooth-50…1000 */
  showNeutrals?: boolean
  className?: string
}

/** Paleta de tokens de SmoothUI: brand, colores de estado y la escala neutra (cambia con el modo oscuro). */
export function SmoothuiTokens({ title = 'Tokens de SmoothUI', showNeutrals = true, className }: SmoothuiTokensProps) {
  return (
    <div className={cn('w-full max-w-xl space-y-4 rounded-2xl border bg-background p-5 text-foreground shadow-sm', className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-medium text-on-brand">brand</span>
      </div>
      <Row label="Marca" names={BRAND.map((n) => `--color-${n}`)} />
      <Row label="Estado" names={STATUS.map((n) => (n === 'destructive' ? '--color-destructive' : `--color-${n}`))} />
      {showNeutrals && <Row label="Neutros" names={SMOOTH.map((n) => `--color-smooth-${n}`)} small />}
    </div>
  )
}

function Row({ label, names, small }: { label: string; names: string[]; small?: boolean }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {names.map((v) => (
          <div key={v} title={v} className={cn('rounded-md border border-black/5 shadow-inner dark:border-white/10', small ? 'size-7' : 'h-9 w-14')} style={{ background: `var(${v})` }} />
        ))}
      </div>
    </div>
  )
}
