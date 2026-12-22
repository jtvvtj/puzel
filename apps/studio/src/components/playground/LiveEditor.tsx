/**
 * Editor en vivo (modo Playground) del detalle de un componente.
 * CodeMirror 6 → sucrase en un Web Worker → iframe preview.html?mode=playground (mensaje `puzel:code`).
 * Se carga con React.lazy para no sumar CodeMirror al bundle del libro.
 */
import { PIEZAS } from '@/escritorio/origen'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import CodeMirror, { EditorView, type ReactCodeMirrorRef } from '@uiw/react-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { AlertTriangle, CheckCircle2, Loader2, Play, RotateCcw } from '@/components/icons'
import type { ManifestEntry } from '@puzel/registry/schema'
import { loadSource } from '@/lib/registry-detail'
import { useTheme } from '@/lib/theme'
import { previewUrl, type FromPreview, type ToPreview } from '@/preview/protocol'
import { cn } from '@/lib/cn'
import { t as tr, useT } from '@/lib/idioma'
import { Button } from '../ui'
import { CopyButton } from '../CodeView'

type Status = { kind: 'idle' | 'compiling' | 'ok' } | { kind: 'error'; message: string; file?: string; line?: number }
type WorkerOut = { id: number; ok: true; files: Record<string, string> } | { id: number; ok: false; file: string; message: string; line?: number; column?: number }

