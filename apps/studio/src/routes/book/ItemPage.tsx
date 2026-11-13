import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { ArrowLeft, LayoutTemplate, Monitor, Smartphone, Tablet, RotateCcw, ExternalLink } from 'lucide-react'
import { itemsById, librariesById, initialProps, loadSource, CATEGORY_LABELS } from '@/lib/registry'
import { PreviewFrame } from '@/components/PreviewFrame'
import { PropsForm } from '@/components/PropsForm'
import { CodeView, CopyButton } from '@/components/CodeView'
import { LicenseBadge } from '@/components/LicenseBadge'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/cn'

const VIEWPORTS = [
  { key: 'desktop', label: 'Desktop', w: null, icon: Monitor },
  { key: 'tablet', label: 'Tablet', w: 768, icon: Tablet },
  { key: 'mobile', label: 'Móvil', w: 390, icon: Smartphone },
] as const

export function ItemPage() {
  const { lib, name } = useParams({ from: '/book/$lib/$name' })
  const item = itemsById.get(`${lib}/${name}`)
  const theme = useTheme((t) => t.theme)
  const [vp, setVp] = useState<(typeof VIEWPORTS)[number]['key']>('desktop')
  const [mode, setMode] = useState<'demo' | 'component'>(item?.demo ? 'demo' : 'component')
  const [props, setProps] = useState<Record<string, unknown>>(() => (item ? initialProps(item) : {}))
  const [tab, setTab] = useState<string>('')
  const [sources, setSources] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [key, setKey] = useState(0)

  const files = useMemo(() => (item ? [...item.files, ...(item.demo ? [item.demo] : []), ...(item.css ? [item.css] : []), ...(item.tailwindCss ? [item.tailwindCss] : [])] : []), [item])
  useEffect(() => {
    if (!item) return
    Promise.all(files.map(async (f) => [f, await loadSource(item, f)] as const)).then((e) => setSources(Object.fromEntries(e)))
    setTab(files[0] ?? '')
  }, [item, files])

  if (!item) return <div className="p-8">No existe el componente {lib}/{name}. <Link to="/book" className="underline">Volver</Link></div>
  const libInfo = librariesById.get(item.library)
  const width = VIEWPORTS.find((v) => v.key === vp)!.w
  const install = item.dependencies.length ? `pnpm add ${item.dependencies.join(' ')}` : null

  return (
    <div className="mx-auto max-w-7xl p-4 md:p-6">
      <Link to="/book" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Libro</Link>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{item.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{item.description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border px-2 py-0.5">{libInfo?.title ?? item.library}</span>
            {item.categories.map((c) => <span key={c} className="rounded-full border px-2 py-0.5">{CATEGORY_LABELS[c] ?? c}</span>)}
            <LicenseBadge kind={item.source.licenseKind} />
          </div>
        </div>
        <Link to="/canvas" search={{ add: item.id }} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
          <LayoutTemplate className="size-4" /> Agregar al canvas
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 rounded-xl border">
          <div className="flex flex-wrap items-center gap-1 border-b p-2">
            {VIEWPORTS.map((v) => (
              <button key={v.key} onClick={() => setVp(v.key)} className={cn('flex items-center gap-1 rounded-md px-2 py-1 text-xs hover:bg-accent', vp === v.key && 'bg-accent font-medium')}>
                <v.icon className="size-3.5" /> {v.label}
              </button>
            ))}
            {item.demo && (
              <div className="ml-2 flex rounded-md border p-0.5 text-xs">
                {(['demo', 'component'] as const).map((m) => (
                  <button key={m} onClick={() => { setMode(m); setKey((k) => k + 1) }} className={cn('rounded px-2 py-0.5', mode === m && 'bg-accent font-medium')}>
                    {m === 'demo' ? 'Demo' : 'Props'}
                  </button>
                ))}
              </div>
            )}
            <button onClick={() => { setKey((k) => k + 1); setError(null) }} className="ml-auto rounded-md p-1.5 hover:bg-accent" title="Recargar"><RotateCcw className="size-3.5" /></button>
          </div>
          <div className={cn('bg-[radial-gradient(circle,var(--border)_1px,transparent_1px)] [background-size:16px_16px] p-4', width && 'py-6')}>
            <div className={cn(width && 'mx-auto overflow-hidden rounded-[2rem] border-[10px] border-neutral-900 shadow-xl dark:border-neutral-700', width === 768 && 'rounded-2xl')} style={{ width: width ? width + 20 : undefined }}>
              <PreviewFrame key={`${key}-${mode}`} id={item.id} mode={mode} theme={theme} props={mode === 'component' ? props : undefined} width={width} height={width ? 700 : Math.max(item.preview.height, 420)} lazy={false} onError={setError} className="bg-background" />
            </div>
          </div>
          {error && <p className="border-t bg-red-500/5 p-2 font-mono text-xs text-red-600">{error}</p>}
        </div>
        <aside className="flex flex-col gap-4">
          <div className="rounded-xl border p-3">
            <h2 className="mb-3 text-sm font-semibold">Props</h2>
            {mode === 'demo' && item.demo ? (
              <p className="text-xs text-muted-foreground">Cambia a <b>Props</b> para editar las propiedades en vivo.</p>
            ) : (
              <PropsForm fields={item.props} value={props} onChange={setProps} />
            )}
          </div>
          <div className="rounded-xl border p-3 text-xs">
            <h2 className="mb-2 text-sm font-semibold">Licencia y fuente</h2>
            <p><b>{item.source.license}</b>{item.source.author ? ` · ${item.source.author}` : ''}</p>
            {item.source.attribution && <p className="mt-1 text-muted-foreground">{item.source.attribution}</p>}
            {libInfo?.notes && <p className="mt-1 text-muted-foreground">{libInfo.notes}</p>}
            <a href={item.source.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 underline">Ver original <ExternalLink className="size-3" /></a>
          </div>
        </aside>
      </div>

      <div className="mt-6">
        <div className="mb-2 flex flex-wrap items-center gap-1">
          {files.map((f) => (
            <button key={f} onClick={() => setTab(f)} className={cn('rounded-md px-3 py-1 font-mono text-xs hover:bg-accent', tab === f && 'bg-accent font-medium')}>{f}</button>
          ))}
        </div>
        {install && (
          <div className="mb-2 flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 font-mono text-xs">
            <span className="truncate">{install}</span>
            <CopyButton text={install} className="ml-auto" />
          </div>
        )}
        {sources[tab] != null && <CodeView code={sources[tab]!} lang={tab.endsWith('.css') ? 'css' : tab.endsWith('.json') ? 'json' : 'tsx'} />}
      </div>
    </div>
  )
}
