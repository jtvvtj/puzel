import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { FolderOpen, Heart, PanelLeftClose, PanelLeftOpen, Search, SearchX, SlidersHorizontal, X } from '@/components/icons'
import type { ManifestIndexEntry as ManifestEntry } from '@puzel/registry/schema'
import { index as manifest, librariesById } from '@/lib/registry-index'
import { removeFromCollection, useCollections, useLibrary, startLibrary } from '@/lib/collections'
import { cn } from '@/lib/cn'
import { Button, Dialog, EmptyState, Kbd, btn, modKey } from '@/components/ui'
import { Selector } from '@/components/Selector'
import { CARD_H, CardButton, ComponentCard } from '@/components/book/ComponentCard'
import { openPalette } from '@/components/book/overlays'
import { setLibraryView, useLibraryView, type LibraryView } from '@/components/book/view'
import {
  bookItems,
  catLabel,
  highlightTerms,
  libTitle,
  readPref,
  realId,
  searchItems,
  sortItems,
  suggest,
  writePref,
  SORT_LABELS,
  type SortKey,
} from '@/components/book/catalog'
import { FiltersPanel, facetLabel, type FacetKey, type FacetOption } from './FiltersPanel'
import { MoreLibraries } from '@/components/libraries/MoreLibraries'
import { VirtualGrid } from './VirtualGrid'
import { CollectionHeader, LibraryHeader } from './Headers'
import { t, useT, locale } from '@/lib/idioma'

const FACETS: FacetKey[] = ['cat', 'lib', 'lic', 'platform', 'status']
const parseList = (v?: string) => (v ? v.split(',').filter(Boolean) : [])
const toParam = (a: string[]) => (a.length ? a.join(',') : undefined)

const matchFacet = (i: ManifestEntry, key: FacetKey, values: string[]) => {
  if (!values.length) return true
  switch (key) {
    case 'cat':
      return i.categories.some((c) => values.includes(c))
    case 'lib':
      return values.includes(i.library)
    case 'lic':
      return values.includes(i.source.licenseKind)
    case 'platform':
      return i.platforms.some((p) => values.includes(p))
    case 'status':
      return values.includes(i.status)
  }
}
const facetValues = (i: ManifestEntry, key: FacetKey): string[] =>
  key === 'cat' ? i.categories : key === 'lib' ? [i.library] : key === 'lic' ? [i.source.licenseKind] : key === 'status' ? [i.status] : i.platforms

