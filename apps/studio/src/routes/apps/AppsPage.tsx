/**
 * Catálogo de apps (/apps): repos de apps, templates y boilerplates con puntaje automático
 * de calidad/seguridad. Lee data/apps/index.json (formato v2, ver packages/catalog/src/index-format.ts;
 * lo genera `pnpm --filter @puzel/catalog refresh`).
 *
 * - Filtra y ordena en memoria (miles de filas) y pinta con VirtualGrid: solo existen en el DOM
 *   las filas visibles.
 * - El detalle se abre en un drawer y queda en el hash (`/apps#<id>`) para poder compartirlo.
 * - Los filtros se recuerdan por pestaña (sessionStorage, opcional: si falla, no pasa nada).
 */
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, PackageSearch, PanelLeftClose, PanelLeftOpen, RefreshCw, Search, ShieldCheck, SlidersHorizontal } from '@/components/icons'
import type { IndexFile, IndexRow, Kind, Tier } from '../../../../../packages/catalog/src/index-format'
import { leerMarcas, type AvisoMarca } from '../../../../../packages/catalog/src/revision-semanal'
import { Button, Dialog, EmptyState } from '@/components/ui'
import { Selector } from '@/components/Selector'
import { cn } from '@/lib/cn'
import { t as tr, useT, locale } from '@/lib/idioma'
import { VirtualGrid } from '../book/VirtualGrid'
import { AppsFilters, type Facet, type FacetSet } from './AppsFilters'
import {
  activeFilterCount,
  countValues,
  emptyFilters,
  filterRows,
  haystackOf,
  isVerified,
  KIND_LABELS,
  LICENSE_FAMILIES,
  licenseFamily,
  nombreCategoria,
  PLATFORM_GROUPS,
  platformGroupsOf,
  SORT_LABELS,
  TIER_INFO,
  type Filters,
  type LicenseFamily,
  type PlatformGroup,
  type Sort,
} from './catalog'
import { CARD_H, RepoCard } from './RepoCard'
import { RepoDetail } from './RepoDetail'

// glob: si el índice aún no existe, el build no falla (la página explica cómo generarlo).
// ?url + fetch: el JSON pesa varios MB y no conviene transformarlo como módulo.
const indexUrls = import.meta.glob<string>('../../../../../data/apps/index.json', { query: '?url', import: 'default', eager: true })
const indexUrl = Object.values(indexUrls)[0]
// La revisión semanal (packages/catalog/src/revision-semanal.ts) deja marcas aparte; si no existe, no se avisa nada.
// Es chica: va dentro del programa (como URL data: la bloquearía la política de contenido del escritorio).
type MarcaDe = (r: { id: string; r: string }) => AvisoMarca | null
const marcaDe: MarcaDe = leerMarcas(Object.values(import.meta.glob<unknown>('../../../../../data/apps/revision-semanal.json', { eager: true, import: 'default' }))[0] ?? null)

async function fetchIndex(url: string, signal: AbortSignal): Promise<IndexFile> {
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error(tr('catalogo-inicio.pagina.error_http', { status: r.status }))
  const data = (await r.json()) as Partial<IndexFile> | null
  if (!data || typeof data !== 'object' || !Array.isArray(data.rows)) throw new Error(tr('catalogo-inicio.pagina.error_formato'))
  if (data.v !== 2) throw new Error(tr('catalogo-inicio.pagina.error_version', { version: String(data.v) }))
  // filas mínimamente bien formadas: los datos vienen de fuentes externas
  const rows = data.rows.filter((x): x is IndexRow => !!x && typeof x.id === 'string' && typeof x.r === 'string' && Array.isArray(x.sb) && typeof x.sc === 'number')
  return { ...(data as IndexFile), rows }
}

type LoadState = { status: 'missing' } | { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; index: IndexFile }

// ---------------------------------------------------------------- persistencia de filtros (por pestaña)

