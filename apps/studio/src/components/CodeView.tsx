import { useEffect, useState } from 'react'
import { Check, Copy, Download, FileCode2 } from '@/components/icons'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'

type Lang = 'tsx' | 'css' | 'json' | 'bash'

let highlighterP: Promise<import('shiki').HighlighterCore> | null = null
async function getHighlighter() {
  highlighterP ??= (async () => {
    const { createHighlighterCore } = await import('shiki/core')
    const { createJavaScriptRegexEngine } = await import('shiki/engine/javascript')
    return createHighlighterCore({
      themes: [import('shiki/themes/github-light.mjs'), import('shiki/themes/github-dark.mjs')],
      langs: [import('shiki/langs/tsx.mjs'), import('shiki/langs/css.mjs'), import('shiki/langs/json.mjs'), import('shiki/langs/bash.mjs')],
      engine: createJavaScriptRegexEngine(),
    })
  })()
  return highlighterP
}

export const langFor = (file: string): Lang => (file.endsWith('.css') ? 'css' : file.endsWith('.json') ? 'json' : file.endsWith('.sh') ? 'bash' : 'tsx')

export function CodeView({ code, lang = 'tsx', maxHeight = 560, className, bare }: { code: string; lang?: Lang; maxHeight?: number; className?: string; bare?: boolean }) {
  const tr = useT()
  const theme = useTheme((t) => t.theme)
  const [html, setHtml] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    getHighlighter().then((h) => alive && setHtml(h.codeToHtml(code, { lang, theme: theme === 'dark' ? 'github-dark' : 'github-light' })))
    return () => {
      alive = false
    }
  }, [code, lang, theme])
  return (
    <div className={cn('relative overflow-hidden', !bare && 'rounded-xl border bg-card', className)}>
      {!bare && <CopyButton text={code} className="absolute top-2 right-2 z-10" />}
      <div
        tabIndex={0}
        role="region"
        aria-label={tr('pantalla-piezas-2.codigo.codigo_fuente')}
        className="puzel-code overflow-auto text-[13px] leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&_pre]:!bg-transparent [&_pre]:p-4"
        style={{ maxHeight }}
      >
        {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <pre className="p-4 font-mono">{code}</pre>}
      </div>
    </div>
  )
}

/** Visor de varios archivos: selector + copiar/descargar + código resaltado. */
export function CodeBrowser({ files, sources, initial, maxHeight = 600 }: { files: string[]; sources: Record<string, string>; initial?: string; maxHeight?: number }) {
  const tr = useT()
  const [active, setActive] = useState(initial ?? files[0] ?? '')
  useEffect(() => setActive(initial ?? files[0] ?? ''), [files, initial])
  const code = sources[active]
  const lines = code ? code.split('\n').length : 0
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <div role="tablist" aria-label={tr('pantalla-piezas-2.codigo.archivos')} className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {files.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={f === active}
              onClick={() => setActive(f)}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-xs transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                f === active ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground',
              )}
            >
              <FileCode2 className="size-3.5" />
              {f}
            </button>
          ))}
        </div>
        {code != null && <span className="hidden text-xs text-muted-foreground tabular-nums sm:inline">{tr('pantalla-piezas-2.codigo.lineas', { n: lines })}</span>}
        {code != null && (
          <button
            type="button"
            onClick={() => {
              const url = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }))
              const a = document.createElement('a')
              a.href = url
              a.download = active
              a.click()
              setTimeout(() => URL.revokeObjectURL(url), 1000)
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border bg-background px-2 text-xs hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label={tr('pantalla-piezas-2.codigo.descargar_archivo', { archivo: active })}
          >
            <Download className="size-3.5" />
            <span className="hidden sm:inline">{tr('pantalla-piezas-2.codigo.descargar')}</span>
          </button>
        )}
        {code != null && <CopyButton text={code} className="h-7" />}
      </div>
      {code != null ? (
        <CodeView code={code} lang={langFor(active)} maxHeight={maxHeight} bare />
      ) : (
        <div className="space-y-2 p-4" aria-busy>
          {Array.from({ length: 8 }, (_, k) => (
            <div key={k} className="h-3 animate-pulse rounded bg-muted" style={{ width: `${40 + ((k * 37) % 50)}%` }} />
          ))}
        </div>
      )}
    </div>
  )
}

export function CopyButton({ text, className, label }: { text: string; className?: string; label?: string }) {
  const tr = useT()
  const [ok, setOk] = useState(false)
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border bg-background/90 px-2 py-1 text-xs backdrop-blur transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        className,
      )}
      aria-label={label ?? tr('pantalla-piezas-2.codigo.copiar_portapapeles')}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setOk(true)
          setTimeout(() => setOk(false), 1400)
        } catch {}
      }}
    >
      {ok ? <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="size-3.5" />}
      <span aria-live="polite">{label ?? (ok ? tr('pantalla-piezas-2.codigo.copiado') : tr('pantalla-piezas-2.codigo.copiar'))}</span>
    </button>
  )
}
