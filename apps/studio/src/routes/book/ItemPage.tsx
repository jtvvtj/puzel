import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { useMiApp } from '@/components/piezas-ui'
import { usePedirle } from '@/lib/pedirle'
import { AlertTriangle, BookmarkPlus, ChevronLeft, ChevronRight, Code2, ExternalLink, Eye, FlaskConical, Heart, LayoutTemplate, Loader2, Maximize2, Monitor, Moon, Puzzle, RotateCcw, Smartphone, Sun, SunMoon, Tablet } from '@/components/icons'
import type { ManifestEntry, ManifestIndexEntry } from '@puzel/registry/schema'
import { indexById, librariesById } from '@/lib/registry-index'
import { initialProps, loadSource, useItem } from '@/lib/registry-detail'
import { toggleFavorite, useIsFavorite } from '@/lib/collections'
import { useTheme } from '@/lib/theme'
import { previewUrl } from '@/preview/protocol'
import { cn } from '@/lib/cn'
import { PreviewFrame } from '@/components/PreviewFrame'
import { PropsForm } from '@/components/PropsForm'
import { CodeBrowser, CodeView, CopyButton } from '@/components/CodeView'
import { LicenseBadge } from '@/components/LicenseBadge'
import { Button, EmptyState, Kbd, btn, toast } from '@/components/ui'
import { Selector } from '@/components/Selector'
import { ComponentCard } from '@/components/book/ComponentCard'
import { openSaveDialog } from '@/components/book/overlays'
import { CategoryIcon } from '@/components/book/CategoryIcon'
import { catLabel, libTitle, neighbors, pushRecent, readPref, relatedItems, writePref } from '@/components/book/catalog'
import { InstallSteps } from './Install'
import { askPuzel, inIde } from '@/lib/ide-host'
import { useT, locale } from '@/lib/idioma'

const LiveEditor = lazy(() => import('@/components/playground/LiveEditor'))

const VIEWPORTS = [
  { key: 'desktop', label: 'piezas.item.vp_desktop', w: null, icon: Monitor },
  { key: 'tablet', label: 'piezas.item.vp_tablet', w: 768, icon: Tablet },
  { key: 'mobile', label: 'piezas.item.vp_movil', w: 390, icon: Smartphone },
] as const
type VpKey = (typeof VIEWPORTS)[number]['key']
const PHONE_WIDTHS = [375, 390, 430] as const
type Tab = 'preview' | 'code' | 'playground'

export function ItemPage() {
  const { lib, name } = useParams({ from: '/book/$lib/$name' })
  const id = `${lib}/${name}`
  const entry = indexById.get(id)
  const detail = useItem(id)
  if (!entry || detail.status === 'missing') return <NotFound id={id} />
  // el detalle (props, archivos, preview) llega con la librería; mientras tanto, el título del índice
  if (detail.status === 'loading') return <ItemLoading entry={entry} />
  // key: reinicia todo el estado al navegar entre componentes
  return <ItemView key={detail.item.id} item={detail.item} />
}

function ItemLoading({ entry }: { entry: ManifestIndexEntry }) {
  const tr = useT()
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6" aria-busy="true">
      <h1 className="text-2xl font-semibold tracking-tight">{entry.title}</h1>
      <p className="mt-1 text-muted-foreground">{entry.description}</p>
      <div className="mt-6 h-[420px] animate-pulse rounded-2xl border bg-muted/40" role="status" aria-label={tr('piezas.item.cargando_pieza')} />
    </div>
  )
}

