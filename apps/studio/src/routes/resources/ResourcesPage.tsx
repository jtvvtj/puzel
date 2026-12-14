import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { TriangleExclamationPoint, ArrowUpRight, BadgeCheck, BookOpen, Boxes, Clapperboard, Frame, GraduationCap, Image, Info, LayoutTemplate, ListTree, Palette, Scale, Search, Shapes, Type, X } from '@/components/icons'
import { items, index as manifest } from '@/lib/registry-index'
import { cn } from '@/lib/cn'
import { MoreLibraries } from '@/components/libraries/MoreLibraries'
import {
  CATEGORIES,
  LICENSE_KIND_INFO,
  PRICING_LABEL,
  RESOURCES as CURATED,
  type LicenseKind,
  type Resource,
  type ResourceCategoryId,
} from './data'

type IconType = ComponentType<{ className?: string }>

const CATEGORY_ICON: Record<ResourceCategoryId, IconType> = {
  iconos: Shapes,
  ilustraciones: Image,
  animaciones: Clapperboard,
  fuentes: Type,
  figma: Frame,
  componentes: Boxes,
  plantillas: LayoutTemplate,
  'meta-listas': ListTree,
  diseno: Palette,
  estudiantes: GraduationCap,
}

const CATEGORY_TINT: Record<ResourceCategoryId, string> = {
  iconos: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  ilustraciones: 'bg-pink-500/10 text-pink-700 dark:text-pink-300',
  animaciones: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  fuentes: 'bg-stone-500/15 text-stone-700 dark:text-stone-300',
  figma: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  componentes: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  plantillas: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  'meta-listas': 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  diseno: 'bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300',
  estudiantes: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
}

const LICENSE_STYLE: Record<LicenseKind, { badge: string; dot: string }> = {
  libre: { badge: 'bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-300 dark:ring-emerald-400/25', dot: 'bg-emerald-500' },
  atribucion: { badge: 'bg-amber-500/10 text-amber-800 ring-amber-600/25 dark:text-amber-300 dark:ring-amber-400/25', dot: 'bg-amber-500' },
  restringida: { badge: 'bg-orange-500/10 text-orange-800 ring-orange-600/25 dark:text-orange-300 dark:ring-orange-400/25', dot: 'bg-orange-500' },
  propietaria: { badge: 'bg-violet-500/10 text-violet-800 ring-violet-600/20 dark:text-violet-300 dark:ring-violet-400/25', dot: 'bg-violet-500' },
  'sin-licencia': { badge: 'bg-rose-500/10 text-rose-800 ring-rose-600/20 dark:text-rose-300 dark:ring-rose-400/25', dot: 'bg-rose-500' },
  varia: { badge: 'bg-sky-500/10 text-sky-800 ring-sky-600/20 dark:text-sky-300 dark:ring-sky-400/25', dot: 'bg-sky-500' },
}

const LICENSE_ORDER: LicenseKind[] = ['libre', 'atribucion', 'restringida', 'varia', 'propietaria', 'sin-licencia']

/** Avisos a nivel de sección (además de las notas de cada tarjeta). */
const CATEGORY_CALLOUT: Partial<Record<ResourceCategoryId, ReactNode>> = {
  iconos: (
    <>
      <strong className="font-semibold">Iconify no tiene una licencia única:</strong> cada uno de sus sets trae la suya (MIT, Apache 2.0, CC BY 4.0, OFL, GPL…). Revisa la licencia del set en su ficha antes de
      usar un ícono y, si es CC BY, da crédito en tu README.
    </>
  ),
  componentes: (
    <>
      Las librerías <strong className="font-semibold">restringidas</strong> (React Bits, Animate UI, Aceternity, Float UI, Preline) se pueden usar dentro de tus apps, pero no redistribuir como componentes
      sueltos: en el libro llevan el badge «Uso privado» y quedan fuera de cualquier export público. Las de pago y las sin licencia no se vendorizan.
    </>
  ),
  plantillas: (
    <>
      Estas plantillas y galerías <strong className="font-semibold">no se vendorizan</strong> en el libro: son solo enlaces. Las MIT se pueden copiar conservando el aviso; las CC BY exigen crédito visible y las de
      licencia propia (Cruip, Codrops) prohíben republicarlas tal cual. Para apps completas con puntaje de calidad, revisa el <Link to="/apps" className="underline underline-offset-2">catálogo de apps</Link>.
    </>
  ),
  figma: (
    <>
      Para la Actividad 3, anota en tu README el nombre, la página de origen, el link y la licencia de cada kit o asset que uses. Los archivos gratuitos de Figma Community son CC BY 4.0: el crédito al autor es
      obligatorio.
    </>
  ),
}

