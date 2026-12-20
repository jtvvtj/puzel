/**
 * Tarjeta de repo (altura fija para la grilla virtualizada) + insignias compartidas con el detalle.
 */
import { GitFork, ShieldAlert, ShieldCheck, Sparkles, Star, Funnel, Clock } from '@/components/icons'
import type { IndexRow, Tier } from '../../../../../packages/catalog/src/index-format'
import { cn } from '@/lib/cn'
import { ACTIVITY_LABELS, activityOf, fmtNum, KIND_LABELS, PLATFORM_GROUPS, platformGroupsOf, relativeDate, scoreBreakdown, TIER_INFO, cleanDesc } from './catalog'

export const CARD_H = 216

/**
 * "Verificado" SOLO para T2/T3; "Auto-filtrado" para T1; T0 sin insignia de confianza.
 * Con `observations` > 0: «Verificado · con observaciones» (compila y todo se revisó, pero hay problemas reales).
 */
export function TierBadge({ tier, observations = 0, className }: { tier: Tier; observations?: number; className?: string }) {
  const info = TIER_INFO[tier]
  if (tier === 'T0')
    return (
      <span title={info.hint} className={cn('rounded-full border border-dashed px-2 py-0.5 text-[11px] text-muted-foreground', className)}>
        Indexado
      </span>
    )
  if (tier === 'T1')
    return (
      <span title={info.hint} className={cn('inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2 py-0.5 text-[11px] font-medium text-sky-800 dark:text-sky-300', className)}>
        <Funnel className="size-3" aria-hidden /> Auto-filtrado
      </span>
    )
  if (observations > 0)
    return (
      <span
        title={`Compila y pasó la revisión, pero tiene ${observations} problema(s) real(es) revisados a mano. Míralos en la ficha antes de usarla.`}
        className={cn('inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300', className)}
      >
        <ShieldAlert className="size-3" aria-hidden /> Verificado · con observaciones
      </span>
    )
  return (
    <span
      title={info.hint}
      className={cn('inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300', className)}
    >
      <ShieldCheck className="size-3" aria-hidden /> {tier === 'T3' ? 'Verificado · revisado' : 'Verificado'}
    </span>
  )
}

export const scoreTone = (sc: number) =>
  sc >= 80 ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300' : sc >= 60 ? 'bg-sky-500/15 text-sky-800 dark:text-sky-300' : 'bg-muted text-muted-foreground'

export function ScoreBadge({ r, className }: { r: IndexRow; className?: string }) {
  const tip = scoreBreakdown(r)
    .map((b) => `${b.label}: ${b.value}/${b.max}`)
    .join('\n')
  return (
    <div title={`Score ${r.sc}/100\n${tip}`} className={cn('flex shrink-0 flex-col items-center rounded-lg px-2 py-1 leading-none', scoreTone(r.sc), className)}>
      <span className="font-mono text-base font-bold tabular-nums">{r.sc}</span>
      <span className="mt-0.5 text-[9px] font-medium tracking-wide uppercase">score</span>
    </div>
  )
}

/** Mini barra apilada con el desglose del score (aporte de cada componente sobre 100). */
export function ScoreBar({ r }: { r: IndexRow }) {
  const parts = scoreBreakdown(r).filter((b) => b.value > 0)
  return (
    <div className="flex h-1 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
      {parts.map((b, i) => (
        <span key={b.key} className={cn('h-full', i % 2 ? 'bg-primary/45' : 'bg-primary/80')} style={{ width: `${b.value}%` }} />
      ))}
    </div>
  )
}

const ACT_DOT = { active: 'bg-emerald-500', recent: 'bg-sky-500', slow: 'bg-amber-500', stale: 'bg-neutral-400' } as const

export function RepoCard({ r, index, onOpen }: { r: IndexRow; index: number; onOpen: (r: IndexRow) => void }) {
  const act = activityOf(r.pu)
  const plats = platformGroupsOf(r.p)
  return (
    <article data-card-index={index} className="group relative flex h-full flex-col gap-2 rounded-xl border bg-card p-4 transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold">
            <a
              href={`#${encodeURIComponent(r.id)}`}
              onClick={(e) => {
                e.preventDefault()
                onOpen(r)
              }}
              className="outline-none after:absolute after:inset-0 after:content-['']"
            >
              <span className="text-muted-foreground">{r.r.split('/')[0]}/</span>
              {r.r.split('/').slice(1).join('/')}
            </a>
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1" title={`${r.st.toLocaleString('es')} estrellas`}>
              <Star className="size-3" aria-hidden /> {fmtNum(r.st)}
            </span>
            <span className="inline-flex items-center gap-1" title={`${r.fo.toLocaleString('es')} forks`}>
              <GitFork className="size-3" aria-hidden /> {fmtNum(r.fo)}
            </span>
            <span className="inline-flex items-center gap-1" title={`${ACTIVITY_LABELS[act]} · último push ${r.pu}`}>
              <span className={cn('size-1.5 rounded-full', ACT_DOT[act])} aria-hidden />
              <Clock className="size-3" aria-hidden /> {relativeDate(r.pu)}
            </span>
            <span className="truncate" title="Licencia (SPDX)">
              {r.l && r.l !== 'NOASSERTION' ? r.l : 'licencia ?'}
            </span>
          </p>
        </div>
        <ScoreBadge r={r} />
      </header>

      <p className="line-clamp-2 min-h-[2.5rem] text-sm text-pretty">{cleanDesc(r.d) || <span className="text-muted-foreground italic">Sin descripción.</span>}</p>
      {r.n ? <p className="line-clamp-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs text-amber-800 dark:text-amber-200">{r.n}</p> : <ScoreBar r={r} />}

      <footer className="mt-auto flex flex-nowrap items-center gap-1.5 overflow-hidden">
        <TierBadge tier={r.t} observations={r.v?.ob?.length ?? 0} />
        {r.top === 1 && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-200">
            <Sparkles className="size-3" aria-hidden /> Top
          </span>
        )}
        <span className="shrink-0 rounded-full border px-2 py-0.5 text-[11px]">{KIND_LABELS[r.k]}</span>
        {plats.slice(0, 2).map((p) => (
          <span key={p} className="shrink-0 rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">
            {PLATFORM_GROUPS[p].label}
          </span>
        ))}
        {r.s.slice(0, 3).map((s) => (
          <span key={s} className="truncate rounded-full bg-muted px-2 py-0.5 text-[11px]">
            {s}
          </span>
        ))}
      </footer>
    </article>
  )
}