const STORE_KEY = 'puzel:apps:filters'
const SET_KEYS = ['kinds', 'tiers', 'stacks', 'cats', 'plats', 'licFamilies', 'licenses'] as const
function loadSaved(): { filters: Filters; sort: Sort } {
  const fallback = { filters: emptyFilters(), sort: 'score' as Sort }
  try {
    const raw = sessionStorage.getItem(STORE_KEY)
    if (!raw) return fallback
    const j = JSON.parse(raw) as Record<string, unknown>
    const f = emptyFilters()
    if (typeof j.q === 'string') f.q = j.q
    for (const k of SET_KEYS) if (Array.isArray(j[k])) f[k] = new Set((j[k] as unknown[]).filter((x): x is string => typeof x === 'string'))
    if (typeof j.onlyTop === 'boolean') f.onlyTop = j.onlyTop
    if (typeof j.minScore === 'number') f.minScore = Math.max(0, Math.min(100, j.minScore))
    if (typeof j.maxScore === 'number') f.maxScore = Math.max(0, Math.min(100, j.maxScore))
    const sort = typeof j.sort === 'string' && j.sort in SORT_LABELS ? (j.sort as Sort) : 'score'
    return { filters: f, sort }
  } catch {
    return fallback
  }
}
function save(filters: Filters, sort: Sort) {
  try {
    const o: Record<string, unknown> = { q: filters.q, onlyTop: filters.onlyTop, minScore: filters.minScore, maxScore: filters.maxScore, sort }
    for (const k of SET_KEYS) o[k] = [...filters[k]]
    sessionStorage.setItem(STORE_KEY, JSON.stringify(o))
  } catch {
    /* sin almacenamiento: no se recuerda */
  }
}

// ---------------------------------------------------------------- hash del detalle

const readHash = () => {
  try {
    return decodeURIComponent(window.location.hash.slice(1))
  } catch {
    return ''
  }
}
const writeHash = (id: string | null) => {
  const url = `${window.location.pathname}${window.location.search}${id ? `#${encodeURIComponent(id)}` : ''}`
  // conserva el state del router para no romper su historial
  window.history.replaceState(window.history.state, '', url)
}

// ---------------------------------------------------------------- facetas

function buildFacets(rows: IndexRow[]): FacetSet {
  const asFacets = (pairs: [string, number][], label?: (v: string) => string | undefined, hint?: (v: string) => string | undefined): Facet[] =>
    pairs.map(([value, count]) => ({ value, count, label: label?.(value), hint: hint?.(value) }))
  const tierOrder: Tier[] = ['T3', 'T2', 'T1', 'T0']
  const tierCounts = new Map(countValues(rows, (r) => r.t))
  const platOrder = Object.keys(PLATFORM_GROUPS) as PlatformGroup[]
  const platCounts = new Map(countValues(rows, (r) => platformGroupsOf(r.p)))
  const famOrder = Object.keys(LICENSE_FAMILIES) as LicenseFamily[]
  const famCounts = new Map(countValues(rows, (r) => licenseFamily(r.l)))
  return {
    tiers: tierOrder
      .filter((t) => tierCounts.has(t))
      .map((t) => ({ value: t, count: tierCounts.get(t)!, label: `${t} · ${TIER_INFO[t].label}`, hint: TIER_INFO[t].hint })),
    kinds: asFacets(
      countValues(rows, (r) => r.k),
      (v) => KIND_LABELS[v as Kind] ?? v,
    ),
    plats: platOrder.filter((p) => platCounts.has(p)).map((p) => ({ value: p, count: platCounts.get(p)!, label: PLATFORM_GROUPS[p].label })),
    licFamilies: famOrder
      .filter((f) => famCounts.has(f))
      .map((f) => ({ value: f, count: famCounts.get(f)!, label: LICENSE_FAMILIES[f].label, hint: LICENSE_FAMILIES[f].hint })),
    licenses: asFacets(
      countValues(rows, (r) => r.l ?? 'NOASSERTION'),
      (v) => (v === 'NOASSERTION' ? tr('catalogo-inicio.pagina.sin_aserccion') : undefined),
    ),
    stacks: asFacets(countValues(rows, (r) => r.s)),
    cats: asFacets(countValues(rows, (r) => r.c), nombreCategoria),
  }
}

