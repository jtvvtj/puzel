/**
 * Catálogo de apps (/apps): repos de apps, templates y boilerplates con puntaje automático
 * de calidad/seguridad. Lee data/apps/index.json (lo genera `pnpm --filter @tgh/catalog refresh`).
 */
import { useEffect, useMemo, useState } from 'react'
import { ExternalLink, GitFork, Search, ShieldCheck, Star } from 'lucide-react'
import type { IndexFile, IndexRow, Kind, Tier } from '../../../../../packages/catalog/src/index-format'
import { SCORE_KEYS, SCORE_MAX } from '../../../../../packages/catalog/src/index-format'
import { Button, EmptyState } from '@/components/ui'
import { cn } from '@/lib/cn'

// glob: si el índice aún no existe, el build no falla (la página muestra cómo generarlo)
// (?url + fetch: el JSON pesa varios MB y no conviene transformarlo como módulo)
const indexUrls = import.meta.glob<string>('../../../../../data/apps/index.json', { query: '?url', import: 'default', eager: true })
const indexUrl = Object.values(indexUrls)[0]
const loadIndex = indexUrl
  ? async (): Promise<IndexFile> => {
      const r = await fetch(indexUrl)
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return (await r.json()) as IndexFile
    }
  : undefined

const KIND_LABELS: Record<Kind, string> = { app: 'App', template: 'Template', boilerplate: 'Boilerplate', example: 'Ejemplo' }
const TIER_INFO: Record<Tier, { label: string; hint: string; cls: string }> = {
  T0: { label: 'Indexado', hint: 'Encontrado y medido, pero no pasa el filtro automático (score < 60).', cls: 'bg-neutral-500/10 text-neutral-600' },
  T1: { label: 'Auto-filtrado', hint: 'Score ≥ 60: activo, con licencia y sin señales graves. No se ha compilado.', cls: 'bg-sky-500/10 text-sky-700' },
  T2: { label: 'Verificado', hint: 'Compilado de verdad y sin hallazgos en osv-scanner/gitleaks.', cls: 'bg-emerald-500/10 text-emerald-700' },
  T3: { label: 'Revisado a mano', hint: 'Verificado y revisado manualmente.', cls: 'bg-violet-500/10 text-violet-700' },
}
const SCORE_LABELS: Record<(typeof SCORE_KEYS)[number], string> = {
  stars: 'Estrellas',
  recency: 'Actividad reciente',
  scorecard: 'OpenSSF Scorecard',
  ci: 'CI en verde',
  license: 'Licencia OSI',
  forks: 'Forks',
  releases: 'Releases',
  securityPolicy: 'Política de seguridad',
  dependencyBot: 'Bot de dependencias',
  vulns: 'Vulnerabilidades',
}
type Sort = 'score' | 'stars' | 'recent'
const PAGE = 60
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
/** Homepages vienen de datos externos (GitHub): solo http(s). */
const safeHref = (u: string | null | undefined) => {
  try {
    const p = new URL(u ?? '')
    return p.protocol === 'https:' || p.protocol === 'http:' ? p.href : null
  } catch {
    return null
  }
}
const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n))

function topValues(rows: IndexRow[], get: (r: IndexRow) => string[] | string | null, n: number): [string, number][] {
  const c = new Map<string, number>()
  for (const r of rows) {
    const v = get(r)
    for (const x of Array.isArray(v) ? v : v ? [v] : []) c.set(x, (c.get(x) ?? 0) + 1)
  }
  return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, n)
}