export function BookPage() {
  const tr = useT()
  const s = useSearch({ from: '/book' })
  const navigate = useNavigate({ from: '/book' })
  const view = useLibraryView((v) => v.view)
  const collections = useCollections()
  const favoriteOrder = useLibrary((st) => st.favoriteOrder)
  const scrollRef = useRef<HTMLElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const [sort, setSortState] = useState<SortKey>(() => readPref<SortKey>('puzel-book-sort', 'relevance'))
  const setSort = (k: SortKey) => (setSortState(k), writePref('puzel-book-sort', k))
  const [sidebar, setSidebarState] = useState<boolean>(() => readPref('puzel-book-sidebar', true))
  const setSidebar = (v: boolean) => (setSidebarState(v), writePref('puzel-book-sidebar', v))
  const [drawer, setDrawer] = useState(false)

  // búsqueda: input local inmediato, URL con un pequeño debounce
  const [q, setQ] = useState(s.q ?? '')
  useEffect(() => setQ((cur) => (cur === (s.q ?? '') ? cur : (s.q ?? ''))), [s.q])
  useEffect(() => {
    const t = setTimeout(() => {
      if ((s.q ?? '') !== q) void navigate({ search: (prev) => ({ ...prev, q: q || undefined }), replace: true })
    }, 180)
    return () => clearTimeout(t)
  }, [q, s.q, navigate])
  const dq = useDeferredValue(q)

  // la grilla real ya está: fuera las tarjetas estáticas de index.html (src/lib/book-head.ts), antes de pintar
  useLayoutEffect(() => document.getElementById('puzel-book-head')?.remove(), [])

  useEffect(() => {
    startLibrary()
    document.title = t('piezas.book.titulo')
  }, [])

  // el estado (verificado / sin probar) vive en una preferencia local: no forma parte del schema de la URL
  const [statusSel, setStatusSelState] = useState<string[]>(() => readPref<string[]>('puzel-book-status', []))
  const setStatusSel = (v: string[]) => (setStatusSelState(v), writePref('puzel-book-status', v))
  const selected = useMemo(
    () =>
      ({ cat: parseList(s.cat), lib: parseList(s.lib), lic: parseList(s.lic), platform: parseList(s.platform), status: statusSel }) as Record<FacetKey, string[]>,
    [s.cat, s.lib, s.lic, s.platform, statusSel],
  )
  const activeCount = FACETS.reduce((n, k) => n + selected[k].length, 0)
  const toggle = (key: FacetKey, value: string) => {
    const cur = selected[key]
    const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]
    if (key === 'status') return setStatusSel(next)
    void navigate({ search: (prev) => ({ ...prev, [key]: toParam(next) }), replace: true })
  }
  const clearFilters = () => {
    setStatusSel([])
    void navigate({ search: (prev) => ({ q: prev.q }), replace: true })
  }

  // colección/favoritos activos (si la colección ya no existe, volver a "todos")
  const activeCollection = view.kind === 'collection' ? collections.find((c) => c.id === view.id) : undefined
  const libraryReady = useLibrary((st) => st.ready)
  useEffect(() => {
    if (libraryReady && view.kind === 'collection' && !activeCollection) setLibraryView({ kind: 'all' })
  }, [libraryReady, view, activeCollection])

  const viewIds: string[] | null = view.kind === 'favorites' ? favoriteOrder : activeCollection ? activeCollection.itemIds : null
  const base = useMemo(() => {
    if (!viewIds) return bookItems
    const byId = new Map(bookItems.filter((i) => !i.id.includes('#')).map((i) => [i.id, i]))
    return viewIds.map((id) => byId.get(id)).filter((i): i is ManifestEntry => !!i)
  }, [viewIds])

  const hits = useMemo(() => searchItems(dq), [dq])
  const searched = useMemo(() => (dq.trim() ? base.filter((i) => hits.has(i.id)) : base), [base, hits, dq])

  const filtered = useMemo(() => searched.filter((i) => FACETS.every((k) => matchFacet(i, k, selected[k]))), [searched, selected])
  const sorted = useMemo(() => {
    // en colecciones y favoritos, "relevancia" sin búsqueda respeta el orden de la lista
    if (sort === 'relevance' && viewIds && !dq.trim()) return filtered
    return sortItems(filtered, sort, hits)
  }, [filtered, sort, hits, viewIds, dq])

  // contadores por faceta: aplican todos los filtros MENOS el de la propia faceta
  const facets = useMemo(() => {
    const out = {} as Record<FacetKey, FacetOption[]>
    for (const key of FACETS) {
      const counts = new Map<string, number>()
      for (const i of searched) {
        if (!FACETS.every((k) => k === key || matchFacet(i, k, selected[k]))) continue
        for (const v of facetValues(i, key)) counts.set(v, (counts.get(v) ?? 0) + 1)
      }
      let values: string[]
      if (key === 'lib') values = manifest.libraries.map((l) => l.library)
      else if (key === 'lic') values = ['permissive', 'attribution', 'restricted']
      else if (key === 'platform') values = ['web', 'mobile']
      else if (key === 'status') values = ['ok', 'untested']
      else values = [...new Set(bookItems.flatMap((i) => i.categories))]
      const opts = values
        .map((v) => ({ value: v, label: facetLabel(key, v), count: counts.get(v) ?? 0 }))
        // ocultar opciones que no existen en todo el catálogo (p. ej. "mobile" si no hay ninguno)
        .filter((o) => o.count > 0 || selected[key].includes(o.value) || (key !== 'platform' && key !== 'lic' && key !== 'status' && bookItems.some((i) => facetValues(i, key).includes(o.value))))
      if (key === 'cat' || key === 'lib') opts.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, locale()))
      out[key] = opts
    }
    return out
  }, [searched, selected, tr])

  const singleLib = selected.lib.length === 1 && !viewIds ? librariesById.get(selected.lib[0]!) : undefined
  const terms = useMemo(() => (dq.trim() ? highlightTerms(dq) : undefined), [dq])
  const chips = FACETS.flatMap((k) => selected[k].map((v) => ({ k, v })))

  const onView = (v: LibraryView) => {
    setLibraryView(v)
    setDrawer(false)
    scrollRef.current?.scrollTo({ top: 0 })
  }

  const filtersPanel = (
    <FiltersPanel
      view={view}
      onView={onView}
      totalCount={bookItems.length}
      favoritesCount={favoriteOrder.length}
      collections={collections}
      facets={facets}
      selected={selected}
      onToggle={toggle}
      onClear={clearFilters}
      activeCount={activeCount}
    />
  )

  return (
    <div className="flex h-full">
      {/* barra lateral (desktop) */}
      <aside
        aria-label={tr('piezas.book.biblioteca_filtros')}
        className={cn('hidden shrink-0 overflow-y-auto border-r bg-sidebar/60 transition-[width] duration-200 lg:block', sidebar ? 'w-64 px-3 pt-4' : 'w-0 overflow-hidden border-r-0 p-0')}
        hidden={!sidebar}
      >
        {sidebar && filtersPanel}
      </aside>

      {/* drawer (mobile/tablet) */}
      <Dialog
        open={drawer}
        onClose={() => setDrawer(false)}
        side="left"
        title={tr('piezas.comun.filtros')}
        description={tr('piezas.book.resultados_descripcion', { n: sorted.length })}
        footer={
          <Button variant="primary" onClick={() => setDrawer(false)} className="w-full">
            {tr('piezas.book.ver_resultados', { n: sorted.length })}
          </Button>
        }
      >
        <div className="px-3">{filtersPanel}</div>
      </Dialog>

      <section ref={scrollRef} id="contenido" tabIndex={-1} data-scroll-restoration-id="book-grid" className="min-w-0 flex-1 overflow-y-auto outline-none" aria-label={tr('piezas.comun.piezas')}>
        {/* barra de búsqueda */}
        <div className="sticky top-0 z-20 border-b bg-background/85 px-4 py-3 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={() => setSidebar(!sidebar)} aria-label={sidebar ? tr('piezas.book.ocultar_filtros') : tr('piezas.book.mostrar_filtros')} title={sidebar ? tr('piezas.book.ocultar_filtros') : tr('piezas.book.mostrar_filtros')}>
              {sidebar ? <PanelLeftClose /> : <PanelLeftOpen />}
            </Button>
            <Button className="relative lg:hidden" size="icon" onClick={() => setDrawer(true)} aria-label={tr('piezas.comun.filtros') + (activeCount ? tr('piezas.book.filtros_activos', { n: activeCount }) : '')}>
              <SlidersHorizontal />
              {activeCount > 0 && <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">{activeCount}</span>}
            </Button>
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">{tr('piezas.book.buscar_piezas')}</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                ref={searchRef}
                data-book-search
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && q) {
                    e.stopPropagation()
                    setQ('')
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    scrollRef.current?.querySelector<HTMLElement>('[data-card-index="0"] a')?.focus()
                  }
                }}
                placeholder={tr('piezas.book.buscar_en', { n: bookItems.length.toLocaleString(locale()) })}
                className="h-10 w-full rounded-xl border bg-card pr-24 pl-9 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 [&::-webkit-search-cancel-button]:hidden"
              />
              {q ? (
                <button type="button" onClick={() => (setQ(''), searchRef.current?.focus())} aria-label={tr('piezas.comun.borrar_busqueda')} className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
                  <X className="size-4" />
                </button>
              ) : (
                <button type="button" onClick={openPalette} className="absolute top-1/2 right-2 hidden -translate-y-1/2 items-center gap-0.5 rounded-md px-1 py-0.5 hover:bg-accent sm:flex" aria-keyshortcuts="Control+K Meta+K">
                  <span className="sr-only">{tr('piezas.book.abrir_paleta')}</span>
                  <span className="flex items-center gap-0.5" aria-hidden>
                    <Kbd>{modKey}</Kbd>
                    <Kbd>K</Kbd>
                  </span>
                </button>
              )}
            </label>
            <Selector etiqueta={tr('piezas.book.ordenar_por')} tamano="grande" className="hidden h-10 font-normal sm:inline-flex" anchoMenu={200} valor={sort} onCambio={(v) => setSort(v as SortKey)} opciones={(Object.keys(SORT_LABELS) as SortKey[]).map((k) => ({ valor: k, texto: SORT_LABELS[k] }))} />
          </div>

          <div className="mt-2 flex min-h-6 flex-wrap items-center gap-1.5 text-xs">
            <p className="mr-1 text-muted-foreground" aria-live="polite" aria-atomic>
              <b className="font-semibold text-foreground tabular-nums">{sorted.length.toLocaleString(locale())}</b> {sorted.length === 1 ? tr('piezas.book.resultado') : tr('piezas.book.resultados_palabra')}
              {view.kind === 'favorites' && tr('piezas.book.en_favoritos')}
              {activeCollection && tr('piezas.book.en_coleccion', { nombre: activeCollection.name })}
            </p>
            {chips.map(({ k, v }) => (
              <button
                key={k + v}
                type="button"
                onClick={() => toggle(k, v)}
                className="inline-flex items-center gap-1 rounded-full border bg-card py-0.5 pr-1.5 pl-2.5 font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                aria-label={tr('piezas.book.quitar_filtro', { filtro: facetLabel(k, v) })}
              >
                {facetLabel(k, v)} <X className="size-3 text-muted-foreground" />
              </button>
            ))}
            {chips.length > 1 && (
              <button type="button" onClick={clearFilters} className="px-1 font-medium text-enlace hover:underline">
                {tr('piezas.book.limpiar_todo')}
              </button>
            )}
            <Selector etiqueta={tr('piezas.book.ordenar_por')} tamano="compacto" estilo="campo" className="ml-auto sm:hidden" anchoMenu={180} valor={sort} onCambio={(v) => setSort(v as SortKey)} opciones={(Object.keys(SORT_LABELS) as SortKey[]).map((k) => ({ valor: k, texto: SORT_LABELS[k] }))} />
          </div>
        </div>

        {!q && !chips.length && view.kind === 'all' && <MoreLibraries variant="banner" />}
        {singleLib && <LibraryHeader lib={singleLib} count={facets.lib.find((o) => o.value === singleLib.library)?.count ?? 0} />}
        {view.kind === 'favorites' && <CollectionHeader kind="favorites" items={base} />}
        {activeCollection && <CollectionHeader kind="collection" collection={activeCollection} items={base} />}

        <div className="px-4 pt-4 pb-16 md:px-6">
          {sorted.length ? (
            <VirtualGrid
              items={sorted}
              getKey={(i) => i.id}
              scrollRef={scrollRef}
              rowHeight={CARD_H}
              label={tr('piezas.comun.piezas')}
              renderItem={(i, k) => (
                <ComponentCard
                  item={i}
                  index={k}
                  terms={terms}
                  extra={
                    activeCollection ? (
                      <CardButton label={tr('piezas.book.quitar_de_coleccion')} onClick={() => removeFromCollection(activeCollection.id, realId(i.id))}>
                        <X />
                      </CardButton>
                    ) : undefined
                  }
                />
              )}
            />
          ) : (
            <Empty q={dq} view={view} hasFilters={activeCount > 0} onClear={clearFilters} onQuery={setQ} />
          )}
        </div>
      </section>
    </div>
  )
}