/**
 * Garantiza que TODAS las librerías del libro aparezcan: si una librería de packages/registry
 * no tiene ficha curada en data.ts, se genera una a partir de su library.json.
 */
const KIND_FROM_REGISTRY: Record<string, LicenseKind> = { permissive: 'libre', attribution: 'atribucion', restricted: 'restringida' }
const curatedLibraries = new Set(CURATED.flatMap((r) => (r.library ? [r.library] : [])))
const RESOURCES: Resource[] = [
  ...CURATED,
  ...manifest.libraries
    .filter((l) => !curatedLibraries.has(l.library))
    .map(
      (l): Resource => ({
        id: `lib-${l.library}`,
        name: l.title,
        url: l.url,
        category: 'componentes',
        description: l.notes ?? `Librería incluida en el libro (${l.license}).`,
        license: l.license,
        licenseKind: KIND_FROM_REGISTRY[l.licenseKind] ?? 'varia',
        licenseUrl: l.repo,
        pricing: 'gratis',
        tags: ['libro'],
        links: l.repo && l.repo !== l.url ? [{ label: 'Repo', url: l.repo }] : undefined,
        library: l.library,
      }),
    ),
]

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

const CATEGORY_TITLE = new Map(CATEGORIES.map((c) => [c.id, c.title]))

const haystack = new Map(
  RESOURCES.map((r) => [
    r.id,
    normalize([r.name, r.description, r.license, r.note ?? '', r.tags.join(' '), CATEGORY_TITLE.get(r.category) ?? '', LICENSE_KIND_INFO[r.licenseKind].label, r.url].join(' ')),
  ]),
)

/** Componentes visibles en el libro, por librería (para el badge «En el libro»). */
const bookCountByLibrary = (() => {
  const m = new Map<string, number>()
  for (const i of items) m.set(i.library, (m.get(i.library) ?? 0) + 1)
  return m
})()

const assignmentCount = RESOURCES.filter((r) => r.fromAssignment).length

