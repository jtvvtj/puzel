import { useEffect, useRef, useState } from 'react'
import type { FromPreview, PreviewMode, ToPreview } from '@/preview/protocol'
import { previewUrl } from '@/preview/protocol'
import { PIEZAS } from '@/escritorio/origen'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'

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
  /** muestra un indicador de carga hasta que el componente avisa que renderizó */
  showLoader?: boolean
  /** vista decorativa (tarjetas de la grilla): sin foco, sin eventos de puntero y oculta para lectores de pantalla */
  decorative?: boolean
}

/** iframe aislado que renderiza un componente del registry. Props/tema se actualizan por postMessage sin recargar. */
export function PreviewFrame({
  id,
  mode = 'demo',
  theme = 'light',
  props,
  width = null,
  height = 320,
  lazy = true,
  className,
  onError,
  onRendered,
  title,
  showLoader = false,
  decorative = false,
}: Props) {
  const t = useT()
  const ref = useRef<HTMLIFrameElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(!lazy)
  const [rendered, setRendered] = useState(false)
  const [autoH, setAutoH] = useState<number>(typeof height === 'number' ? height : 240)
  const [src] = useState(() => previewUrl({ id, mode, theme, props }))
  const ready = useRef(false)
  // refs para que los handlers vean siempre los valores actuales sin re-suscribirse
  const latest = useRef({ theme, props, onError, onRendered })
  latest.current = { theme, props, onError, onRendered }

  useEffect(() => {
    if (!lazy || visible) return
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setVisible(true), { rootMargin: '300px' })
    if (wrap.current) io.observe(wrap.current)
    return () => io.disconnect()
  }, [lazy, visible])

  const send = (m: ToPreview) => ref.current?.contentWindow?.postMessage(m, PIEZAS)

  useEffect(() => {
    const onMsg = (e: MessageEvent<FromPreview>) => {
      if (e.source !== ref.current?.contentWindow || e.origin !== PIEZAS) return
      const m = e.data
      if (!m || typeof m !== 'object') return
      if (m.type === 'puzel:ready') {
        ready.current = true
        // el tema pudo cambiar mientras el iframe cargaba
        send({ type: 'puzel:theme', theme: latest.current.theme })
      } else if (m.type === 'puzel:error') {
        setRendered(true)
        latest.current.onError?.(m.message)
      } else if (m.type === 'puzel:rendered') {
        setRendered(true)
        latest.current.onRendered?.()
      } else if (m.type === 'puzel:size' && height === 'auto') setAutoH(Math.min(Math.max(m.height, 120), 1600))
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [height])

  useEffect(() => {
    if (ready.current) send({ type: 'puzel:theme', theme })
  }, [theme])
  useEffect(() => {
    if (ready.current && props) send({ type: 'puzel:props', props })
  }, [props])

  const h = height === 'auto' ? autoH : height
  return (
    <div
      ref={wrap}
      className={cn('relative mx-auto overflow-hidden transition-[width] duration-300 ease-out', decorative && 'pointer-events-none', className)}
      style={{ width: width ?? '100%', height: h, maxWidth: '100%' }}
      aria-hidden={decorative || undefined}
    >
      {visible ? (
        <iframe
          ref={ref}
          src={src}
          title={title ?? t('pantalla-piezas-2.vista_previa.titulo', { id })}
          className="block h-full w-full border-0 bg-transparent"
          loading={lazy ? 'lazy' : 'eager'}
          tabIndex={decorative ? -1 : undefined}
        />
      ) : (
        <div className="h-full w-full animate-pulse bg-muted/40" />
      )}
      {showLoader && visible && !rendered && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-background/40" role="status" aria-label={t('pantalla-piezas-2.vista_previa.cargando')}>
          <span className="size-5 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary" />
        </div>
      )}
    </div>
  )
}