function Empty({ q, view, hasFilters, onClear, onQuery }: { q: string; view: LibraryView; hasFilters: boolean; onClear: () => void; onQuery: (q: string) => void }) {
  const tr = useT()
  if (!q.trim() && !hasFilters && view.kind === 'favorites')
    return (
      <EmptyState icon={<Heart />} title={tr('piezas.vacio.favoritos_titulo')} action={<Button onClick={() => setLibraryView({ kind: 'all' })}>{tr('piezas.vacio.explorar_libro')}</Button>}>
        {tr('piezas.vacio.favoritos_texto')}
      </EmptyState>
    )
  if (!q.trim() && !hasFilters && view.kind === 'collection')
    return (
      <EmptyState icon={<FolderOpen />} title={tr('piezas.vacio.coleccion_titulo')} action={<Button onClick={() => setLibraryView({ kind: 'all' })}>{tr('piezas.book.buscar_piezas')}</Button>}>
        {tr('piezas.vacio.coleccion_texto')}
      </EmptyState>
    )
  const sugg = suggest(q)
  return (
    <EmptyState
      icon={<SearchX />}
      title={q.trim() ? tr('piezas.vacio.nada_para', { q: q.trim() }) : tr('piezas.vacio.sin_coincidencias')}
      action={
        <>
          {hasFilters && <Button onClick={onClear}>{tr('piezas.book.quitar_filtros')}</Button>}
          {q && (
            <Button variant="ghost" onClick={() => onQuery('')}>
              {tr('piezas.comun.borrar_busqueda')}
            </Button>
          )}
        </>
      }
    >
      {sugg.length > 0 ? (
        <span>
          {tr('piezas.vacio.quisiste_decir')}{' '}
          {sugg.slice(0, 3).map((x, k) => (
            <span key={x}>
              {k > 0 && ', '}
              <button type="button" className="font-medium text-foreground underline underline-offset-2" onClick={() => onQuery(x)}>
                {x}
              </button>
            </span>
          ))}
          ?
        </span>
      ) : (
        tr('piezas.vacio.prueba_otras_palabras')
      )}
    </EmptyState>
  )
}

void catLabel
void libTitle
