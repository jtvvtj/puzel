import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { useTheme } from '@/lib/theme'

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

export function CodeView({ code, lang = 'tsx', maxHeight = 560 }: { code: string; lang?: 'tsx' | 'css' | 'json' | 'bash'; maxHeight?: number }) {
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
    <div className="relative overflow-hidden rounded-lg border">
      <CopyButton text={code} className="absolute top-2 right-2 z-10" />
      <div className="overflow-auto text-[13px] [&_pre]:!bg-transparent [&_pre]:p-4" style={{ maxHeight }}>
        {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <pre className="p-4 font-mono">{code}</pre>}
      </div>
    </div>
  )
}

export function CopyButton({ text, className, label }: { text: string; className?: string; label?: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button
      className={'inline-flex items-center gap-1.5 rounded-md border bg-background/90 px-2 py-1 text-xs hover:bg-accent ' + (className ?? '')}
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setOk(true)
        setTimeout(() => setOk(false), 1200)
      }}
    >
      {ok ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {label ?? (ok ? 'Copiado' : 'Copiar')}
    </button>
  )
}