// ---------------------------------------------------------------- página

export function AppsPage() {
  const t = useT()
  const [state, setState] = useState<LoadState>(indexUrl ? { status: 'loading' } : { status: 'missing' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!indexUrl) return
    const ctrl = new AbortController()
    setState({ status: 'loading' })
    fetchIndex(indexUrl, ctrl.signal).then(
      (index) => setState({ status: 'ready', index }),
      (e: unknown) => {
        if (ctrl.signal.aborted) return
        setState({ status: 'error', message: e instanceof Error ? e.message : String(e) })
      },
    )
    return () => ctrl.abort()
  }, [attempt])

  if (state.status === 'missing') {
    return (
      <div className="mx-auto max-w-2xl p-8">
        <EmptyState icon={<PackageSearch />} title={t('catalogo-inicio.pagina.sin_indice')}>
          {t('catalogo-inicio.pagina.genera_con')} <code className="rounded bg-muted px-1">pnpm --filter @puzel/catalog refresh</code> {t('catalogo-inicio.pagina.usa_sesion')} <code>gh</code>{t('catalogo-inicio.pagina.recarga')}
        </EmptyState>
      </div>
    )
  }
  if (state.status === 'error') {
    return (
      <div className="mx-auto max-w-2xl p-8">
        <EmptyState
          icon={<AlertTriangle />}
          title={t('catalogo-inicio.pagina.no_carga')}
          action={
            <Button variant="primary" onClick={() => setAttempt((n) => n + 1)}>
              <RefreshCw /> {t('catalogo-inicio.pagina.reintentar')}
            </Button>
          }
        >
          <span className="block">{state.message}.</span>
          <span className="mt-1 block text-xs">
            {t('catalogo-inicio.pagina.sigue')} <code className="rounded bg-muted px-1">pnpm --filter @puzel/catalog build</code>.
          </span>
        </EmptyState>
      </div>
    )
  }
  if (state.status === 'loading') return <LoadingSkeleton />
  return <Catalog index={state.index} marcaDe={marcaDe} />
}

function LoadingSkeleton() {
  const t = useT()
  return (
    <div className="flex h-full" aria-busy="true" aria-live="polite">
      <div className="hidden w-64 shrink-0 space-y-4 p-4 lg:block">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
      <div className="flex-1 p-6">
        <p className="mb-4 text-sm text-muted-foreground">{t('catalogo-inicio.pagina.cargando')}</p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className="animate-pulse rounded-xl bg-card" style={{ height: CARD_H }} />
          ))}
        </div>
      </div>
    </div>
  )
}

