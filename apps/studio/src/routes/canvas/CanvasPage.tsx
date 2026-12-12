/**
 * Canvas (/canvas): arrastra primitivas y componentes del libro a un lienzo en blanco (Puck),
 * edita sus props, cambia entre teléfono/tablet/escritorio (con marco de dispositivo) y exporta
 * page.tsx, un proyecto Vite en ZIP, "solo código" o un proyecto Expo.
 *
 * - Varios proyectos guardados en IndexedDB (ver projects.ts), autoguardado con debounce.
 * - Plantillas de página (landing, dashboard, login, perfil móvil) desde el menú "Plantillas".
 * - Deshacer/rehacer: los botones y atajos (Ctrl+Z / Ctrl+Shift+Z) del historial de Puck.
 * - Todo lo que entra (proyecto guardado, JSON importado, plantilla) pasa por `sanitizeData`.
 */
import '@puckeditor/core/puck.css'
import './canvas.css'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createUsePuck, Drawer, Puck, type Data, type Overrides } from '@puckeditor/core'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { ChevronDown, Code2, Download, FileJson, FilePlus2, FolderOpen, LayoutDashboard, LayoutTemplate, LogIn, Monitor, Search, Smartphone, Tablet, Trash2, Upload } from '@/components/icons'
import { PRIMITIVES, PRIMITIVE_CATEGORY_LABELS, slugify, type ExportResult, type PuckData } from '@tgh/exporter'
import frameCss from '@/lib/canvas/frame.css?inline'
// Tailwind en el navegador (solo dentro del iframe del canvas): genera las clases escritas a mano que no están en el CSS compilado
import tailwindBrowserUrl from '@tailwindcss/browser?url'
import { FrameDocContext } from '@/lib/canvas/frame-context'
import { buildConfig, itemDefaultProps, sanitizeData } from '@/lib/canvas/config'
import { buildProject, downloadBlob, pageSource, useExcludeRestricted } from '@/lib/canvas/export'
import { items, itemsById, librariesById } from '@/lib/registry-full'
import { Button, Dialog, MenuItem, Popover, toast } from '@/components/ui'
import { CodeView } from '@/components/CodeView'
import { ExportExpoButton } from './ExportExpoButton'
import { ExportDialog } from './ExportDialog'
import { ProjectsDialog } from './ProjectsDialog'
import { BlockHoverPreview, BookBlockCard, PrimitiveBlockCard } from './BlockPreview'
import { CanvasHelpButton } from './CanvasHelpButton'
import { PUCK_ES } from './dictionary'
import { TEMPLATES, type PageTemplate } from './templates'
import { cleanName, createProject, getProject, openInitialProject, setCurrentProjectId, updateProject, type CanvasProject } from './projects'

const EMPTY: Data = { root: { props: {} }, content: [] }
const uid = (type: string) => `${type}-${Math.random().toString(36).slice(2, 10)}`
const usePuckSel = createUsePuck()

/** ¿El árbol contiene bloques JSX personalizados (código que se ejecuta)? */
function hasCustomJsx(v: unknown): boolean {
  if (Array.isArray(v)) return v.some(hasCustomJsx)
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    if (o.type === 'CustomJSX') return true
    return Object.values(o).some(hasCustomJsx)
  }
  return false
}

/* ───────────── viewports (marco de teléfono/tablet en canvas.css) ───────────── */

const VIEWPORTS = [
  { width: 375, height: 667, label: 'iPhone SE (375)', icon: <Smartphone size={14} /> },
  { width: 390, height: 844, label: 'iPhone 15 (390)', icon: <Smartphone size={16} /> },
  { width: 412, height: 915, label: 'Android (412)', icon: <Smartphone size={18} /> },
  { width: 768, height: 1024, label: 'Tablet (768)', icon: <Tablet size={16} /> },
  { width: 1280, height: 'auto' as const, label: 'Escritorio (1280)', icon: <Monitor size={16} /> },
]
const DESKTOP = VIEWPORTS[VIEWPORTS.length - 1]!
const PHONE_DEFAULT = VIEWPORTS[1]!