export function ResourcesPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<ResourceCategoryId | null>(null)
  const [licenses, setLicenses] = useState<Set<LicenseKind>>(new Set())
  const [onlyAssignment, setOnlyAssignment] = useState(false)
  const [onlyFree, setOnlyFree] = useState(false)
  const [onlyInBook, setOnlyInBook] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.key === '/' && !(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable))) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /** Filtra por todo menos la categoría (así los contadores de categoría reflejan el resto de filtros). */
  const baseFiltered = useMemo(() => {
    const tokens = normalize(query).split(/\s+/).filter(Boolean)
    return RESOURCES.filter((r) => {
      if (licenses.size && !licenses.has(r.licenseKind)) return false
      if (onlyAssignment && !r.fromAssignment) return false
      if (onlyFree && r.pricing === 'pago') return false
      if (onlyInBook && !(r.library && bookCountByLibrary.has(r.library))) return false
      if (tokens.length) {
        const h = haystack.get(r.id) ?? ''
        if (!tokens.every((t) => h.includes(t))) return false
      }
      return true
    })
  }, [query, licenses, onlyAssignment, onlyFree, onlyInBook])

  const filtered = useMemo(() => (category ? baseFiltered.filter((r) => r.category === category) : baseFiltered), [baseFiltered, category])

  const countByCategory = useMemo(() => {
    const m = new Map<ResourceCategoryId, number>()
    for (const r of baseFiltered) m.set(r.category, (m.get(r.category) ?? 0) + 1)
    return m
  }, [baseFiltered])

  const sections = CATEGORIES.map((c) => ({ ...c, items: filtered.filter((r) => r.category === c.id) })).filter((s) => s.items.length > 0)

  const activeFilters = (query ? 1 : 0) + (category ? 1 : 0) + licenses.size + (onlyAssignment ? 1 : 0) + (onlyFree ? 1 : 0) + (onlyInBook ? 1 : 0)
  const clearAll = () => {
    setQuery('')
    setCategory(null)
    setLicenses(new Set())
    setOnlyAssignment(false)
    setOnlyFree(false)
    setOnlyInBook(false)
  }
  const toggleLicense = (k: LicenseKind) =>
    setLicenses((prev) => {
      const next = new Set(prev)
      if (next.has(k)) next.delete(k)
      else next.add(k)
      return next
    })

  const jumpTo = (id: ResourceCategoryId) => {
    const el = document.getElementById(`recursos-${id}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="h-full overflow-y-auto scroll-smooth">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Encabezado */}
        <header className="pt-8 pb-6 sm:pt-12">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Recursos curados</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Íconos, ilustraciones, fuentes y herramientas para diseñar</h1>
          <p className="mt-3 max-w-3xl text-sm text-pretty text-muted-foreground sm:text-base">
            Todo lo que complementa al libro de componentes, con la licencia de cada fuente explicada en simple: qué puedes hacer, qué no, y cuándo hay que dar crédito. Incluye los links del enunciado de la
            Actividad 3 de IIC2513.
          </p>
          <dl className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-sm sm:gap-x-8">
            <Stat label="recursos" value={RESOURCES.length} />
            <Stat label="categorías" value={CATEGORIES.length} />
            <Stat label="del enunciado" value={assignmentCount} />
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <dt className="sr-only">Verificación</dt>
              <dd className="flex items-center gap-1.5">
                <BadgeCheck className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
                Links y licencias verificados en nov. 2026
              </dd>
            </div>
          </dl>
        </header>
      </div>

      {/* Barra de búsqueda y filtros */}
      <div className="sticky top-0 z-20 border-y bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto w-full max-w-7xl space-y-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <label className="relative block min-w-0 flex-1">
              <span className="sr-only">Buscar recursos</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre, licencia o uso…"
                title='Ejemplos: "iconos mit", "lottie", "figma", "cc0"'
                className="h-10 w-full rounded-lg border bg-background pr-16 pl-9 text-sm outline-none placeholder:text-muted-foreground/80 focus:ring-2 focus:ring-ring/40 [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="size-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground sm:block">/</kbd>
              )}
            </label>
            <div className="hidden flex-wrap items-center gap-2 md:flex">
              <Toggle active={onlyAssignment} onClick={() => setOnlyAssignment((v) => !v)} icon={GraduationCap}>
                Del enunciado
              </Toggle>
              <Toggle active={onlyFree} onClick={() => setOnlyFree((v) => !v)}>
                Sin pago
              </Toggle>
              <Toggle active={onlyInBook} onClick={() => setOnlyInBook((v) => !v)} icon={BookOpen}>
                En el libro
              </Toggle>
            </div>
          </div>
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" role="group" aria-label="Filtros rápidos y licencia">
            <MiniToggle active={onlyAssignment} onClick={() => setOnlyAssignment((v) => !v)}>
              <GraduationCap className="size-3.5" /> Enunciado
            </MiniToggle>
            <MiniToggle active={onlyFree} onClick={() => setOnlyFree((v) => !v)}>
              Sin pago
            </MiniToggle>
            <MiniToggle active={onlyInBook} onClick={() => setOnlyInBook((v) => !v)}>
              <BookOpen className="size-3.5" /> En el libro
            </MiniToggle>
            <span className="mx-0.5 w-px shrink-0 self-stretch bg-border md:hidden" aria-hidden />
            <span className="mr-1 hidden shrink-0 items-center text-xs text-muted-foreground sm:flex">
              <Scale className="mr-1 size-3.5" /> Licencia
            </span>
            {LICENSE_ORDER.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => toggleLicense(k)}
                aria-pressed={licenses.has(k)}
                title={LICENSE_KIND_INFO[k].hint}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors',
                  licenses.has(k) ? 'border-foreground/30 bg-foreground text-background' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                <span className={cn('size-1.5 rounded-full', LICENSE_STYLE[k].dot)} />
                {LICENSE_KIND_INFO[k].label}
              </button>
            ))}
            {activeFilters > 0 && (
              <button type="button" onClick={clearAll} className="ml-auto shrink-0 rounded-full px-2.5 py-1 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
                Limpiar filtros
              </button>
            )}
          </div>
          {/* Categorías en móvil */}
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] lg:hidden" role="group" aria-label="Filtrar por categoría">
            <CategoryChip active={!category} onClick={() => setCategory(null)} count={baseFiltered.length}>
              Todas
            </CategoryChip>
            {CATEGORIES.map((c) => (
              <CategoryChip key={c.id} active={category === c.id} onClick={() => setCategory(category === c.id ? null : c.id)} count={countByCategory.get(c.id) ?? 0}>
                {c.title}
              </CategoryChip>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl gap-8 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
        {/* Índice lateral (desktop) */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <nav className="sticky top-36 space-y-0.5" aria-label="Categorías">
            <p className="mb-2 px-2 text-xs font-medium text-muted-foreground">Categorías</p>
            <SideItem active={!category} onClick={() => setCategory(null)} count={baseFiltered.length} icon={BookOpen}>
              Todas
            </SideItem>
            {CATEGORIES.map((c) => {
              const n = countByCategory.get(c.id) ?? 0
              return (
                <SideItem
                  key={c.id}
                  active={category === c.id}
                  disabled={n === 0}
                  count={n}
                  icon={CATEGORY_ICON[c.id]}
                  onClick={() => {
                    if (category && category !== c.id) setCategory(c.id)
                    else if (category === c.id) setCategory(null)
                    else jumpTo(c.id)
                  }}
                >
                  {c.title}
                </SideItem>
              )
            })}
            <LicenseLegend />
          </nav>
        </aside>

        {/* Contenido */}
        <main className="min-w-0 flex-1">
          <MoreLibraries variant="full" />
          <p className="mb-4 text-xs text-muted-foreground" aria-live="polite">
            {filtered.length === RESOURCES.length ? `${filtered.length} recursos` : `${filtered.length} de ${RESOURCES.length} recursos`}
          </p>

          {sections.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
              <Search className="size-8 text-muted-foreground/60" />
              <p className="mt-3 font-medium">No hay recursos con esos filtros</p>
              <p className="mt-1 text-sm text-muted-foreground">Prueba con otra palabra o quita algún filtro de licencia.</p>
              <button type="button" onClick={clearAll} className="mt-4 rounded-md border px-3 py-1.5 text-sm hover:bg-accent">
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {sections.map((s) => {
                const Icon = CATEGORY_ICON[s.id]
                const callout = CATEGORY_CALLOUT[s.id]
                return (
                  <section key={s.id} id={`recursos-${s.id}`} aria-labelledby={`recursos-${s.id}-titulo`} className="scroll-mt-48 lg:scroll-mt-36">
                    <div className="mb-4 flex items-start gap-3">
                      <span className={cn('mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg', CATEGORY_TINT[s.id])}>
                        <Icon className="size-[18px]" />
                      </span>
                      <div className="min-w-0">
                        <h2 id={`recursos-${s.id}-titulo`} className="text-lg font-semibold tracking-tight">
                          {s.title} <span className="ml-1 text-sm font-normal text-muted-foreground tabular-nums">{s.items.length}</span>
                        </h2>
                        <p className="text-sm text-muted-foreground">{s.description}</p>
                      </div>
                    </div>
                    {callout && (
                      <div className="mb-4 flex gap-2.5 rounded-lg border border-sky-500/25 bg-sky-500/5 p-3 text-sm text-foreground/90">
                        <Info className="mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-400" />
                        <p className="text-pretty">{callout}</p>
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {s.items.map((r) => (
                        <ResourceCard key={r.id} r={r} />
                      ))}
                    </div>
                  </section>
                )
              })}
            </div>
          )}

          <div className="mt-12 lg:hidden">
            <LicenseLegend defaultOpen />
          </div>
          <p className="mt-10 border-t pt-6 text-xs text-pretty text-muted-foreground">
            Esta página es una guía práctica, no asesoría legal. Las licencias pueden cambiar: ante la duda, abre el link «Licencia» de cada tarjeta. La tabla completa de las fuentes del libro está en{' '}
            <code className="rounded bg-muted px-1 py-0.5 font-mono">docs/licencias.md</code> y los avisos de terceros en <code className="rounded bg-muted px-1 py-0.5 font-mono">THIRD_PARTY_NOTICES.md</code>.
          </p>
        </main>
      </div>
    </div>
  )
}

function ResourceCard({ r }: { r: Resource }) {
  const Icon = CATEGORY_ICON[r.category]
  const inBook = r.library ? (bookCountByLibrary.get(r.library) ?? 0) : 0
  const warn = r.licenseKind === 'sin-licencia' || r.licenseKind === 'restringida' || r.excluded
  const host = hostOf(r.url)
  return (
    <article className="group relative flex flex-col rounded-xl border bg-card p-4 text-card-foreground shadow-xs transition-[box-shadow,border-color] hover:border-foreground/20 hover:shadow-md">
      <div className="flex items-start gap-3">
        <span className={cn('grid size-10 shrink-0 place-items-center rounded-lg text-sm font-semibold', CATEGORY_TINT[r.category])} aria-hidden>
          {initials(r.name) || <Icon className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm leading-snug font-semibold">
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring">
              {r.name}
            </a>
          </h3>
          <p className="truncate text-xs text-muted-foreground">{host}</p>
        </div>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" aria-hidden />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span
          title={LICENSE_KIND_INFO[r.licenseKind].hint}
          className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', LICENSE_STYLE[r.licenseKind].badge)}
        >
          <span className={cn('size-1.5 rounded-full', LICENSE_STYLE[r.licenseKind].dot)} />
          {LICENSE_KIND_INFO[r.licenseKind].label}
        </span>
        <Pill>{PRICING_LABEL[r.pricing]}</Pill>
        {r.fromAssignment && (
          <Pill className="text-foreground" title="Aparece en el enunciado de la Actividad 3">
            <GraduationCap className="size-3" /> Enunciado
          </Pill>
        )}
        {r.excluded && <Pill title="Evaluada pero no incluida en el libro">Fuera del libro</Pill>}
        {inBook > 0 && r.library && (
          <Link
            to="/book"
            search={{ lib: r.library }}
            className="relative z-10 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground hover:opacity-90"
            title="Ver sus componentes en el libro"
          >
            <BookOpen className="size-3" /> En el libro · {inBook}
          </Link>
        )}
      </div>

      <p className="mt-3 text-sm text-pretty text-muted-foreground">{r.description}</p>

      {r.status && (
        <p className="mt-3 flex gap-1.5 rounded-md bg-muted px-2.5 py-2 text-xs text-muted-foreground">
          <Info className="mt-px size-3.5 shrink-0" /> {r.status}
        </p>
      )}
      {r.note && (
        <p
          className={cn(
            'mt-3 flex gap-1.5 rounded-md px-2.5 py-2 text-xs text-pretty',
            warn ? 'bg-amber-500/10 text-amber-900 dark:text-amber-200' : 'bg-muted text-foreground/80',
          )}
        >
          {warn ? <TriangleExclamationPoint className="mt-px size-3.5 shrink-0" /> : <Info className="mt-px size-3.5 shrink-0" />}
          <span>{r.note}</span>
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs">
        <span className="inline-flex min-w-0 items-center gap-1 text-muted-foreground">
          <Scale className="size-3.5 shrink-0" />
          {r.licenseUrl ? (
            <a href={r.licenseUrl} target="_blank" rel="noopener noreferrer" className="relative z-10 truncate underline decoration-border underline-offset-2 hover:text-foreground hover:decoration-foreground">
              {r.license}
            </a>
          ) : (
            <span className="truncate">{r.license}</span>
          )}
        </span>
        {r.links?.map((l) => (
          <a
            key={l.url}
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-10 inline-flex items-center gap-0.5 text-muted-foreground underline decoration-border underline-offset-2 hover:text-foreground hover:decoration-foreground"
          >
            {l.label}
          </a>
        ))}
      </div>
    </article>
  )
}

function LicenseLegend({ defaultOpen = false }: { defaultOpen?: boolean }) {
  return (
    <details className="group mt-6 rounded-lg border p-3 text-xs open:bg-muted/30" open={defaultOpen}>
      <summary className="cursor-pointer list-none font-medium select-none [&::-webkit-details-marker]:hidden">
        <span className="inline-flex items-center gap-1.5">
          <Scale className="size-3.5" /> ¿Qué significa cada licencia?
        </span>
        <span className="float-right text-muted-foreground transition-transform group-open:rotate-90" aria-hidden>
          ›
        </span>
      </summary>
      <dl className="mt-3 space-y-2.5">
        {LICENSE_ORDER.map((k) => (
          <div key={k}>
            <dt className="flex items-center gap-1.5 font-medium">
              <span className={cn('size-1.5 rounded-full', LICENSE_STYLE[k].dot)} />
              {LICENSE_KIND_INFO[k].label}
            </dt>
            <dd className="mt-0.5 pl-3 text-pretty text-muted-foreground">{LICENSE_KIND_INFO[k].hint}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="sr-only">{label}</dt>
      <dd className="flex items-baseline gap-1.5">
        <span className="text-lg font-semibold tabular-nums sm:text-xl">{value}</span>
        <span className="text-muted-foreground" aria-hidden>{label}</span>
      </dd>
    </div>
  )
}

function Toggle({ active, onClick, icon: Icon, children }: { active: boolean; onClick: () => void; icon?: IconType; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors',
        active ? 'border-foreground/30 bg-foreground text-background' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      {Icon && <Icon className="size-4" />}
      {children}
    </button>
  )
}

function MiniToggle({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs whitespace-nowrap transition-colors md:hidden',
        active ? 'border-foreground/30 bg-foreground text-background' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}

function CategoryChip({ active, onClick, count, children }: { active: boolean; onClick: () => void; count: number; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      disabled={count === 0 && !active}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs whitespace-nowrap transition-colors disabled:opacity-40',
        active ? 'border-foreground/30 bg-foreground text-background' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      {children}
      <span className="tabular-nums opacity-90">{count}</span>
    </button>
  )
}

function SideItem({
  active,
  disabled,
  onClick,
  count,
  icon: Icon,
  children,
}: {
  active: boolean
  disabled?: boolean
  onClick: () => void
  count: number
  icon: IconType
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors disabled:pointer-events-none disabled:opacity-40',
        active ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <span className="text-xs tabular-nums opacity-90">{count}</span>
    </button>
  )
}

function Pill({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cn('inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground', className)}>
      {children}
    </span>
  )
}

function hostOf(url: string) {
  try {
    const u = new URL(url)
    const path = u.pathname.replace(/\/$/, '')
    return u.hostname.replace(/^www\./, '') + (u.hostname === 'github.com' || u.hostname.endsWith('youtube.com') ? path : '')
  } catch {
    return url
  }
}

function initials(name: string) {
  const words = name
    .replace(/\(.*?\)/g, '')
    .split(/[\s/·:.-]+/)
    .filter((w) => /^[a-z0-9]/i.test(w))
  if (!words.length) return ''
  if (words.length === 1) return words[0]!.slice(0, 2).replace(/^./, (c) => c.toUpperCase())
  return (words[0]![0]! + words[1]![0]!).toUpperCase()
}
