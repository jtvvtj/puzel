/**
 * Runtime de preview: corre DENTRO de un iframe, un componente por iframe.
 * Aísla CSS global/Tailwind de cada librería del resto del Studio.
 * URL: preview.html?id=<lib>/<name>&mode=demo|component&theme=light|dark&props=<json>
 */
import { PUZEL } from '@/escritorio/origen'
import '../styles/preview.css'
import { Component, StrictMode, useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { t as tr, useT } from '@/lib/idioma'
import { getItem, initialProps, loadComponent, loadDemo, loadSource, sanitizeProps } from '../lib/registry-detail'
import type { FromPreview, ToPreview, PreviewMode } from './protocol'
// modo playground (editor en vivo del libro): runtime aparte, cargado bajo demanda
import { lazy, Suspense } from 'react'
const PlaygroundRoot = lazy(() => import('./playground'))

// runtime react-native: Animated de react-native-web referencia el `global` de Node
;(globalThis as { global?: unknown }).global ??= globalThis

const params = new URLSearchParams(location.search)
const id = params.get('id') ?? ''
const mode = (params.get('mode') as PreviewMode) ?? 'demo'
// solo se carga el detalle de la librería del item (no el manifest completo)
const item = await getItem(id)

const post = (msg: FromPreview) => parent !== window && parent.postMessage(msg, PUZEL)
const setTheme = (t: string) => document.documentElement.classList.toggle('dark', t === 'dark')
setTheme(params.get('theme') ?? 'light')

window.addEventListener('error', (e) => post({ type: 'puzel:error', id, message: String(e.message || e.error) }))
window.addEventListener('unhandledrejection', (e) => post({ type: 'puzel:error', id, message: String(e.reason?.message ?? e.reason) }))

class Boundary extends Component<{ children: ReactNode; resetKey: number }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error) {
    post({ type: 'puzel:error', id, message: error.message })
  }
  componentDidUpdate(prev: { resetKey: number }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }
  render() {
    if (this.state.error)
      return (
        <div className="m-4 rounded-md border border-red-500/40 bg-red-500/10 p-3 font-mono text-xs text-red-600 dark:text-red-400">
          <b>{tr('catalogo-inicio.preview.error_renderizar', { id })}</b>
          <pre className="mt-1 whitespace-pre-wrap">{this.state.error.message}</pre>
        </div>
      )
    return this.props.children
  }
}

function useIsolatedCss() {
  useEffect(() => {
    if (!item?.css) return
    let el: HTMLStyleElement | null = null
    loadSource(item, item.css).then((css) => {
      el = document.createElement('style')
      el.dataset.puzel = item.id
      el.textContent = css
      document.head.appendChild(el)
    })
    return () => el?.remove()
  }, [])
}

function Preview() {
  const t = useT()
  const [C, setC] = useState<ComponentType<Record<string, unknown>> | null>(null)
  const [props, setProps] = useState<Record<string, unknown>>(() => {
    const fromUrl = params.get('props')
    if (!item) return {}
    let parsed: unknown = {}
    try {
      parsed = fromUrl ? JSON.parse(fromUrl) : {}
    } catch {}
    return { ...initialProps(item), ...sanitizeProps(item, parsed) }
  })
  const [resetKey, setResetKey] = useState(0)
  const [loadError, setLoadError] = useState<string | null>(null)
  useIsolatedCss()

  useEffect(() => {
    if (!item) return
    const load = async () => {
      const demo = mode === 'demo' ? await loadDemo(item) : null
      const comp = demo ?? (await loadComponent(item))
      setC(() => comp as ComponentType<Record<string, unknown>>)
    }
    load().catch((e) => {
      const message = String(e?.message ?? e)
      setLoadError(message)
      post({ type: 'puzel:error', id, message })
    })
    const onMsg = (e: MessageEvent<ToPreview>) => {
      if (e.origin !== PUZEL || e.source !== window.parent) return
      const m = e.data
      if (!m || typeof m !== 'object') return
      if (m.type === 'puzel:props') setProps({ ...initialProps(item), ...sanitizeProps(item, m.props) }), setResetKey((k) => k + 1)
      else if (m.type === 'puzel:theme') setTheme(m.theme)
      else if (m.type === 'puzel:remount') setResetKey((k) => k + 1)
    }
    window.addEventListener('message', onMsg)
    post({ type: 'puzel:ready', id })
    return () => window.removeEventListener('message', onMsg)
  }, [])

  useEffect(() => {
    if (!C) return
    post({ type: 'puzel:rendered', id })
    const ro = new ResizeObserver(() => post({ type: 'puzel:size', id, height: document.documentElement.scrollHeight }))
    ro.observe(document.body)
    return () => ro.disconnect()
  }, [C])

  if (!item) return <div className="p-4 font-mono text-sm">{t('catalogo-inicio.preview.no_encontrado', { id })}</div>
  // sin esto un import roto (p. ej. un export que no existe) deja el preview en «cargando…» para siempre
  if (loadError)
    return (
      <div className="m-4 rounded-md border border-red-500/40 bg-red-500/10 p-3 font-mono text-xs text-red-600 dark:text-red-400">
        <b>{t('catalogo-inicio.preview.error_renderizar', { id })}</b>
        <pre className="mt-1 whitespace-pre-wrap">{loadError}</pre>
      </div>
    )
  if (!C) return <div className="grid h-full place-items-center text-xs text-muted-foreground">{t('catalogo-inicio.preview.cargando')}</div>

  const layout = item.preview.layout
  const { children, ...rest } = props
  const rendered = mode === 'demo' && item.demo ? <C /> : <C {...rest}>{children as ReactNode}</C>
  // runtime react-native (vía react-native-web, alias en vite.config): contenedor columna con ancho de teléfono
  const node =
    item.runtime === 'react-native' ? (
      <div
        data-runtime="react-native"
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', width: '100%', ...(layout === 'fill' ? { height: '100%' } : { maxWidth: 420 }) }}
      >
        {rendered}
      </div>
    ) : (
      rendered
    )
  return (
    <Boundary resetKey={resetKey}>
      <div
        key={resetKey}
        className={
          layout === 'fill'
            ? 'relative h-full w-full overflow-hidden'
            : layout === 'padded'
              ? 'min-h-full w-full p-6'
              : 'flex min-h-full w-full items-center justify-center p-6'
        }
        style={item.preview.background ? { background: item.preview.background } : undefined}
      >
        {node}
      </div>
    </Boundary>
  )
}

const container = document.getElementById('root')! as HTMLElement & { __root?: ReturnType<typeof createRoot> }
container.__root ??= createRoot(container)
container.__root.render(
  <StrictMode>
    {mode === 'playground' ? (
      <Suspense fallback={null}>
        <PlaygroundRoot />
      </Suspense>
    ) : (
      <Preview />
    )}
  </StrictMode>,
)