type Device = 'phone' | 'tablet' | 'desktop'
const deviceOf = (w: number | '100%'): Device => (w === '100%' ? 'desktop' : w <= 480 ? 'phone' : w <= 1024 ? 'tablet' : 'desktop')
/** Sin viewport guardado: en pantallas angostas (teléfono) se abre en iPhone, no en escritorio al 28 %. */
const narrowScreen = () => typeof matchMedia === 'function' && matchMedia('(max-width: 639px)').matches
const viewportFor = (w: CanvasProject['viewport']) => VIEWPORTS.find((v) => v.width === w) ?? (w == null && narrowScreen() ? PHONE_DEFAULT : DESKTOP)

const IFRAME = { enabled: true, syncHostStyles: false, waitForStyles: false }

/* ───────────── iframe: CSS propio (Tailwind + tema + registry) sin contaminar con el Studio ───────────── */

/** ¿El proyecto tiene JSX propio o clases escritas a mano? Solo entonces se carga Tailwind en el navegador. */
const needsRuntimeTailwind = (data: unknown): boolean => /"type":"CustomJSX"|"className":"[^"]/.test(JSON.stringify(data ?? null))

function FrameOverride({ children, document: doc }: { children: ReactNode; document?: Document }) {
  const data = usePuckSel((s) => s.appState.data)
  const needTailwind = useMemo(() => needsRuntimeTailwind(data), [data])
  useEffect(() => {
    if (!doc || doc.head.querySelector('style[data-tgh-frame]')) return
    const el = doc.createElement('style')
    el.dataset.tghFrame = ''
    el.textContent = frameCss
    doc.head.appendChild(el)
  }, [doc])
  // una vez cargado se queda: observa el DOM del iframe y agrega las utilidades que falten
  useEffect(() => {
    if (!doc || !needTailwind || doc.head.querySelector('script[data-tgh-tailwind]')) return
    const el = doc.createElement('script')
    el.dataset.tghTailwind = ''
    el.src = tailwindBrowserUrl
    doc.head.appendChild(el)
  }, [doc, needTailwind])
  return <FrameDocContext.Provider value={doc ?? null}>{children}</FrameDocContext.Provider>
}

/* ───────────── panel de componentes con búsqueda (3.000+ items) ───────────── */

const webItems = items.filter((i) => i.runtime !== 'react-native')
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const searchText = new Map(webItems.map((i) => [i.id, norm(`${i.title} ${i.name} ${i.library} ${i.categories.join(' ')} ${i.tags?.join(' ') ?? ''}`)]))
const MAX_RESULTS = 80

