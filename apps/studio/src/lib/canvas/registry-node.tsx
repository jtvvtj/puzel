/**
 * Render de un item del registry dentro del canvas:
 * - carga perezosa (cada componente es su propio chunk; se cachea por id),
 * - Suspense con esqueleto y ErrorBoundary con mensaje legible,
 * - slots de Puck → children / props ReactNode,
 * - CSS aislado (items html-css) inyectado en el iframe,
 * - contenedor con alto para items "fill" (backgrounds/heros), igual que el exportador.
 */
import { Component, lazy, Suspense, type ComponentType, type ErrorInfo, type LazyExoticComponent, type ReactNode } from 'react'
import type { ManifestEntry } from '@puzel/registry/schema'
import { fillWrapperClass, INTERNAL_PROPS, resolveView, slotKeys } from '@puzel/exporter/registry-node'
import { loadComponent, loadDemo, loadSource } from '@/lib/registry-detail'
import { t } from '@/lib/idioma'
import { useFrameStyle } from './frame-context'

type AnyComponent = ComponentType<Record<string, unknown>>
const cache = new Map<string, LazyExoticComponent<AnyComponent>>()

function lazyFor(item: ManifestEntry, view: 'component' | 'demo'): LazyExoticComponent<AnyComponent> {
  const key = `${item.id}#${view}`
  let C = cache.get(key)
  if (!C) {
    C = lazy(async () => {
      if (view === 'demo') {
        const D = await loadDemo(item)
        if (!D) throw new Error(t('pantalla-lienzo-2.registry.sin_demo'))
        return { default: D as AnyComponent }
      }
      return { default: await loadComponent(item) }
    })
    cache.set(key, C)
  }
  return C
}

/** Precarga (al pasar el mouse por el panel, por ejemplo). */
export function preloadItem(item: ManifestEntry) {
  const view = resolveView(item, {})
  void (view === 'demo' ? loadDemo(item) : loadComponent(item)).catch(() => {})
}

class NodeBoundary extends Component<{ item: ManifestEntry; children: ReactNode; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn(`[canvas] ${this.props.item.id} falló al renderizar:`, error, info.componentStack)
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }
  render() {
    if (!this.state.error) return this.props.children
    const { item } = this.props
    return (
      <div role="alert" className="m-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 font-sans text-xs text-red-700 dark:text-red-300">
        <p className="font-semibold">{t('pantalla-lienzo-2.registry.no_renderizar', { titulo: item.title })}</p>
        <p className="mt-1 font-mono break-words opacity-80">{this.state.error.message}</p>
        <p className="mt-1 opacity-70">{t('pantalla-lienzo-2.registry.prueba')}</p>
      </div>
    )
  }
}

function Skeleton({ item }: { item: ManifestEntry }) {
  return (
    <div className="flex min-h-16 items-center justify-center gap-2 rounded-lg border border-dashed border-current/15 p-4 font-sans text-xs opacity-60">
      <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      {t('pantalla-lienzo-2.registry.cargando', { titulo: item.title })}
    </div>
  )
}

type SlotComponent = (props?: Record<string, unknown>) => ReactNode

export function RegistryNode({ item, props }: { item: ManifestEntry; props: Record<string, unknown> }) {
  const view = resolveView(item, props)
  const C = lazyFor(item, view)
  useFrameStyle(item.css ? `css:${item.id}` : null, item.css ? () => loadSource(item, item.css!) : null)

  let element: ReactNode
  if (view === 'demo') {
    element = <C />
  } else {
    const slots = new Set(slotKeys(item))
    const pass: Record<string, unknown> = {}
    let children: ReactNode = undefined
    for (const [k, v] of Object.entries(props)) {
      // solo props declaradas por el item (nada de dangerouslySetInnerHTML/on*/ref inyectados)
      if (INTERNAL_PROPS.has(k) || !Object.hasOwn(item.props, k)) continue
      if (slots.has(k)) {
        const Slot = v as SlotComponent
        const node = typeof Slot === 'function' ? <Slot minEmptyHeight={k === 'children' ? 48 : 32} /> : null
        if (k === 'children') children = node
        else pass[k] = node
        continue
      }
      pass[k] = v
    }
    element = children !== undefined ? <C {...pass}>{children}</C> : <C {...pass} />
  }

  const wrap = fillWrapperClass(item, props)
  const inner = (
    <NodeBoundary item={item} resetKey={JSON.stringify(props, (k, v) => (typeof v === 'function' || k === 'puck' ? undefined : v))}>
      <Suspense fallback={<Skeleton item={item} />}>{element}</Suspense>
    </NodeBoundary>
  )
  return wrap ? <div className={wrap}>{inner}</div> : inner
}