const editorTheme = EditorView.theme({
  '&': { fontSize: '13px', height: '100%' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.6' },
  '.cm-gutters': { backgroundColor: 'transparent', borderRight: '1px solid var(--border)' },
  '&.cm-focused': { outline: 'none' },
})

export default function LiveEditor({ item, theme: previewTheme }: { item: ManifestEntry; theme?: 'light' | 'dark' }) {
  const t = useT()
  const appTheme = useTheme((t) => t.theme)
  const theme = previewTheme ?? appTheme
  const editable = useMemo(() => [...(item.demo ? [item.demo] : []), ...item.files.filter((f) => /\.(tsx|ts|jsx|js)$/.test(f))], [item])
  const entry = item.demo ?? item.files[0]!
  const [originals, setOriginals] = useState<Record<string, string> | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [active, setActive] = useState(editable[0]!)
  const [auto, setAuto] = useState(true)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [frameKey, setFrameKey] = useState(0)
  const iframe = useRef<HTMLIFrameElement>(null)
  const cm = useRef<ReactCodeMirrorRef>(null)
  const worker = useRef<Worker | null>(null)
  const seq = useRef(0)
  const lastCompiled = useRef<Record<string, string> | null>(null)
  const ready = useRef(false)

  useEffect(() => {
    let alive = true
    Promise.all(editable.map(async (f) => [f, await loadSource(item, f)] as const)).then((e) => {
      if (!alive) return
      const o = Object.fromEntries(e)
      setOriginals(o)
      setDrafts(o)
    })
    return () => {
      alive = false
    }
  }, [item, editable])

  const send = (m: ToPreview) => iframe.current?.contentWindow?.postMessage(m, PIEZAS)

  useEffect(() => {
    const w = new Worker(new URL('./compile.worker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    w.onmessage = (e: MessageEvent<WorkerOut>) => {
      const m = e.data
      if (m.id !== seq.current) return
      if (!m.ok) {
        setStatus({ kind: 'error', message: m.message, file: m.file, line: m.line })
        return
      }
      lastCompiled.current = m.files
      if (ready.current) send({ type: 'puzel:code', files: m.files, entry })
    }
    w.onerror = (e) => setStatus({ kind: 'error', message: tr('pantalla-shell.editor.compilador_fallo', { mensaje: e.message }) })
    return () => w.terminate()
  }, [entry])

  const compile = useCallback(
    (files: Record<string, string>) => {
      if (!worker.current) return
      setStatus({ kind: 'compiling' })
      worker.current.postMessage({ id: ++seq.current, files })
    },
    [],
  )

  // recompilar con debounce al escribir
  useEffect(() => {
    if (!originals || !auto) return
    const t = setTimeout(() => compile(drafts), 350)
    return () => clearTimeout(t)
  }, [drafts, auto, originals, compile])

  // mensajes del iframe
  useEffect(() => {
    const onMsg = (e: MessageEvent<FromPreview>) => {
      if (e.source !== iframe.current?.contentWindow || e.origin !== PIEZAS) return
      const m = e.data
      if (m.type === 'puzel:ready') {
        ready.current = true
        send({ type: 'puzel:theme', theme })
        if (lastCompiled.current) send({ type: 'puzel:code', files: lastCompiled.current, entry })
      } else if (m.type === 'puzel:rendered') setStatus({ kind: 'ok' })
      else if (m.type === 'puzel:error') setStatus({ kind: 'error', message: m.message })
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry])

  useEffect(() => {
    if (ready.current) send({ type: 'puzel:theme', theme })
  }, [theme])

  const src = useMemo(() => previewUrl({ id: item.id, mode: 'playground', theme }), [item.id, frameKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = originals ? editable.some((f) => drafts[f] !== originals[f]) : false

  const jumpTo = (line?: number) => {
    const view = cm.current?.view
    if (!view || !line) return
    const l = view.state.doc.line(Math.min(Math.max(line, 1), view.state.doc.lines))
    view.dispatch({ selection: { anchor: l.from }, scrollIntoView: true })
    view.focus()
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <div role="tablist" aria-label={t('pantalla-shell.editor.archivo_a_editar')} className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {editable.map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={f === active}
              onClick={() => setActive(f)}
              className={cn(
                'shrink-0 rounded-md px-2.5 py-1 font-mono text-xs transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                f === active ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground',
              )}
            >
              {f}
              {originals && drafts[f] !== originals[f] && <span className="ml-1 text-enlace" aria-label={t('pantalla-shell.editor.modificado')}>●</span>}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <input type="checkbox" className="puzel-check" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> {t('pantalla-shell.editor.auto')}
        </label>
        {!auto && (
          <Button size="xs" variant="primary" onClick={() => compile(drafts)}>
            <Play /> {t('pantalla-shell.editor.ejecutar')}
          </Button>
        )}
        <Button
          size="xs"
          disabled={!dirty}
          onClick={() => {
            if (originals) setDrafts(originals)
            lastCompiled.current = null
            setFrameKey((k) => k + 1)
            ready.current = false
          }}
        >
          <RotateCcw /> {t('pantalla-shell.editor.restablecer')}
        </Button>
        <CopyButton text={drafts[active] ?? ''} />
      </div>

      <div className="grid min-h-0 lg:grid-cols-2">
        <div className="h-[420px] min-w-0 overflow-hidden border-b lg:h-[560px] lg:border-r lg:border-b-0">
          {originals ? (
            <CodeMirror
              ref={cm}
              value={drafts[active] ?? ''}
              height="100%"
              theme={appTheme}
              extensions={[javascript({ jsx: true, typescript: /\.tsx?$/.test(active) }), editorTheme, EditorView.lineWrapping]}
              onChange={(v) => setDrafts((d) => ({ ...d, [active]: v }))}
              basicSetup={{ foldGutter: false, highlightActiveLineGutter: true }}
              aria-label={t('pantalla-shell.editor.editor_de', { archivo: active })}
              className="h-full"
            />
          ) : (
            <div className="grid h-full place-items-center text-sm text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="puzel-dots relative h-[420px] lg:h-[560px]">
            <iframe key={frameKey} ref={iframe} src={src} title={t('pantalla-shell.editor.playground_de', { titulo: item.title })} className="block h-full w-full border-0 bg-background" />
          </div>
        </div>
      </div>

      <div
        role="status"
        aria-live="polite"
        className={cn(
          'flex items-start gap-2 border-t px-3 py-2 text-xs',
          status.kind === 'error' ? 'bg-destructive/5 text-destructive' : 'text-muted-foreground',
        )}
      >
        {status.kind === 'compiling' && (
          <>
            <Loader2 className="size-3.5 animate-spin" /> {t('pantalla-shell.editor.compilando')}
          </>
        )}
        {status.kind === 'ok' && (
          <>
            <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" /> {dirty ? t('pantalla-shell.editor.renderizado_cambios') : t('pantalla-shell.editor.renderizado_edita')}
          </>
        )}
        {status.kind === 'idle' && t('pantalla-shell.editor.preparando')}
        {status.kind === 'error' && (
          <>
            <AlertTriangle className="mt-px size-3.5 shrink-0" />
            <span className="min-w-0 flex-1 font-mono break-words whitespace-pre-wrap">
              {status.file && <b>{status.file}: </b>}
              {status.message}
            </span>
            {status.line && status.file === active && (
              <button type="button" className="shrink-0 font-medium underline" onClick={() => jumpTo(status.line)}>
                {t('pantalla-shell.editor.ir_a_linea', { linea: status.line })}
              </button>
            )}
          </>
        )}
        <span className="ml-auto hidden shrink-0 md:inline">{t('pantalla-shell.editor.tailwind_aviso')}</span>
      </div>
    </div>
  )
}