function DrawerOverride() {
  const [q, setQ] = useState('')
  const terms = norm(q).split(/\s+/).filter(Boolean)
  const results = useMemo(() => {
    const list = terms.length ? webItems.filter((i) => terms.every((t) => searchText.get(i.id)!.includes(t))) : webItems.filter((i) => i.status === 'ok')
    return list.slice(0, MAX_RESULTS)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])
  const prims = PRIMITIVES.filter((p) => !terms.length || terms.every((t) => norm(`${p.label} ${p.name} ${p.description}`).includes(t)))
  const groups = (['layout', 'content', 'advanced'] as const).map((c) => [c, prims.filter((p) => p.category === c)] as const).filter(([, l]) => l.length)

  return (
    <div className="flex flex-col gap-3 p-3 text-sm">
      <label data-tour="search" className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
        <Search size={14} className="opacity-60" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar en ${webItems.length} componentes…`} className="w-full bg-transparent outline-none" />
      </label>
      <BlockHoverPreview />
      {groups.map(([cat, list], gi) => (
        <section key={cat} data-tour={gi === 0 ? 'primitives' : undefined}>
          <h3 className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{PRIMITIVE_CATEGORY_LABELS[cat]}</h3>
          <Drawer>
            {list.map((p) => (
              <Drawer.Item key={p.name} name={p.name} label={p.label}>
                {() => <PrimitiveBlockCard label={p.label} description={p.description} />}
              </Drawer.Item>
            ))}
          </Drawer>
        </section>
      ))}
      <section data-tour="book">
        <h3 className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Del libro {terms.length ? `· ${results.length}${results.length === MAX_RESULTS ? '+' : ''} resultados` : '· probados'}
        </h3>
        <p className="mb-2 text-[11px] leading-4 text-muted-foreground">Pasa el cursor para verlo en vivo; arrástralo al lienzo para usarlo.</p>
        {results.length === 0 ? (
          <p className="text-xs text-neutral-500">Sin resultados.</p>
        ) : (
          <Drawer>
            {results.map((i) => (
              <Drawer.Item key={i.id} name={i.id} label={`${i.title} · ${librariesById.get(i.library)?.title ?? i.library}`}>
                {() => <BookBlockCard item={i} libTitle={librariesById.get(i.library)?.title ?? i.library} />}
              </Drawer.Item>
            ))}
          </Drawer>
        )}
      </section>
    </div>
  )
}

/* ───────────── acciones del header (componente estable; lee el estado por contexto) ───────────── */

type Actions = {
  projectName: string
  busy: boolean
  getData: () => Data
  openProjects: () => void
  newBlank: () => void
  fromTemplate: (t: PageTemplate) => void
  importJson: () => void
  exportJson: () => void
  showCode: () => void
  prepareExport: () => void
  onViewport: (width: number | '100%') => void
}
const ActionsContext = createContext<Actions | null>(null)

const TEMPLATE_ICONS: Record<PageTemplate['icon'], ReactNode> = {
  'layout-template': <LayoutTemplate />,
  'layout-dashboard': <LayoutDashboard />,
  'log-in': <LogIn />,
  smartphone: <Smartphone />,
}

/** Informa el viewport actual de Puck (para el marco de dispositivo y recordarlo por proyecto). */
function ViewportSync() {
  const a = useContext(ActionsContext)!
  const width = usePuckSel((s) => s.appState.ui.viewports.current.width)
  const onViewport = a.onViewport
  useEffect(() => onViewport(width), [width, onViewport])
  return null
}

function HeaderActions() {
  const a = useContext(ActionsContext)
  const dispatch = usePuckSel((s) => s.dispatch)
  // vaciar con una acción de Puck: queda en el historial y se puede deshacer
  const clear = () => {
    if (window.confirm('¿Vaciar el canvas? Puedes deshacerlo con Ctrl+Z.')) dispatch({ type: 'setData', data: { content: [], zones: {} } })
  }
  if (!a) return <></>
  return (
    <div className="flex items-center gap-1.5">
      <ViewportSync />
      <CanvasHelpButton />
      <Button size="sm" variant="ghost" onClick={a.openProjects} title="Proyectos guardados" className="max-w-48">
        <FolderOpen size={14} /> <span className="truncate">{a.projectName}</span>
      </Button>
      <Popover
        label="Archivo"
        trigger={({ toggle, props }) => (
          <Button size="sm" variant="ghost" onClick={toggle} data-tour="file" {...props}>
            Archivo <ChevronDown size={12} />
          </Button>
        )}
      >
        {(close) => (
          <>
            <MenuItem icon={<FolderOpen />} onClick={() => (close(), a.openProjects())}>
              Proyectos…
            </MenuItem>
            <MenuItem icon={<FilePlus2 />} onClick={() => (close(), a.newBlank())}>
              Nuevo en blanco
            </MenuItem>
            <MenuItem icon={<Upload />} onClick={() => (close(), a.importJson())}>
              Importar JSON…
            </MenuItem>
            <MenuItem icon={<FileJson />} onClick={() => (close(), a.exportJson())}>
              Descargar JSON
            </MenuItem>
            <MenuItem icon={<Trash2 />} danger onClick={() => (close(), clear())}>
              Vaciar canvas
            </MenuItem>
          </>
        )}
      </Popover>
      <Popover
        label="Plantillas"
        className="w-80"
        trigger={({ toggle, props }) => (
          <Button size="sm" variant="ghost" onClick={toggle} data-tour="templates" {...props}>
            <LayoutTemplate size={14} /> Plantillas <ChevronDown size={12} />
          </Button>
        )}
      >
        {(close) => (
          <>
            <p className="px-2.5 pt-1.5 pb-1 text-[11px] text-muted-foreground">Se abre como proyecto nuevo (no pisa el actual).</p>
            {TEMPLATES.map((t) => (
              <MenuItem key={t.id} icon={TEMPLATE_ICONS[t.icon]} hint={t.viewport === 'phone' ? 'móvil' : undefined} onClick={() => (close(), a.fromTemplate(t))}>
                <span className="flex flex-col items-start text-left">
                  <span>{t.name}</span>
                  <span className="text-[11px] font-normal text-muted-foreground">{t.description}</span>
                </span>
              </MenuItem>
            ))}
          </>
        )}
      </Popover>
      <div data-tour="export" className="flex items-center gap-1.5">
        <Button size="sm" variant="outline" onClick={a.showCode}>
          <Code2 size={14} /> Código
        </Button>
        <ExportExpoButton getData={a.getData} projectName={slugify(a.projectName)} />
        <Button size="sm" variant="primary" onClick={a.prepareExport} disabled={a.busy} data-testid="canvas-export">
          <Download size={14} /> {a.busy ? 'Preparando…' : 'Exportar'}
        </Button>
      </div>
    </div>
  )
}

const OVERRIDES: Partial<Overrides> = { iframe: FrameOverride, drawer: DrawerOverride, headerActions: HeaderActions }

/* ───────────── página ───────────── */

type Session = { id: string; name: string; data: Data; viewport: number | '100%'; key: number }

export function CanvasPage() {
  const config = useMemo(() => buildConfig(), [])
  const search = useSearch({ from: '/canvas' })
  const navigate = useNavigate()
  const [session, setSession] = useState<Session | null>(null)
  const sessionRef = useRef<Session | null>(null)
  const latest = useRef<Data>(EMPTY)
  const [device, setDevice] = useState<Device>('desktop')
  const [code, setCode] = useState<string | null>(null)
  const [exporting, setExporting] = useState<ExportResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [excludeRestricted, setExcludeRestricted] = useExcludeRestricted()
  const excludeRef = useRef(excludeRestricted)
  excludeRef.current = excludeRestricted
  const [projectsOpen, setProjectsOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const started = useRef(false)

  /* ── autoguardado con debounce ── */
  const pending = useRef<{ data?: Data; viewport?: number | '100%' }>({})
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    const s = sessionRef.current
    const patch = pending.current
    pending.current = {}
    if (!s || !Object.keys(patch).length) return
    try {
      await updateProject(s.id, patch)
    } catch (e) {
      toast(`No se pudo guardar: ${(e as Error).message}`)
    }
  }, [])
  const schedule = useCallback(
    (patch: { data?: Data; viewport?: number | '100%' }) => {
      pending.current = { ...pending.current, ...patch }
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => void flush(), 400)
    },
    [flush],
  )
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && void flush()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onHide)
      void flush()
    }
  }, [flush])

  /** Abre un proyecto ya cargado (saneando sus datos) y reinicia Puck (y su historial). */
  const show = useCallback(
    (p: Pick<CanvasProject, 'id' | 'name' | 'viewport'>, data: Data) => {
      const vp = viewportFor(p.viewport)
      const s: Session = { id: p.id, name: p.name, data, viewport: vp.width, key: (sessionRef.current?.key ?? 0) + 1 }
      sessionRef.current = s
      latest.current = data
      setCurrentProjectId(p.id)
      setDevice(deviceOf(vp.width))
      setSession(s)
    },
    [],
  )

  const openById = useCallback(
    async (id: string) => {
      await flush()
      const p = await getProject(id)
      if (!p) return toast('Ese proyecto ya no existe')
      show(p, sanitizeData((p.data ?? EMPTY) as Data, config))
    },
    [flush, show, config],
  )

  const openNew = useCallback(
    async (name: string, data: Data, extra: { viewport?: number; template?: string } = {}) => {
      await flush()
      const clean = sanitizeData(data, config)
      const p = await createProject(name, clean, extra)
      show(p, clean)
      return p
    },
    [flush, show, config],
  )

  /* ── carga inicial (una vez, también bajo StrictMode) ── */
  useEffect(() => {
    if (started.current) return
    started.current = true
    void (async () => {
      try {
        const p = await openInitialProject(search.project, EMPTY)
        let data = sanitizeData((p.data ?? EMPTY) as Data, config)
        const add = (search.add ?? '').split(',').filter((id) => Object.hasOwn(config.components, id) && itemsById.has(id))
        if (add.length) {
          const nodes = add.map((id) => ({ type: id, props: { ...itemDefaultProps(itemsById.get(id)!), id: uid(id) } }))
          data = { ...data, content: [...(data.content ?? []), ...nodes] } as Data
          await updateProject(p.id, { data })
          toast(`${add.length} componente(s) agregado(s) a "${p.name}"`)
        }
        show(p, data)
      } catch (e) {
        toast(`No se pudo abrir el proyecto guardado: ${(e as Error).message}`)
        show({ id: 'memoria', name: 'Sin guardar' }, EMPTY)
      }
      // limpiar ?add= / ?project= para que recargar no duplique componentes
      if (search.add || search.project) void navigate({ to: '/canvas', search: {}, replace: true })
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ── acciones ── */
  const onChange = useCallback(
    (d: Data) => {
      latest.current = d
      schedule({ data: d })
    },
    [schedule],
  )

  const onViewport = useCallback(
    (width: number | '100%') => {
      setDevice(deviceOf(width))
      const s = sessionRef.current
      if (s && s.viewport !== width) {
        s.viewport = width
        schedule({ viewport: width })
      }
    },
    [schedule],
  )

  const importFile = useCallback(
    async (file: File) => {
      try {
        if (file.size > 5_000_000) throw new Error('el archivo pesa más de 5 MB')
        const raw = JSON.parse(await file.text()) as unknown
        // acepta Data de Puck directo o { name, data } (formato con nombre)
        const wrapped = raw && typeof raw === 'object' && 'data' in raw ? (raw as { name?: unknown; data: unknown }) : null
        const d = (wrapped ? wrapped.data : raw) as Data
        if (!d || typeof d !== 'object' || !Array.isArray(d.content)) throw new Error('no parece un proyecto del canvas')
        if (hasCustomJsx(d) && !window.confirm('Este proyecto trae bloques de JSX personalizado: su código se ejecutará en tu navegador. ¿Lo abres solo si confías en quien lo hizo?')) return
        const name = cleanName(wrapped?.name, cleanName(file.name.replace(/\.json$/i, ''), 'Importado'))
        await openNew(name, d)
        toast(`Importado como proyecto nuevo: "${name}"`)
      } catch (e) {
        toast(`JSON inválido: ${(e as Error).message}`)
      }
    },
    [openNew],
  )

  const actions = useMemo<Actions | null>(() => {
    if (!session) return null
    return {
      projectName: session.name,
      busy,
      getData: () => latest.current,
      openProjects: () => setProjectsOpen(true),
      newBlank: () => void openNew('Sin título', EMPTY).then(() => toast('Proyecto nuevo')),
      fromTemplate: (t) => {
        let data: Data
        try {
          data = t.build() as unknown as Data
        } catch (e) {
          return toast(`No se pudo crear la plantilla: ${(e as Error).message}`)
        }
        void openNew(t.name, data, { template: t.id, viewport: t.viewport === 'phone' ? PHONE_DEFAULT.width : DESKTOP.width }).then(() => toast(`Plantilla "${t.name}" abierta como proyecto nuevo`))
      },
      importJson: () => fileRef.current?.click(),
      exportJson: () =>
        downloadBlob(new Blob([JSON.stringify({ name: sessionRef.current?.name, data: latest.current }, null, 2)], { type: 'application/json' }), `${slugify(sessionRef.current?.name ?? 'canvas')}.json`),
      showCode: () => void pageSource(latest.current as unknown as PuckData).then((r) => setCode(r.code)),
      prepareExport: () => {
        setBusy(true)
        buildProject(latest.current as unknown as PuckData, sessionRef.current?.name || 'mi-vista', { excludeRestricted: excludeRef.current })
          .then(setExporting)
          .catch((e: unknown) => toast(`No se pudo exportar: ${(e as Error).message}`))
          .finally(() => setBusy(false))
      },
      onViewport,
    }
  }, [session, busy, openNew, onViewport])

  const ready = !!session && !!actions
  // accesibilidad: Puck deja su selector de zoom sin nombre y su loader sin rol; se corrigen (y en cada re-render)
  const canvasRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = canvasRef.current
    if (!root) return
    const label = () => {
      root.querySelectorAll<HTMLSelectElement>('select[class*="zoomSelect"]:not([aria-label])').forEach((s) => s.setAttribute('aria-label', 'Zoom del lienzo'))
      // el loader de Puck es un <span aria-label="cargando"> sin rol (aria-label no permitido en un genérico)
      root.querySelectorAll('span[class*="_Loader_"][aria-label]:not([role])').forEach((s) => s.setAttribute('role', 'status'))
    }
    label()
    const mo = new MutationObserver(label)
    mo.observe(root, { childList: true, subtree: true })
    return () => mo.disconnect()
  }, [ready])

  if (!session || !actions) {
    return <div className="grid h-[calc(100dvh-57px)] place-items-center text-sm text-muted-foreground">Abriendo proyecto…</div>
  }

  const vp = viewportFor(session.viewport)

  return (
    <div ref={canvasRef} className="tgh-canvas h-[calc(100dvh-57px)]" data-device={device}>
      <ActionsContext.Provider value={actions}>
        <Puck
          key={session.key}
          config={config}
          data={session.data}
          onChange={onChange}
          onPublish={actions.prepareExport}
          headerTitle={session.name}
          viewports={VIEWPORTS}
          ui={{ viewports: { current: { width: vp.width, height: vp.height }, controlsVisible: true, options: [] } }}
          iframe={IFRAME}
          dictionary={PUCK_ES}
          overrides={OVERRIDES}
        />
      </ActionsContext.Provider>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void importFile(f)
          e.target.value = ''
        }}
      />

      <ProjectsDialog
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        currentId={session.id}
        beforeList={flush}
        onOpen={(id) => void openById(id)}
        onNew={() => void openNew('Sin título', EMPTY)}
        onRenamed={(id, name) => {
          const s = sessionRef.current
          if (s?.id === id) {
            const next = { ...s, name }
            sessionRef.current = next
            setSession(next)
          }
        }}
      />

      <Dialog open={code !== null} onClose={() => setCode(null)} title="page.tsx" description="El código de la vista tal como se exporta." className="max-w-4xl">
        {code !== null && (
          <div className="px-5 pb-4">
            <CodeView code={code} maxHeight={600} />
          </div>
        )}
      </Dialog>

      <ExportDialog
        result={exporting}
        onClose={() => setExporting(null)}
        excludeRestricted={excludeRestricted}
        busy={busy}
        onExcludeRestrictedChange={(v) => {
          setExcludeRestricted(v)
          setBusy(true)
          buildProject(latest.current as unknown as PuckData, sessionRef.current?.name || 'mi-vista', { excludeRestricted: v })
            .then(setExporting)
            .catch((e: unknown) => toast(`No se pudo exportar: ${(e as Error).message}`))
            .finally(() => setBusy(false))
        }}
      />
    </div>
  )
}