function ItemView({ item }: { item: ManifestEntry }) {
  const tr = useT()
  const navigate = useNavigate()
  const appTheme = useTheme((t) => t.theme)
  const fav = useIsFavorite(item.id)
  const libInfo = librariesById.get(item.library)
  const { prev, next, index, total } = neighbors(item.id)

  const [tab, setTab] = useState<Tab>('preview')
  const [vp, setVp] = useState<VpKey>(() => readPref<VpKey>('puzel-item-vp', 'desktop'))
  const [phoneW, setPhoneW] = useState<number>(() => readPref('puzel-item-phone', 390))
  const [pTheme, setPTheme] = useState<'auto' | 'light' | 'dark'>('auto')
  const [mode, setMode] = useState<'demo' | 'component'>(item.demo ? 'demo' : 'component')
  const [props, setProps] = useState<Record<string, unknown>>(() => initialProps(item))
  const [sources, setSources] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const stage = useRef<HTMLDivElement>(null)

  const previewTheme = pTheme === 'auto' ? appTheme : pTheme
  const files = useMemo(
    () => [...item.files, ...(item.demo ? [item.demo] : []), ...(item.css ? [item.css] : []), ...(item.tailwindCss ? [item.tailwindCss] : [])],
    [item],
  )
  const related = useMemo(() => relatedItems(indexById.get(item.id)!, 8), [item])
  const hasProps = Object.keys(item.props).length > 0

  useEffect(() => {
    document.title = `${item.title} · ${libTitle(item.library)} · Puzel`
    pushRecent(item.id)
    let alive = true
    Promise.all(files.map(async (f) => [f, await loadSource(item, f).catch(() => '// no se pudo cargar')] as const)).then((e) => alive && setSources(Object.fromEntries(e)))
    return () => {
      alive = false
    }
  }, [item, files])

  // atajos: [ y ] anterior/siguiente
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || t.closest('.cm-editor')) return
      const to = e.key === '[' ? prev : e.key === ']' ? next : undefined
      if (to) {
        e.preventDefault()
        void navigate({ to: '/book/$lib/$name', params: { lib: to.library, name: to.name } })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prev, next, navigate])

  const viewport = VIEWPORTS.find((v) => v.key === vp)!
  const width = vp === 'mobile' ? phoneW : viewport.w
  const frameH = width ? (vp === 'mobile' ? 720 : 640) : Math.max(item.preview.height, 440)
  const onError = useCallback((m: string) => setError(m), [])

  const usage = useMemo(() => usageSnippet(item, mode === 'component' ? props : initialProps(item)), [item, props, mode])

  return (
    <div className="h-full overflow-y-auto" id="contenido" tabIndex={-1}>
      <div className="mx-auto max-w-[1400px] px-4 pt-4 pb-20 md:px-6">
        {/* migas + anterior/siguiente */}
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label={tr('piezas.item.migas')} className="min-w-0 flex-1">
            <ol className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
              <li>
                <Link to="/book" className="hover:text-foreground">
                  {tr('piezas.item.libro')}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li className="truncate">
                <Link to="/book" search={{ lib: item.library }} className="hover:text-foreground">
                  {libTitle(item.library)}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="truncate font-medium text-foreground">
                {item.title}
              </li>
            </ol>
          </nav>
          {index >= 0 && (
            <div className="flex items-center gap-1">
              <span className="mr-1 hidden text-xs text-muted-foreground tabular-nums sm:inline">
                {index + 1} / {total}
              </span>
              <NavLink to={prev} dir="prev" />
              <NavLink to={next} dir="next" />
            </div>
          )}
        </div>

        {/* cabecera */}
        <header className="mt-5 flex flex-wrap items-start gap-x-6 gap-y-4">
          <div className="min-w-0 flex-1 basis-[28rem]">
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-balance md:text-4xl">{item.title}</h1>
            {item.description && <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-pretty text-muted-foreground">{item.description}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
              <Link to="/book" search={{ lib: item.library }} className="rounded-full border bg-card px-2.5 py-0.5 font-medium hover:bg-accent">
                {libTitle(item.library)}
              </Link>
              {item.categories.map((c) => (
                <Link key={c} to="/book" search={{ cat: c }} className="inline-flex items-center gap-1 rounded-full border bg-card px-2.5 py-0.5 hover:bg-accent">
                  <CategoryIcon category={c} className="size-3 text-muted-foreground" />
                  {catLabel(c)}
                </Link>
              ))}
              {item.platforms.includes('mobile') && <span className="rounded-full border bg-card px-2.5 py-0.5">{tr('piezas.facetas.mobile')}</span>}
              {item.runtime !== 'react' && <span className="rounded-full border bg-card px-2.5 py-0.5 font-mono">{item.runtime}</span>}
              <LicenseBadge kind={item.source.licenseKind} />
              {item.status === 'untested' && (
                <span title={tr('piezas.item.sin_probar_titulo')} className="rounded-full border border-dashed bg-card px-2.5 py-0.5 text-muted-foreground">
                  {tr('piezas.comun.sin_probar')}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {item.source.licenseKind !== 'restricted' && item.status !== 'broken' && <PonerEnMiApp id={item.id} titulo={item.title} />}
            <Button
              size="md"
              aria-pressed={fav}
              onClick={async () => {
                const on = await toggleFavorite(item.id)
                toast(on ? tr('piezas.item.agregado_favoritos') : tr('piezas.item.quitado_favoritos'))
              }}
            >
              <Heart className={cn(fav && 'fill-rose-500 text-rose-500')} />
              <span className="sr-only sm:not-sr-only">{fav ? tr('piezas.item.en_favoritos') : tr('piezas.item.favorito')}</span>
            </Button>
            <Button size="md" onClick={() => openSaveDialog([item.id])}>
              <BookmarkPlus /> <span className="sr-only sm:not-sr-only">{tr('piezas.comun.guardar')}</span>
            </Button>
            <Link to="/canvas" search={{ add: item.id }} className={btn({ size: 'md' })}>
              <LayoutTemplate /> {tr('piezas.item.abrir_canvas')}
            </Link>
            {inIde() && (
              <Button size="md" variant="primary" onClick={() => (askPuzel(item.id), toast(tr('piezas.item.pedido_puzel')))}>
                <Puzzle /> {tr('piezas.item.pedir_puzel')}
              </Button>
            )}
          </div>
        </header>

        {item.status === 'broken' && (
          <div role="alert" className="mt-4 flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <div>
              <b>{tr('piezas.item.no_se_ve_bien')}</b>{tr('piezas.item.oculta_libro')}
              {item.smokeError && <pre className="mt-1 font-mono text-xs whitespace-pre-wrap opacity-80">{item.smokeError}</pre>}
            </div>
          </div>
        )}

        {/* pestañas */}
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { key: 'preview', label: tr('piezas.item.vista_previa'), icon: <Eye /> },
            { key: 'code', label: tr('piezas.item.codigo'), icon: <Code2 /> },
            { key: 'playground', label: tr('piezas.item.playground'), icon: <FlaskConical /> },
          ]}
        />

        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-4">
          {tab === 'preview' && (
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
                <div className="flex flex-wrap items-center gap-1.5 border-b px-2.5 py-2">
                  <Segmented
                    label={tr('piezas.item.viewport')}
                    value={vp}
                    onChange={(v) => (setVp(v), writePref('puzel-item-vp', v))}
                    options={VIEWPORTS.map((v) => ({ value: v.key, label: tr(v.label), icon: <v.icon /> }))}
                  />
                  {vp === 'mobile' && (
                    <Selector
                      etiqueta={tr('piezas.item.ancho_telefono')}
                      tamano="compacto"
                      estilo="campo"
                      className="h-8 rounded-lg"
                      valor={String(phoneW)}
                      onCambio={(v) => (setPhoneW(Number(v)), writePref('puzel-item-phone', Number(v)))}
                      opciones={PHONE_WIDTHS.map((w) => ({ valor: String(w), texto: `${w}px` }))}
                    />
                  )}
                  <Segmented
                    label={tr('piezas.item.tema_vista_previa')}
                    value={pTheme}
                    onChange={setPTheme}
                    options={[
                      { value: 'auto', label: tr('piezas.item.seguir_app'), icon: <SunMoon />, iconOnly: true },
                      { value: 'light', label: tr('piezas.item.claro'), icon: <Sun />, iconOnly: true },
                      { value: 'dark', label: tr('piezas.item.oscuro'), icon: <Moon />, iconOnly: true },
                    ]}
                  />
                  {item.demo && (
                    <Segmented
                      label={tr('piezas.item.que_renderizar')}
                      value={mode}
                      onChange={(m) => (setMode(m), setError(null))}
                      options={[
                        { value: 'demo', label: tr('piezas.item.demo') },
                        { value: 'component', label: tr('piezas.item.props') },
                      ]}
                    />
                  )}
                  <div className="ml-auto flex items-center gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={() => (setReload((k) => k + 1), setError(null))} aria-label={tr('piezas.item.recargar_vista_previa')} title={tr('piezas.item.recargar')}>
                      <RotateCcw />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => stage.current?.requestFullscreen?.()} aria-label={tr('piezas.item.pantalla_completa')} title={tr('piezas.item.pantalla_completa')}>
                      <Maximize2 />
                    </Button>
                    <a
                      href={previewUrl({ id: item.id, mode, theme: previewTheme, props: mode === 'component' ? props : undefined })}
                      target="_blank"
                      rel="noreferrer"
                      className={btn({ variant: 'ghost', size: 'icon-sm' })}
                      aria-label={tr('piezas.item.abrir_otra_pestana')}
                      title={tr('piezas.item.abrir_otra_pestana_titulo')}
                    >
                      <ExternalLink />
                    </a>
                  </div>
                </div>
                <div ref={stage} className={cn('puzel-dots overflow-x-auto bg-muted/30', width ? 'px-4 py-8' : 'p-0')}>
                  <div
                    className={cn(
                      'mx-auto transition-[width] duration-300 ease-out',
                      width && 'overflow-hidden border-neutral-900 bg-background shadow-2xl dark:border-neutral-700',
                      vp === 'mobile' && 'rounded-[2.25rem] border-[10px]',
                      vp === 'tablet' && 'rounded-2xl border-[8px]',
                    )}
                    style={{ width: width ? width + (vp === 'mobile' ? 20 : 16) : '100%', maxWidth: '100%' }}
                  >
                    <PreviewFrame
                      key={`${reload}-${mode}`}
                      id={item.id}
                      mode={mode}
                      theme={previewTheme}
                      props={mode === 'component' ? props : undefined}
                      width={width}
                      height={frameH}
                      lazy={false}
                      showLoader
                      onError={onError}
                      title={tr('piezas.item.vista_previa_de', { titulo: item.title })}
                      className="bg-background"
                    />
                  </div>
                </div>
                {error && (
                  <div role="alert" className="flex items-start gap-2 border-t bg-destructive/5 px-3 py-2 font-mono text-xs text-destructive">
                    <AlertTriangle className="mt-px size-3.5 shrink-0" />
                    <span className="min-w-0 flex-1 break-words">{error}</span>
                  </div>
                )}
              </div>

              <aside className="flex min-w-0 flex-col gap-4" aria-label={tr('piezas.item.propiedades')}>
                <Card
                  title={tr('piezas.item.props')}
                  action={
                    hasProps && (
                      <Button size="xs" variant="ghost" onClick={() => setProps(initialProps(item))}>
                        <RotateCcw /> {tr('piezas.item.restablecer')}
                      </Button>
                    )
                  }
                >
                  {mode === 'demo' && item.demo && hasProps ? (
                    <div className="text-[13px] text-muted-foreground">
                      <p>{tr('piezas.item.demo_contenido_fijo')}</p>
                      <Button size="sm" className="mt-3" onClick={() => setMode('component')}>
                        {tr('piezas.item.editar_props')}
                      </Button>
                    </div>
                  ) : (
                    <PropsForm fields={item.props} value={props} onChange={setProps} />
                  )}
                </Card>
                <Card title={tr('piezas.item.uso')} action={<CopyButton text={usage} className="h-7" />}>
                  <CodeView code={usage} lang="tsx" maxHeight={220} bare className="-mx-4 -mb-4 border-t" />
                </Card>
              </aside>
            </div>
          )}

          {tab === 'code' && <CodeBrowser files={files} sources={sources} />}

          {tab === 'playground' && (
            <Suspense
              fallback={
                <div className="grid h-[560px] place-items-center rounded-2xl border bg-card text-sm text-muted-foreground">
                  <span className="flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin" /> {tr('piezas.item.cargando_editor')}
                  </span>
                </div>
              }
            >
              <LiveEditor item={item} theme={previewTheme} />
            </Suspense>
          )}
        </div>

        {/* instalación + licencia */}
        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <InstallSteps item={item} />
          <Card title={tr('piezas.item.licencia_fuente')}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
              <dt className="text-muted-foreground">{tr('piezas.comun.licencia')}</dt>
              <dd className="flex flex-wrap items-center gap-2 font-medium">
                {item.source.license} <LicenseBadge kind={item.source.licenseKind} />
              </dd>
              {item.source.author && (
                <>
                  <dt className="text-muted-foreground">{tr('piezas.item.autor')}</dt>
                  <dd>{item.source.author}</dd>
                </>
              )}
              <dt className="text-muted-foreground">{tr('piezas.facetas.libreria')}</dt>
              <dd>
                <Link to="/book" search={{ lib: item.library }} className="underline underline-offset-2 hover:text-enlace">
                  {libInfo?.title ?? item.library}
                </Link>
              </dd>
              {item.addedAt && (
                <>
                  <dt className="text-muted-foreground">{tr('piezas.item.agregado')}</dt>
                  <dd>{new Date(item.addedAt + 'T12:00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
                </>
              )}
            </dl>
            {item.source.licenseKind === 'restricted' && (
              <p role="note" className="mt-3 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-900 dark:text-rose-200">
                <b className="font-semibold">{tr('piezas.item.uso_privado')}</b>{tr('piezas.item.uso_privado_texto')}
              </p>
            )}
            {item.source.attribution && <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">{item.source.attribution}</p>}
            {libInfo?.notes && <p className="mt-3 text-xs text-muted-foreground">{libInfo.notes}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={item.source.url} target="_blank" rel="noreferrer" className={btn({ size: 'sm' })}>
                <ExternalLink /> {tr('piezas.item.ver_original')}
              </a>
              <Link to="/book" search={{ lib: item.library }} className={btn({ size: 'sm', variant: 'ghost' })}>
                {tr('piezas.item.licencia_completa')}
              </Link>
            </div>
          </Card>
        </div>

        {/* relacionados */}
        {related.length > 0 && (
          <section aria-labelledby="rel-title" className="mt-12">
            <div className="mb-4 flex items-end justify-between gap-2">
              <h2 id="rel-title" className="font-serif text-xl font-semibold tracking-tight">
                {tr('piezas.item.relacionados')}
              </h2>
              <Link to="/book" search={{ cat: item.categories[0] }} className="text-[13px] font-medium text-muted-foreground hover:text-foreground">
                {tr('piezas.item.ver_todos_en', { categoria: catLabel(item.categories[0] ?? 'misc') })}
              </Link>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4">
              {related.map((r) => (
                <li key={r.id}>
                  <ComponentCard item={r} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* anterior / siguiente */}
        {(prev || next) && (
          <nav aria-label={tr('piezas.item.piezas_vecinas')} className="mt-12 grid gap-3 border-t pt-6 sm:grid-cols-2">
            {prev ? <PagerCard item={prev} dir="prev" /> : <span />}
            {next && <PagerCard item={next} dir="next" />}
          </nav>
        )}
        <p className="mt-6 hidden text-center text-xs text-muted-foreground md:block">
          {tr('piezas.item.atajos')} <Kbd>[</Kbd> {tr('piezas.item.anterior').toLowerCase()} · <Kbd>]</Kbd> {tr('piezas.item.siguiente').toLowerCase()}
        </p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- piezas

function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border bg-card p-4 shadow-xs">
      <div className="mb-3 flex min-h-7 items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { key: T; label: string; icon: ReactNode }[] }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const tr = useT()
  return (
    <div role="tablist" aria-label={tr('piezas.item.secciones_pieza')} className="mt-6 flex gap-1 border-b">
      {tabs.map((t, k) => (
        <button
          key={t.key}
          ref={(el) => {
            refs.current[k] = el
          }}
          id={`tab-${t.key}`}
          role="tab"
          type="button"
          aria-selected={value === t.key}
          aria-controls={`panel-${t.key}`}
          tabIndex={value === t.key ? 0 : -1}
          onClick={() => onChange(t.key)}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
            if (!d) return
            e.preventDefault()
            const n = (k + d + tabs.length) % tabs.length
            onChange(tabs[n]!.key)
            refs.current[n]?.focus()
          }}
          className={cn(
            '-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:rounded-t-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&_svg]:size-4',
            value === t.key ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  )
}

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; icon?: ReactNode; iconOnly?: boolean }[]
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-lg border bg-muted/50 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          aria-label={o.iconOnly ? o.label : undefined}
          title={o.label}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&_svg]:size-3.5',
            value === o.value && 'bg-background text-foreground shadow-xs',
          )}
        >
          {o.icon}
          {!o.iconOnly && <span className={cn(o.icon && 'hidden md:inline')}>{o.label}</span>}
        </button>
      ))}
    </div>
  )
}

function NavLink({ to, dir }: { to?: ManifestIndexEntry; dir: 'prev' | 'next' }) {
  const tr = useT()
  const label = dir === 'prev' ? tr('piezas.item.anterior') : tr('piezas.item.siguiente')
  if (!to)
    return (
      <span className={btn({ size: 'icon-sm', className: 'pointer-events-none opacity-40' })} aria-hidden>
        {dir === 'prev' ? <ChevronLeft /> : <ChevronRight />}
      </span>
    )
  return (
    <Link to="/book/$lib/$name" params={{ lib: to.library, name: to.name }} className={btn({ size: 'icon-sm' })} aria-label={tr('piezas.item.nav_link', { label, titulo: to.title })} title={tr('piezas.item.nav_link_titulo', { label, titulo: to.title, tecla: dir === 'prev' ? '[' : ']' })}>
      {dir === 'prev' ? <ChevronLeft /> : <ChevronRight />}
    </Link>
  )
}

function PagerCard({ item, dir }: { item: ManifestIndexEntry; dir: 'prev' | 'next' }) {
  const tr = useT()
  return (
    <Link
      to="/book/$lib/$name"
      params={{ lib: item.library, name: item.name }}
      className={cn(
        'group flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-xs transition-colors hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        dir === 'next' && 'sm:col-start-2 sm:flex-row-reverse sm:text-right',
      )}
    >
      {dir === 'prev' ? <ChevronLeft className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" /> : <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />}
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted-foreground">{dir === 'prev' ? tr('piezas.item.anterior') : tr('piezas.item.siguiente')}</span>
        <span className="block truncate font-medium">{item.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{libTitle(item.library)}</span>
      </span>
    </Link>
  )
}

function NotFound({ id }: { id: string }) {
  const tr = useT()
  const name = id.split('/').pop() ?? ''
  return (
    <div className="h-full overflow-y-auto">
      <EmptyState
        icon={<AlertTriangle />}
        title={tr('piezas.item.no_encontramos')}
        action={
          <>
            <Link to="/book" search={{ q: name.replace(/-/g, ' ') }} className={btn({ variant: 'primary' })}>
              {tr('piezas.item.buscar_nombre', { nombre: name })}
            </Link>
            <Link to="/book" className={btn()}>
              {tr('piezas.item.volver_libro')}
            </Link>
          </>
        }
      >
        <code className="font-mono">{id}</code>{tr('piezas.item.no_existe')}
      </EmptyState>
    </div>
  )
}

// ---------------------------------------------------------------- snippet de uso

function jsxValue(v: unknown): string | null {
  if (typeof v === 'string') return /["{}\n]/.test(v) ? `{${JSON.stringify(v)}}` : `"${v}"`
  if (typeof v === 'number') return `{${v}}`
  if (typeof v === 'boolean') return v ? '' : '{false}'
  return null
}

/** `<Componente prop="…">children</Componente>` con los valores actuales del playground. */
function usageSnippet(item: ManifestEntry, props: Record<string, unknown>): string {
  const C = item.exportName === 'default' ? item.name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase()) : item.exportName
  const file = item.files[0]!.replace(/\.(tsx?|jsx?)$/, '')
  const imp = item.exportName === 'default' ? `import ${C} from '@/components/${file}'` : `import { ${C} } from '@/components/${file}'`
  const { children, ...rest } = props
  const attrs = Object.entries(rest)
    .map(([k, v]) => {
      const j = jsxValue(v)
      return j == null ? null : j === '' ? k : `${k}=${j}`
    })
    .filter(Boolean) as string[]
  const open = attrs.length > 2 ? `<${C}\n  ${attrs.join('\n  ')}\n` : `<${C}${attrs.length ? ' ' + attrs.join(' ') : ''}`
  const body = typeof children === 'string' && children ? `${open}>\n  ${children}\n</${C}>` : `${open}${attrs.length > 2 ? '' : ' '}/>`
  return `${imp}\n\nexport function Ejemplo() {\n  return (\n${body
    .split('\n')
    .map((l) => '    ' + l)
    .join('\n')}\n  )\n}\n`
}

/** Deja el pedido escrito en la conversación de tu app; ahí ves el antes y el después. */
function PonerEnMiApp({ id, titulo }: { id: string; titulo: string }) {
  const tr = useT()
  const ir = useNavigate()
  const { app } = useMiApp()
  const pedirle = usePedirle()
  if (!app?.hecha) return null
  return (
    <Button
      size="md"
      variant="primary"
      onClick={() => {
        // en el programa se prueba en una copia de la app; en el navegador se pide conversando
        if (window.puzelEscritorio) void ir({ to: '/probar', search: { pieza: id, titulo } })
        else pedirle(`Pon la pieza «${titulo}» (${id}) en `)
      }}
    >
      <Puzzle /> {window.puzelEscritorio ? tr('piezas.item.probarla') : tr('piezas.item.ponerla')}{tr('piezas.item.en_app', { nombre: app.nombre })}
    </Button>
  )
}