function Catalog({ index, marcaDe }: { index: IndexFile; marcaDe: MarcaDe }) {
  const t = useT()
  const rows = index.rows
  const saved = useMemo(loadSaved, [])
  const [filters, setFilters] = useState<Filters>(saved.filters)
  const [sort, setSort] = useState<Sort>(saved.sort)
  const [sidebar, setSidebar] = useState(true)
  const [drawer, setDrawer] = useState(false)
  const [openId, setOpenId] = useState<string | null>(() => readHash() || null)
  const scrollRef = useRef<HTMLElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const byId = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows])
  const haystack = useMemo(() => new Map(rows.map((r) => [r.id, haystackOf(r)])), [rows])
  // con t: los nombres de las facetas cambian al elegir otro idioma
  const facets = useMemo(() => buildFacets(rows), [rows, t])
  const stats = useMemo(() => {
    let verified = 0
    let t1 = 0
    let top = 0
    for (const r of rows) {
      if (isVerified(r.t)) verified++
      else if (r.t === 'T1') t1++
      if (r.top === 1) top++
    }
    return { verified, t1, top }
  }, [rows])

  // la búsqueda escribe rápido; el filtrado de miles de filas va diferido
  const deferred = useDeferredValue(filters)
  const filtered = useMemo(() => filterRows(rows, deferred, sort, haystack), [rows, deferred, sort, haystack])
  const pending = deferred !== filters

  useEffect(() => save(filters, sort), [filters, sort])
  // al cambiar el resultado, volver arriba
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [deferred, sort])

  // detalle <-> hash
  useEffect(() => {
    const on = () => setOpenId(readHash() || null)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const open = openId ? (byId.get(openId) ?? null) : null
  const lastFocus = useRef<HTMLElement | null>(null)
  const openRepo = useCallback((r: IndexRow) => {
    lastFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setOpenId(r.id)
    writeHash(r.id)
  }, [])
  const closeRepo = useCallback(() => {
    setOpenId(null)
    writeHash(null)
    lastFocus.current?.focus({ preventScroll: true })
  }, [])

  const count = activeFilterCount(filters)
  const clear = () => setFilters(emptyFilters())
  const setQ = (q: string) => setFilters((f) => ({ ...f, q }))

  const filtersPanel = <AppsFilters facets={facets} filters={filters} onChange={setFilters} onClear={clear} />

  return (
    <div className="flex h-full">
      <aside
        aria-label={t('catalogo-inicio.pagina.filtros_catalogo')}
        className={cn('hidden shrink-0 overflow-y-auto bg-sidebar/60 lg:block', sidebar ? 'w-72 px-4 pt-4' : 'w-0 overflow-hidden p-0')}
        hidden={!sidebar}
      >
        {sidebar && filtersPanel}
      </aside>

      <Dialog
        open={drawer}
        onClose={() => setDrawer(false)}
        side="left"
        title={t('catalogo-inicio.comun.filtros')}
        description={t('catalogo-inicio.pagina.resultados', { n: filtered.length.toLocaleString(locale()) })}
        footer={
          <Button variant="primary" onClick={() => setDrawer(false)} className="w-full">
            {t('catalogo-inicio.pagina.ver_resultados', { n: filtered.length.toLocaleString(locale()) })}
          </Button>
        }
      >
        <div className="px-4">{filtersPanel}</div>
      </Dialog>

      <section ref={scrollRef} tabIndex={-1} data-scroll-restoration-id="apps-grid" className="min-w-0 flex-1 overflow-y-auto outline-none" aria-label={t('catalogo-inicio.pagina.catalogo_apps')}>
        <header className="px-4 pt-6 pb-4 md:px-6">
          <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">{t('catalogo-inicio.pagina.catalogo_apps')}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{t('catalogo-inicio.pagina.titulo')}</h1>
          <p className="mt-2 max-w-3xl text-sm text-pretty text-muted-foreground">
            {t('catalogo-inicio.pagina.intro', { n: rows.length.toLocaleString(locale()) })} <b className="text-foreground">{t('catalogo-inicio.comun.auto_filtrado')}</b>{t('catalogo-inicio.pagina.t1_significa')}{' '}
            <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="size-3.5" aria-hidden /> {t('catalogo-inicio.comun.verificado')}
            </span>{' '}
            {t('catalogo-inicio.pagina.t2_t3')}
          </p>
          <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <div>
              <dt className="inline">{t('catalogo-inicio.pagina.verificados')}</dt>
              <dd className="inline font-semibold text-foreground tabular-nums">{stats.verified.toLocaleString(locale())}</dd>
            </div>
            <div>
              <dt className="inline">{t('catalogo-inicio.pagina.autofiltrados')}</dt>
              <dd className="inline font-semibold text-foreground tabular-nums">{stats.t1.toLocaleString(locale())}</dd>
            </div>
            <div>
              <dt className="inline">{t('catalogo-inicio.pagina.top_curado')}</dt>
              <dd className="inline font-semibold text-foreground tabular-nums">{stats.top.toLocaleString(locale())}</dd>
            </div>
            <div>
              <dt className="inline">{t('catalogo-inicio.pagina.indice_del')}</dt>
              <dd className="inline">{fmtDate(index.generatedAt)}</dd>
            </div>
          </dl>
        </header>

        {/* barra de búsqueda */}
        <div className="sticky top-0 z-20 bg-background/85 px-4 py-3 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              onClick={() => setSidebar(!sidebar)}
              aria-label={sidebar ? t('catalogo-inicio.pagina.ocultar_filtros') : t('catalogo-inicio.pagina.mostrar_filtros')}
              title={sidebar ? t('catalogo-inicio.pagina.ocultar_filtros') : t('catalogo-inicio.pagina.mostrar_filtros')}
            >
              {sidebar ? <PanelLeftClose /> : <PanelLeftOpen />}
            </Button>
            <Button className="relative lg:hidden" size="icon" onClick={() => setDrawer(true)} aria-label={count ? t('catalogo-inicio.pagina.filtros_activos', { n: count }) : t('catalogo-inicio.comun.filtros')}>
              <SlidersHorizontal />
              {count > 0 && <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">{count}</span>}
            </Button>
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">{t('catalogo-inicio.pagina.buscar_catalogo')}</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                ref={searchRef}
                type="search"
                value={filters.q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && filters.q) {
                    e.stopPropagation()
                    setQ('')
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    scrollRef.current?.querySelector<HTMLElement>('[data-card-index="0"] a')?.focus()
                  }
                }}
                placeholder={t('catalogo-inicio.pagina.buscar_placeholder')}
                className="h-9 w-full rounded-lg bg-[var(--campo)] pr-3 pl-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <Selector etiqueta={t('catalogo-inicio.pagina.ordenar_por')} estilo="campo" className="font-normal" anchoMenu={200} valor={sort} onCambio={(v) => setSort(v as Sort)} opciones={(Object.keys(SORT_LABELS) as Sort[]).map((k) => ({ valor: k, texto: SORT_LABELS[k] }))} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
            <b className={cn('text-foreground tabular-nums', pending && 'opacity-60')}>{filtered.length.toLocaleString(locale())}</b>{t('catalogo-inicio.pagina.de_repos', { m: rows.length.toLocaleString(locale()) })}
            {count > 0 && (
              <button type="button" onClick={clear} className="ml-3 underline-offset-2 hover:text-foreground hover:underline">
                {t('catalogo-inicio.pagina.limpiar_filtros', { n: count })}
              </button>
            )}
          </p>
        </div>

        <div className="px-4 pt-4 pb-16 md:px-6">
          {filtered.length ? (
            <VirtualGrid
              items={filtered}
              getKey={(r) => r.id}
              scrollRef={scrollRef}
              rowHeight={CARD_H}
              minColumnWidth={320}
              label={t('catalogo-inicio.pagina.repos_catalogo')}
              renderItem={(r, k) => <RepoCard r={r} index={k} onOpen={openRepo} marca={marcaDe(r)} />}
            />
          ) : (
            <NoResults q={deferred.q} hasFilters={count > 0} onClear={clear} onQuery={setQ} />
          )}
        </div>
      </section>

      <RepoDetail r={open} onClose={closeRepo} marca={open ? marcaDe(open) : null} />
    </div>
  )
}

