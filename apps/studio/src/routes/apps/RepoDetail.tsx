/**
 * Detalle de un repo del catálogo (drawer lateral): enlaces saneados, métricas, desglose
 * del score, señales de seguridad, verificación y comando `pnpm apps:clone <id>`.
 */
import { Check, Copy, ExternalLink, GitFork, Globe, FolderGit2, ShieldExclamationPoint, ShieldCheck, Star } from '@/components/icons'
import { useState, type ReactNode } from 'react'
import type { IndexRow } from '../../../../../packages/catalog/src/index-format'
import type { AvisoMarca } from '../../../../../packages/catalog/src/revision-semanal'
import { btn, Button, Dialog, toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { t as tr, useT, locale } from '@/lib/idioma'
import {
  ACTIVITY_LABELS,
  activityOf,
  cleanDesc,
  cloneCommand,
  isVerified,
  KIND_LABELS,
  LICENSE_FAMILIES,
  licenseFamily,
  PLATFORM_GROUPS,
  platformGroupsOf,
  relativeDate,
  repoHref,
  safeHref,
  textosMarca,
  scoreBreakdown,
  TIER_INFO,
} from './catalog'
import { scoreTone, TierBadge } from './RepoCard'

const CI_LABELS: Record<'success' | 'pending' | 'failure' | 'none', string> = {
  get success() { return tr('catalogo-inicio.detalle.ci_verde') },
  get pending() { return tr('catalogo-inicio.detalle.ci_curso') },
  get failure() { return tr('catalogo-inicio.detalle.ci_fallando') },
  get none() { return tr('catalogo-inicio.detalle.ci_sin') },
}
const BOT_LABELS: Record<'dependabot' | 'renovate' | 'none', string> = {
  dependabot: 'Dependabot',
  renovate: 'Renovate',
  get none() { return tr('catalogo-inicio.detalle.ninguno') },
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-dashed py-1.5 text-sm last:border-0">
      <dt className="shrink-0 text-muted-foreground">{k}</dt>
      <dd className="min-w-0 text-right break-words">{children}</dd>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="px-5 py-4">
      <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  )
}

function CloneCommand({ id }: { id: string }) {
  const t = useT()
  const cmd = cloneCommand(id)
  const [done, setDone] = useState(false)
  if (!cmd) return <p className="text-sm text-muted-foreground">{t('catalogo-inicio.detalle.id_no_valido')}</p>
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cmd)
      setDone(true)
      toast(t('catalogo-inicio.detalle.comando_copiado'))
      setTimeout(() => setDone(false), 1600)
    } catch {
      toast(t('catalogo-inicio.detalle.copiar_fallo'))
    }
  }
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-muted/40 py-1 pr-1 pl-3">
      <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[13px] whitespace-nowrap select-all">{cmd}</code>
      <Button size="icon-sm" variant="ghost" onClick={copy} aria-label={t('catalogo-inicio.detalle.copiar_comando')} title={t('catalogo-inicio.detalle.copiar')}>
        {done ? <Check /> : <Copy />}
      </Button>
    </div>
  )
}

export function RepoDetail({ r, onClose, marca }: { r: IndexRow | null; onClose: () => void; marca?: AvisoMarca | null }) {
  const t = useT()
  return (
    <Dialog open={!!r} onClose={onClose} side="right" title={r?.r ?? ''} description={r ? `${KIND_LABELS[r.k]} · ${r.lang ?? t('catalogo-inicio.detalle.lenguaje_incognito')}` : undefined} className="w-[min(94vw,38rem)]">
      {r && <DetailBody r={r} marca={marca} />}
    </Dialog>
  )
}

