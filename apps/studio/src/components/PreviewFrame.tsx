import { useEffect, useRef, useState } from 'react'
import type { FromPreview, PreviewMode, ToPreview } from '@/preview/protocol'
import { previewUrl } from '@/preview/protocol'
import { cn } from '@/lib/cn'

type Props = {
  id: string
  mode?: PreviewMode
  theme?: 'light' | 'dark'
  props?: Record<string, unknown>
  /** ancho del viewport simulado en px (null = 100%) */
  width?: number | null
  height?: number | 'auto'
  /** montar solo al entrar en pantalla */
  lazy?: boolean
  className?: string
  onError?: (message: string) => void
  onRendered?: () => void
  title?: string
}

/** iframe aislado que renderiza un componente del registry. Props/tema se actualizan por postMessage sin recargar. */
export function PreviewFrame({ id, mode = 'demo', theme = 'light', props, width = null, height = 320, lazy = true, className, onError, onRendered, title }: Props) {
  const ref = useRef<HTMLIFrameElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(!lazy)
  const [autoH, setAutoH] = useState<number>(typeof height === 'number' ? height : 240)
  const [src] = useState(() => previewUrl({ id, mode, theme, props }))
  const ready = useRef(false)

  useEffect(() => {
    if (!lazy || visible) return
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setVisible(true), { rootMargin: '300px' })
    if (wrap.current) io.observe(wrap.current)
    return () => io.disconnect()
  }, [lazy, visible])

  const send = (m: ToPreview) => ref.current?.contentWindow?.postMessage(m, location.origin)

  useEffect(() => {
    const onMsg = (e: MessageEvent<FromPreview>) => {
      if (e.source !== ref.current?.contentWindow || e.origin !== location.origin) return
      const m = e.data
      if (m.type === 'tgh:ready') ready.current = true
      else if (m.type === 'tgh:error') onError?.(m.message)
      else if (m.type === 'tgh:rendered') onRendered?.()
      else if (m.type === 'tgh:size' && height === 'auto') setAutoH(Math.min(Math.max(m.height, 120), 1600))
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [height, onError, onRendered])

  useEffect(() => {
    if (ready.current) send({ type: 'tgh:theme', theme })
  }, [theme])
  useEffect(() => {
    if (ready.current && props) send({ type: 'tgh:props', props })
  }, [props])

  const h = height === 'auto' ? autoH : height
  return (
    <div ref={wrap} className={cn('relative mx-auto overflow-hidden transition-[width] duration-300', className)} style={{ width: width ?? '100%', height: h }}>
      {visible ? (
        <iframe ref={ref} src={src} title={title ?? id} className="block h-full w-full border-0 bg-transparent" loading="lazy" />
      ) : (
        <div className="h-full w-full animate-pulse bg-muted/40" />
      )}
    </div>
  )
}