const fmtDate = (iso: string) => {
  const t = Date.parse(iso)
  return Number.isNaN(t) ? iso : new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
}

function NoResults({ q, hasFilters, onClear, onQuery }: { q: string; hasFilters: boolean; onClear: () => void; onQuery: (q: string) => void }) {
  const t = useT()
  const ideas = ['dashboard', 'ecommerce', 'chat', 'notes', 'nextjs', 'expo', 'tauri']
  return (
    <EmptyState
      icon={<PackageSearch />}
      title={q.trim() ? t('catalogo-inicio.pagina.sin_coincidencia', { q: q.trim() }) : t('catalogo-inicio.pagina.sin_resultados')}
      action={
        hasFilters ? (
          <Button variant="primary" onClick={onClear}>
            {t('catalogo-inicio.comun.limpiar_filtros')}
          </Button>
        ) : undefined
      }
    >
      <span className="block">{t('catalogo-inicio.pagina.prueba_menos')}</span>
      <span className="mt-3 flex flex-wrap justify-center gap-1.5">
        {ideas.map((i) => (
          <button key={i} type="button" onClick={() => onQuery(i)} className="rounded-full bg-card px-2.5 py-0.5 text-xs hover:bg-accent">
            {i}
          </button>
        ))}
      </span>
    </EmptyState>
  )
}