function Chips({ title, values, selected, onToggle, labels }: { title: string; values: [string, number][]; selected: Set<string>; onToggle: (v: string) => void; labels?: Record<string, string> }) {
  if (!values.length) return null
  return (
    <div>
      <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      <div className="flex flex-wrap gap-1.5">
        {values.map(([v, n]) => (
          <button
            key={v}
            type="button"
            onClick={() => onToggle(v)}
            className={cn('rounded-full border px-2.5 py-0.5 text-xs transition', selected.has(v) ? 'border-foreground bg-foreground text-background' : 'hover:bg-muted')}
          >
            {labels?.[v] ?? v} <span className="opacity-60">{n}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function RepoCard({ r }: { r: IndexRow }) {
  const tier = TIER_INFO[r.t]
  const breakdown = SCORE_KEYS.map((k, i) => `${SCORE_LABELS[k]}: ${r.sb[i] ?? 0}/${SCORE_MAX[k]}`).join('\n')
  return (
    <article className="flex flex-col gap-2 rounded-xl border bg-card p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <a href={`https://github.com/${r.r}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold break-all hover:underline">
            {r.r} <ExternalLink size={12} className="shrink-0 opacity-50" />
          </a>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><Star size={12} /> {fmt(r.st)}</span>
            <span className="inline-flex items-center gap-1"><GitFork size={12} /> {fmt(r.fo)}</span>
            <span>{KIND_LABELS[r.k]}</span>
            {r.l && <span>{r.l}</span>}
            <span>push {r.pu}</span>
          </p>
        </div>
        <div title={breakdown} className={cn('shrink-0 rounded-lg px-2 py-1 text-center font-mono text-sm font-bold tabular-nums', r.sc >= 75 ? 'bg-emerald-500/15 text-emerald-700' : r.sc >= 60 ? 'bg-sky-500/15 text-sky-700' : 'bg-neutral-500/10 text-neutral-600')}>
          {r.sc}
        </div>
      </header>
      {r.d && <p className="line-clamp-2 text-sm">{r.d}</p>}
      {r.n && <p className="rounded-md bg-amber-500/10 px-2 py-1 text-xs">{r.n}</p>}
      <footer className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
        <span title={tier.hint} className={cn('rounded-full px-2 py-0.5 text-xs font-medium', tier.cls)}>
          {r.v?.ok && <ShieldCheck size={12} className="mr-0.5 inline" />}
          {tier.label}
        </span>
        {r.top === 1 && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700">Top curado</span>}
        {r.s.slice(0, 5).map((s) => (
          <span key={s} className="rounded-full bg-muted px-2 py-0.5 text-xs">{s}</span>
        ))}
        {safeHref(r.h) && (
          <a href={safeHref(r.h)!} target="_blank" rel="noreferrer" className="ml-auto text-xs text-muted-foreground hover:underline">
            sitio ↗
          </a>
        )}
      </footer>
    </article>
  )
}

export function AppsPage() {
  const [index, setIndex] = useState<IndexFile | null | 'missing'>(loadIndex ? null : 'missing')
  const [q, setQ] = useState('')
  const [kinds, setKinds] = useState(new Set<string>())
  const [tiers, setTiers] = useState(new Set<string>())
  const [stacks, setStacks] = useState(new Set<string>())
  const [cats, setCats] = useState(new Set<string>())
  const [plats, setPlats] = useState(new Set<string>())
  const [onlyTop, setOnlyTop] = useState(false)
  const [minScore, setMinScore] = useState(0)
  const [sort, setSort] = useState<Sort>('score')
  const [limit, setLimit] = useState(PAGE)

  useEffect(() => {
    if (loadIndex) void loadIndex().then(setIndex, () => setIndex('missing'))
  }, [])

  const rows = index && index !== 'missing' ? index.rows : []
  const facets = useMemo(
    () => ({
      kinds: topValues(rows, (r) => r.k, 4),
      tiers: topValues(rows, (r) => r.t, 4),
      plats: topValues(rows, (r) => r.p, 6),
      stacks: topValues(rows, (r) => r.s, 24),
      cats: topValues(rows, (r) => r.c, 24),
    }),
    [rows],
  )
  const haystack = useMemo(() => new Map(rows.map((r) => [r.id, norm(`${r.r} ${r.d} ${r.s.join(' ')} ${r.c.join(' ')} ${r.lang ?? ''}`)])), [rows])

  const filtered = useMemo(() => {
    const terms = norm(q).split(/\s+/).filter(Boolean)
    const any = (set: Set<string>, v: string[] | string) => !set.size || (Array.isArray(v) ? v.some((x) => set.has(x)) : set.has(v))
    const out = rows.filter(
      (r) =>
        r.sc >= minScore &&
        (!onlyTop || r.top === 1) &&
        any(kinds, r.k) &&
        any(tiers, r.t) &&
        any(stacks, r.s) &&
        any(cats, r.c) &&
        any(plats, r.p) &&
        terms.every((t) => haystack.get(r.id)!.includes(t)),
    )
    const by: Record<Sort, (a: IndexRow, b: IndexRow) => number> = {
      score: (a, b) => b.sc - a.sc || b.st - a.st,
      stars: (a, b) => b.st - a.st,
      recent: (a, b) => b.pu.localeCompare(a.pu),
    }
    return out.sort(by[sort])
  }, [rows, haystack, q, kinds, tiers, stacks, cats, plats, onlyTop, minScore, sort])

  useEffect(() => setLimit(PAGE), [filtered])

  const toggle = (set: Set<string>, setter: (s: Set<string>) => void) => (v: string) => {
    const n = new Set(set)
    if (n.has(v)) n.delete(v)
    else n.add(v)
    setter(n)
  }

  if (index === 'missing') {
    return (
      <div className="mx-auto max-w-2xl p-8">
        <EmptyState title="Aún no hay índice de apps">
          Genera el catálogo con <code className="rounded bg-muted px-1">pnpm --filter @tgh/catalog refresh</code> (usa tu sesión de <code>gh</code>) y recarga.
        </EmptyState>
      </div>
    )
  }
  if (!index) return <p className="p-8 text-sm text-muted-foreground">Cargando catálogo…</p>

  const verified = rows.filter((r) => r.t === 'T2' || r.t === 'T3').length
  const anyFilter = q || kinds.size || tiers.size || stacks.size || cats.size || plats.size || onlyTop || minScore

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Catálogo de apps</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Apps, templates y boilerplates para partir rápido</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          {rows.length.toLocaleString('es')} repos públicos con un puntaje automático (0–100) de calidad y seguridad: estrellas, actividad, licencia, CI, OpenSSF Scorecard y
          vulnerabilidades conocidas. Ningún puntaje automático garantiza que una app esté libre de fallas: solo los marcados <b>Verificado</b> se compilaron de verdad
          ({verified} hoy).
        </p>
        <p className="mt-2 text-xs text-muted-foreground">Índice generado el {new Date(index.generatedAt).toLocaleDateString('es')}.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-5">
          <label className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
            <Search size={15} className="opacity-60" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar repo, stack, tema…" className="w-full bg-transparent text-sm outline-none" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyTop} onChange={(e) => setOnlyTop(e.target.checked)} /> Solo top curado
          </label>
          <label className="block text-sm">
            <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Score mínimo: {minScore}</span>
            <input type="range" min={0} max={100} step={5} value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} className="mt-1 w-full" />
          </label>
          <Chips title="Tipo" values={facets.kinds} selected={kinds} onToggle={toggle(kinds, setKinds)} labels={KIND_LABELS} />
          <Chips title="Nivel" values={facets.tiers} selected={tiers} onToggle={toggle(tiers, setTiers)} labels={Object.fromEntries(Object.entries(TIER_INFO).map(([k, v]) => [k, v.label]))} />
          <Chips title="Plataforma" values={facets.plats} selected={plats} onToggle={toggle(plats, setPlats)} />
          <Chips title="Stack" values={facets.stacks} selected={stacks} onToggle={toggle(stacks, setStacks)} />
          <Chips title="Categoría" values={facets.cats} selected={cats} onToggle={toggle(cats, setCats)} />
        </aside>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              <b className="text-foreground">{filtered.length.toLocaleString('es')}</b> resultados
              {anyFilter ? (
                <button
                  type="button"
                  className="ml-3 underline"
                  onClick={() => {
                    setQ('')
                    ;[setKinds, setTiers, setStacks, setCats, setPlats].forEach((s) => s(new Set()))
                    setOnlyTop(false)
                    setMinScore(0)
                  }}
                >
                  limpiar filtros
                </button>
              ) : null}
            </p>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-md border bg-card px-2 py-1 text-sm">
              <option value="score">Mejor puntaje</option>
              <option value="stars">Más estrellas</option>
              <option value="recent">Actividad más reciente</option>
            </select>
          </div>
          {filtered.length === 0 ? (
            <EmptyState title="Sin resultados">Prueba con menos filtros.</EmptyState>
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                {filtered.slice(0, limit).map((r) => (
                  <RepoCard key={r.id} r={r} />
                ))}
              </div>
              {limit < filtered.length && (
                <div className="mt-6 flex justify-center">
                  <Button variant="outline" onClick={() => setLimit((l) => l + PAGE)}>
                    Ver más ({(filtered.length - limit).toLocaleString('es')} restantes)
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
