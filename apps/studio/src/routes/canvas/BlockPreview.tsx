/**
 * Vista previa de los componentes en el panel «Bloques» del canvas.
 * - Cada componente del libro se muestra con su miniatura (la misma del libro) en vez de solo el nombre.
 * - Al dejar el cursor (o el foco) sobre una tarjeta, aparece al costado una vista EN VIVO del componente
 *   (un único iframe a la vez). Se esconde al empezar a arrastrar, al salir o con Escape.
 */
import { memo, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { GripVertical } from '@/components/icons'
import type { ManifestIndexEntry } from '@puzel/registry/schema'
import { PreviewFrame } from '@/components/PreviewFrame'
import { CategoryIcon } from '@/components/book/CategoryIcon'
import { catLabel, missingThumbs, thumbUrl } from '@/components/book/catalog'
import { useTheme } from '@/lib/theme'
import { useT } from '@/lib/idioma'
import { cn } from '@/lib/cn'

type Item = Pick<ManifestIndexEntry, 'id' | 'library' | 'name' | 'title' | 'status' | 'categories'>
type Hover = { item: Item; libTitle: string; rect: { top: number; right: number } } | null

/** Un solo componente en vivo a la vez, compartido por todas las tarjetas. */
const useHover = create<{ hover: Hover }>(() => ({ hover: null }))
const HOVER_DELAY = 280
let timer: ReturnType<typeof setTimeout> | undefined
const hide = () => {
  clearTimeout(timer)
  useHover.setState({ hover: null })
}

/** Miniaturas que resultaron ser una imagen lisa (el componente no muestra nada sin interacción). */
const blankThumbs = new Set<string>()

/** ¿La imagen es de un solo tono? Se mide en 24×12 px (misma origen: el canvas no queda bloqueado). */
function isBlank(img: HTMLImageElement): boolean {
  try {
    const c = document.createElement('canvas')
    c.width = 24
    c.height = 12
    const g = c.getContext('2d', { willReadFrequently: true })
    if (!g) return false
    g.drawImage(img, 0, 0, c.width, c.height)
    const px = g.getImageData(0, 0, c.width, c.height).data
    let lo = 255
    let hi = 0
    for (let i = 0; i < px.length; i += 4) {
      const l = (px[i]! * 299 + px[i + 1]! * 587 + px[i + 2]! * 114) / 1000
      lo = Math.min(lo, l)
      hi = Math.max(hi, l)
    }
    return hi - lo < 8
  } catch {
    return false
  }
}

/** Miniatura del libro; sin miniatura, si falla o si está en blanco, un ícono de su categoría. */
function Thumb({ item }: { item: Item }) {
  const t = useT()
  const url = thumbUrl(item)
  const [failed, setFailed] = useState(item.status !== 'ok' || missingThumbs.has(url))
  const [blank, setBlank] = useState(blankThumbs.has(url))
  if (failed || blank)
    return (
      <div className="puzel-dots grid h-full w-full place-items-center text-muted-foreground">
        <span className="flex flex-col items-center gap-1.5">
          <span className="grid size-9 place-items-center rounded-lg border bg-card shadow-xs">
            <CategoryIcon category={item.categories[0] ?? 'misc'} className="size-4" />
          </span>
          {blank && <span className="text-[10px]">{t('pantalla-lienzo.bloques.pasa_cursor')}</span>}
        </span>
      </div>
    )
  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => (missingThumbs.add(url), setFailed(true))}
      onLoad={(e) => {
        if (isBlank(e.currentTarget)) {
          blankThumbs.add(url)
          setBlank(true)
        }
      }}
      className="h-full w-full object-cover object-center dark:opacity-90"
    />
  )
}

/** Tarjeta de un componente del libro dentro del panel (Puck la envuelve para poder arrastrarla). */
export const BookBlockCard = memo(function BookBlockCard({ item, libTitle }: { item: Item; libTitle: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const show = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const r = ref.current?.getBoundingClientRect()
      if (r) useHover.setState({ hover: { item, libTitle, rect: { top: r.top, right: r.right } } })
    }, HOVER_DELAY)
  }
  return (
    <div
      ref={ref}
      data-block-card={item.id}
      className="group/block overflow-hidden rounded-lg border bg-card text-card-foreground shadow-xs transition-[border-color,box-shadow] hover:border-primary/50 hover:shadow-md"
      onPointerEnter={(e) => e.pointerType === 'mouse' && show()}
      onPointerLeave={hide}
      onPointerDown={hide}
      onFocus={show}
      onBlur={hide}
      onKeyDown={(e) => e.key === 'Escape' && hide()}
    >
      <div className="relative h-24 overflow-hidden border-b bg-muted/40">
        <Thumb item={item} />
        <span className="pointer-events-none absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-md bg-background/85 text-muted-foreground opacity-0 shadow-sm backdrop-blur transition-opacity group-hover/block:opacity-100">
          <GripVertical className="size-3.5" />
        </span>
      </div>
      <div className="px-2.5 py-1.5">
        <p className="truncate text-[13px] leading-5 font-medium">{item.title}</p>
        <p className="truncate text-[11px] text-muted-foreground">
          {libTitle} · {item.categories.slice(0, 2).map(catLabel).join(', ')}
        </p>
      </div>
    </div>
  )
})

/** Bloque base (Sección, Pila…): nombre + para qué sirve, para no tener que adivinar. */
export function PrimitiveBlockCard({ label, description }: { label: string; description?: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border bg-card px-2.5 py-2 shadow-xs transition-colors hover:border-primary/50">
      <GripVertical className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-[13px] leading-5 font-medium">{label}</p>
        {description && <p className="line-clamp-2 text-[11px] leading-4 text-muted-foreground">{description}</p>}
      </div>
    </div>
  )
}

const PANEL_W = 380
const PANEL_H = 260

/** Panel flotante con el componente en vivo, a la derecha de la tarjeta. Se monta una vez en el canvas. */
export function BlockHoverPreview() {
  const t = useT()
  const hover = useHover((s) => s.hover)
  const theme = useTheme((s) => s.theme)
  useEffect(() => {
    if (!hover) return
    // arrastrar, desplazar el panel o cambiar de ventana: fuera la vista
    const off = () => hide()
    window.addEventListener('dragstart', off, true)
    window.addEventListener('scroll', off, true)
    window.addEventListener('blur', off)
    return () => {
      window.removeEventListener('dragstart', off, true)
      window.removeEventListener('scroll', off, true)
      window.removeEventListener('blur', off)
    }
  }, [hover])
  useEffect(() => hide, [])
  if (!hover) return null
  const top = Math.max(8, Math.min(hover.rect.top - 8, window.innerHeight - PANEL_H - 70))
  const left = Math.min(hover.rect.right + 12, window.innerWidth - PANEL_W - 8)
  return createPortal(
    <div
      role="tooltip"
      className={cn('pointer-events-none fixed z-[70] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-2xl')}
      style={{ top, left, width: PANEL_W }}
    >
      <div className="relative bg-background" style={{ height: PANEL_H }}>
        <PreviewFrame key={hover.item.id} id={hover.item.id} theme={theme} height={PANEL_H} lazy={false} decorative showLoader />
      </div>
      <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{hover.item.title}</p>
          <p className="truncate text-xs text-muted-foreground">{hover.libTitle}</p>
        </div>
        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-enlace">{t('pantalla-lienzo.bloques.arrastra_lienzo')}</span>
      </div>
    </div>,
    document.body,
  )
}