function DetailBody({ r, marca }: { r: IndexRow; marca?: AvisoMarca | null }) {
  const t = useT()
  const avisos = textosMarca(marca, t)
  const repo = repoHref(r.r)
  const home = safeHref(r.h)
  const parts = scoreBreakdown(r)
  const fam = licenseFamily(r.l)
  const act = activityOf(r.pu)
  const verified = isVerified(r.t)

  return (
    <div className="divide-y">
      <div className="space-y-3 px-5 pb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <TierBadge tier={r.t} observations={r.v?.ob?.length ?? 0} />
          {r.top === 1 && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-200">{t('catalogo-inicio.detalle.top_curado')}</span>}
          {platformGroupsOf(r.p).map((p) => (
            <span key={p} className="rounded-full border px-2 py-0.5 text-[11px]">
              {PLATFORM_GROUPS[p].label}
            </span>
          ))}
        </div>
        {r.d && <p className="text-sm text-pretty">{cleanDesc(r.d)}</p>}
        {avisos.length > 0 && (
          <div role="note" aria-label={t('catalogo-inicio.marca.titulo')} className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-100">
            {avisos.map((x) => <p key={x} className="font-medium">{x}</p>)}
          </div>
        )}
        {r.n && <p className="rounded-md bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-100">{r.n}</p>}
        <div className="flex flex-wrap gap-2">
          {repo && (
            <a href={repo} target="_blank" rel="noopener noreferrer" className={btn({ variant: 'primary' })}>
              <FolderGit2 /> {t('catalogo-inicio.detalle.repositorio')} <ExternalLink className="opacity-60" />
            </a>
          )}
          {home && (
            <a href={home} target="_blank" rel="noopener noreferrer nofollow" className={btn()} title={home}>
              <Globe /> {t('catalogo-inicio.detalle.sitio')} <ExternalLink className="opacity-60" />
            </a>
          )}
        </div>
        <p className={cn('flex items-start gap-2 rounded-lg px-3 py-2 text-xs', verified ? 'bg-emerald-500/10 text-emerald-900 dark:text-emerald-100' : 'bg-muted text-muted-foreground')}>
          {verified ? <ShieldCheck className="mt-px size-4 shrink-0" /> : <ShieldExclamationPoint className="mt-px size-4 shrink-0" />}
          <span>
            <b>{TIER_INFO[r.t].label}.</b> {TIER_INFO[r.t].hint} {t('catalogo-inicio.detalle.aviso_score')}
          </span>
        </p>
      </div>

      <Section title={t('catalogo-inicio.detalle.clonar')}>
        <CloneCommand id={r.id} />
        <p className="mt-2 text-xs text-muted-foreground">
          {t('catalogo-inicio.detalle.clonar_deja')} <code>vendor-apps/{r.id}</code> {t('catalogo-inicio.detalle.gitignored')}{r.sha ? <> {t('catalogo-inicio.detalle.clonar_sha')} <code>{r.sha}</code></> : null}.
        </p>
      </Section>

      <Section title={t('catalogo-inicio.detalle.seccion_score', { n: r.sc })}>
        <div className="mb-3 flex items-center gap-3">
          <span className={cn('rounded-lg px-2.5 py-1 font-mono text-xl font-bold tabular-nums', scoreTone(r.sc))}>{r.sc}</span>
          <p className="text-xs text-muted-foreground">{t('catalogo-inicio.detalle.score_explica')}</p>
        </div>
        <ul className="space-y-1.5">
          {parts.map((b) => {
            const neg = b.max < 0
            const pct = (b.value / b.max) * 100
            return (
              <li key={b.key} className="grid grid-cols-[9.5rem_1fr_3.5rem] items-center gap-2 text-xs">
                <span className="truncate text-muted-foreground">{b.label}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <span className={cn('block h-full rounded-full', neg ? 'bg-destructive' : 'bg-primary')} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
                </span>
                <span className={cn('text-right font-mono tabular-nums', neg && b.value < 0 && 'text-destructive')}>
                  {b.value}/{b.max}
                </span>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title={t('catalogo-inicio.detalle.metricas')}>
        <dl>
          <Row k={t('catalogo-inicio.detalle.estrellas')}>
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5" /> {r.st.toLocaleString(locale())}
            </span>
          </Row>
          <Row k={t('catalogo-inicio.detalle.forks')}>
            <span className="inline-flex items-center gap-1">
              <GitFork className="size-3.5" /> {r.fo.toLocaleString(locale())}
            </span>
          </Row>
          <Row k={t('catalogo-inicio.detalle.issues_abiertos')}>{r.is.toLocaleString(locale())}</Row>
          <Row k={t('catalogo-inicio.detalle.ultimo_push')}>
            {relativeDate(r.pu)} <span className="text-muted-foreground">({r.pu} · {ACTIVITY_LABELS[act].toLowerCase()})</span>
          </Row>
          {r.cr && <Row k={t('catalogo-inicio.detalle.creado')}>{r.cr}</Row>}
          {r.rel && <Row k={t('catalogo-inicio.detalle.ultimo_release')}>{r.rel}</Row>}
          <Row k={t('catalogo-inicio.comun.licencia')}>
            {r.l ?? t('catalogo-inicio.detalle.sin_dato')} <span className="text-muted-foreground">· {LICENSE_FAMILIES[fam].label}</span>
          </Row>
        </dl>
      </Section>

      <Section title={t('catalogo-inicio.detalle.seguridad')}>
        <dl>
          <Row k="CI">{CI_LABELS[r.ci]}</Row>
          <Row k="OpenSSF Scorecard">{r.sec.ssf != null ? `${r.sec.ssf}/10` : t('catalogo-inicio.detalle.sin_dato')}</Row>
          <Row k={t('catalogo-inicio.detalle.politica_seguridad')}>{r.sec.pol ? t('catalogo-inicio.detalle.si_seguridad') : t('catalogo-inicio.detalle.no')}</Row>
          <Row k={t('catalogo-inicio.detalle.bot_dependencias')}>{BOT_LABELS[r.sec.bot]}</Row>
          <Row k={t('catalogo-inicio.detalle.verificacion_t2')}>
            {r.v ? (
              <>
                {r.v.ok ? 'OK' : t('catalogo-inicio.detalle.fallo')} · {r.v.at} · {r.v.pm} · <code>{r.v.sha}</code>
              </>
            ) : (
              t('catalogo-inicio.detalle.no_compilado')
            )}
          </Row>
        </dl>
      </Section>

      {r.v?.ob?.length ? (
        <Section title={t('catalogo-inicio.detalle.observaciones_seguridad')}>
          <p className="mb-2 text-sm text-muted-foreground">
            {t('catalogo-inicio.detalle.observaciones_explica')}
          </p>
          <ul className="space-y-2">
            {r.v.ob.map((o) => (
              <li key={`${o.k}-${o.r}`} className="rounded-md border border-amber-500/30 bg-amber-500/5 p-2 text-sm">
                <div className="font-mono text-xs text-amber-800 dark:text-amber-300">
                  {o.k === 'osv' ? t('catalogo-inicio.detalle.dependencia') : t('catalogo-inicio.detalle.codigo')} · {o.r}
                </div>
                <div>{o.d}</div>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {(r.s.length > 0 || r.c.length > 0) && (
        <Section title={t('catalogo-inicio.detalle.stack_categorias')}>
          <div className="flex flex-wrap gap-1.5">
            {r.s.map((s) => (
              <span key={`s-${s}`} className="rounded-full bg-muted px-2 py-0.5 text-xs">
                {s}
              </span>
            ))}
            {r.c.map((c) => (
              <span key={`c-${c}`} className="rounded-full border px-2 py-0.5 text-xs">
                {c}
              </span>
            ))}
          </div>
        </Section>
      )}

      <Section title={t('catalogo-inicio.detalle.fuentes')}>
        <p className="text-xs text-muted-foreground">{r.src.join(' · ')}</p>
      </Section>
    </div>
  )
}
