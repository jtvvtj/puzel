/**
 * Canvas (/canvas): arrastra primitivas y componentes del libro a un lienzo en blanco (Puck),
 * edita sus props, cambia entre móvil/tablet/escritorio y exporta page.tsx o un proyecto Vite en ZIP.
 * El proyecto se guarda solo en localStorage.
 */
import '@puckeditor/core/puck.css'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Drawer, Puck, type Data } from '@puckeditor/core'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Code2, Download, FileJson, Monitor, Search, Smartphone, Tablet, Trash2, Upload } from 'lucide-react'
import { PRIMITIVES, PRIMITIVE_CATEGORY_LABELS, type ExportResult, type PuckData } from '@tgh/exporter'
import { isRestricted } from '@tgh/exporter/registry-node'
import frameCss from '@/lib/canvas/frame.css?inline'
import { FrameDocContext } from '@/lib/canvas/frame-context'
import { buildConfig, itemDefaultProps, sanitizeData } from '@/lib/canvas/config'
import { buildProject, downloadBlob, downloadZip, pageSource } from '@/lib/canvas/export'
import { items, itemsById, librariesById } from '@/lib/registry'
import { Button, Dialog, toast } from '@/components/ui'
import { CodeView } from '@/components/CodeView'

const STORAGE_KEY = 'tgh:canvas:v1'
const EMPTY: Data = { root: { props: {} }, content: [] }

function loadSaved(): Data {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Data
  } catch {
    /* sin almacenamiento disponible */
  }
  return EMPTY
}

function save(data: Data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    /* lleno o bloqueado: se pierde el autoguardado, no el trabajo en pantalla */
  }
}

const uid = (type: string) => `${type}-${Math.random().toString(36).slice(2, 10)}`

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

const VIEWPORTS = [
  { width: 390, height: 844, label: 'Móvil', icon: <Smartphone size={16} /> },
  { width: 768, height: 1024, label: 'Tablet', icon: <Tablet size={16} /> },
  { width: 1280, height: 'auto' as const, label: 'Escritorio', icon: <Monitor size={16} /> },
]

/* ───────────── iframe: CSS propio (Tailwind + tema + registry) sin contaminar con el Studio ───────────── */

function FrameOverride({ children, document: doc }: { children: ReactNode; document?: Document }) {
  useEffect(() => {
    if (!doc || doc.head.querySelector('style[data-tgh-frame]')) return
    const el = doc.createElement('style')
    el.dataset.tghFrame = ''
    el.textContent = frameCss
    doc.head.appendChild(el)
  }, [doc])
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
      <label className="flex items-center gap-2 rounded-md border bg-white px-2 py-1.5">
        <Search size={14} className="opacity-60" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar en ${webItems.length} componentes…`} className="w-full bg-transparent outline-none" />
      </label>
      {groups.map(([cat, list]) => (
        <section key={cat}>
          <h3 className="mb-1 text-xs font-semibold tracking-wide text-neutral-500 uppercase">{PRIMITIVE_CATEGORY_LABELS[cat]}</h3>
          <Drawer>
            {list.map((p) => (
              <Drawer.Item key={p.name} name={p.name} label={p.label} />
            ))}
          </Drawer>
        </section>
      ))}
      <section>
        <h3 className="mb-1 text-xs font-semibold tracking-wide text-neutral-500 uppercase">
          Del libro {terms.length ? `· ${results.length}${results.length === MAX_RESULTS ? '+' : ''} resultados` : '· probados'}
        </h3>
        {results.length === 0 ? (
          <p className="text-xs text-neutral-500">Sin resultados.</p>
        ) : (
          <Drawer>
            {results.map((i) => (
              <Drawer.Item key={i.id} name={i.id} label={`${i.title} · ${librariesById.get(i.library)?.title ?? i.library}`} />
            ))}
          </Drawer>
        )}
      </section>
    </div>
  )
}

/* ───────────── página ───────────── */

export function CanvasPage() {
  const config = useMemo(() => buildConfig(), [])
  const search = useSearch({ from: '/canvas' })
  const navigate = useNavigate()
  const [data, setData] = useState<Data>(() => {
    const base = sanitizeData(loadSaved(), config)
    const add = (search.add ?? '').split(',').filter((id) => config.components[id])
    if (!add.length) return base
    const nodes = add.map((id) => {
      const item = itemsById.get(id)!
      return { type: id, props: { ...itemDefaultProps(item), id: uid(id) } }
    })
    const next = { ...base, content: [...(base.content ?? []), ...nodes] } as Data
    save(next)
    return next
  })
  const [puckKey, setPuckKey] = useState(0)
  const latest = useRef(data)
  const [code, setCode] = useState<string | null>(null)
  const [exporting, setExporting] = useState<ExportResult | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // limpiar ?add= para que recargar no duplique los componentes
  useEffect(() => {
    if (search.add) void navigate({ to: '/canvas', search: {}, replace: true })
  }, [search.add, navigate])

  const onChange = (d: Data) => {
    latest.current = d
    save(d)
  }

  const replaceData = (d: Data) => {
    latest.current = d
    save(d)
    setData(d)
    setPuckKey((k) => k + 1)
  }

  const showCode = async () => {
    const r = await pageSource(latest.current as unknown as PuckData)
    setCode(r.code)
  }

  const prepareExport = async () => {
    setBusy(true)
    try {
      setExporting(await buildProject(latest.current as unknown as PuckData, 'mi-vista'))
    } catch (e) {
      toast(`No se pudo exportar: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  const importJson = async (file: File) => {
    try {
      const d = JSON.parse(await file.text()) as Data
      if (!d || !Array.isArray(d.content)) throw new Error('no parece un proyecto del canvas')
      if (hasCustomJsx(d) && !window.confirm('Este proyecto trae bloques de JSX personalizado: su código se ejecutará en tu navegador. ¿Lo abres solo si confías en quien lo hizo?')) return
      replaceData(sanitizeData(d, config))
      toast('Proyecto importado')
    } catch (e) {
      toast(`JSON inválido: ${(e as Error).message}`)
    }
  }

  const restrictedCount = (r: ExportResult) => r.items.filter((i) => isRestricted(i, librariesById.get(i.library)?.licenseKind)).length

  return (
    <div className="tgh-canvas h-[calc(100dvh-57px)]">
      <Puck
        key={puckKey}
        config={config}
        data={data}
        onChange={onChange}
        onPublish={() => void prepareExport()}
        headerTitle="Canvas"
        viewports={VIEWPORTS}
        iframe={{ enabled: true, syncHostStyles: false, waitForStyles: false }}
        overrides={{
          iframe: FrameOverride,
          drawer: DrawerOverride,
          headerActions: () => (
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()} title="Importar proyecto JSON">
                <Upload size={14} /> Importar
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => downloadBlob(new Blob([JSON.stringify(latest.current, null, 2)], { type: 'application/json' }), 'canvas.json')}
                title="Descargar el proyecto como JSON"
              >
                <FileJson size={14} /> JSON
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (window.confirm('¿Vaciar el canvas? Se borra el proyecto guardado.')) replaceData(EMPTY)
                }}
                title="Vaciar el canvas"
              >
                <Trash2 size={14} /> Vaciar
              </Button>
              <Button size="sm" variant="outline" onClick={() => void showCode()}>
                <Code2 size={14} /> Código
              </Button>
              <Button size="sm" variant="primary" onClick={() => void prepareExport()} disabled={busy}>
                <Download size={14} /> {busy ? 'Preparando…' : 'Exportar ZIP'}
              </Button>
            </div>
          ),
        }}
      />
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void importJson(f)
          e.target.value = ''
        }}
      />

      <Dialog open={code !== null} onClose={() => setCode(null)} title="page.tsx" description="El código de la vista tal como se exporta." className="max-w-4xl">
        {code !== null && <div className="px-5 pb-4"><CodeView code={code} maxHeight={600} /></div>}
      </Dialog>

      <Dialog
        open={exporting !== null}
        onClose={() => setExporting(null)}
        title="Exportar proyecto"
        description="Proyecto Vite + React + TypeScript + Tailwind v4 listo para correr."
        className="max-w-2xl"
        footer={
          exporting && (
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setExporting(null)}>
                Cerrar
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  void downloadZip(exporting).then(() => toast('ZIP descargado'))
                }}
              >
                <Download size={14} /> Descargar {exporting.name}.zip
              </Button>
            </div>
          )
        }
      >
        {exporting && (
          <div className="space-y-3 px-5 pb-2 text-sm">
            <p>
              {Object.keys(exporting.files).length} archivos · {exporting.items.length} componentes de {exporting.libraries.length} librerías · {Object.keys(exporting.dependencies).length} dependencias.
            </p>
            <pre className="rounded-md bg-neutral-950 p-3 font-mono text-xs text-neutral-100">{exporting.commands.map((c) => c.command).join('\n') || 'pnpm i && pnpm dev'}</pre>
            {restrictedCount(exporting) > 0 && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs">
                Incluye {restrictedCount(exporting)} componente(s) de uso privado (licencia restringida): no publiques este proyecto ni redistribuyas ese código.
              </p>
            )}
            {exporting.warnings.length > 0 && (
              <details className="text-xs">
                <summary className="cursor-pointer">{exporting.warnings.length} aviso(s)</summary>
                <ul className="mt-1 list-disc pl-5">
                  {exporting.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </Dialog>
    </div>
  )
}
