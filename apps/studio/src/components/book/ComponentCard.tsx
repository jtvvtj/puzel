/**
 * Tarjeta de la grilla del libro.
 * - Muestra el thumbnail estático (public/thumbs/<lib>/<name>.webp); si no existe, un placeholder.
 * - Monta el iframe EN VIVO solo con hover/focus (y en táctil con el primer toque); a lo sumo una
 *   tarjeta en vivo a la vez, así 1500 tarjetas no crean 1500 iframes.
 * - Patrón "stretched link": el título es el enlace y cubre la tarjeta; los botones van por encima.
 */
import { memo, useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { BookmarkPlus, Heart, Radio } from '@/components/icons'
import { create } from 'zustand'
import type { ManifestIndexEntry as ManifestEntry } from '@puzel/registry/schema'
import { toggleFavorite, useIsFavorite } from '@/lib/collections'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/cn'
import { PreviewFrame } from '../PreviewFrame'
import { LicenseBadge } from '../LicenseBadge'
import { Highlight, toast } from '../ui'
import { catLabel, libTitle, missingThumbs, realId, sinFoto, thumbUrl } from './catalog'
import { CategoryIcon } from './CategoryIcon'
import { openSaveDialog } from './overlays'
import { useT } from '@/lib/idioma'

/** Solo una tarjeta en vivo a la vez. */
const useLive = create<{ id: string | null }>(() => ({ id: null }))

export const CARD_THUMB_H = 184
export const CARD_META_H = 76
export const CARD_H = CARD_THUMB_H + CARD_META_H

type Props = {
  item: ManifestEntry
  terms?: string[]
  /** índice en la grilla (navegación con flechas) */
  index?: number
  className?: string
  /** acción extra (p. ej. "Quitar de la colección") */
  extra?: React.ReactNode
}

export const ComponentCard = memo(function ComponentCard({ item, terms, index, className, extra }: Props) {
  const tr = useT()
  const id = realId(item.id)
  const theme = useTheme((t) => t.theme)
  const live = useLive((s) => s.id === item.id)
  const fav = useIsFavorite(id)
  const [rendered, setRendered] = useState(false)
  const hoverTimer = useRef<number | undefined>(undefined)
  const touch = useRef(false)

  useEffect(() => {
    if (!live) setRendered(false)
  }, [live])
  useEffect(
    () => () => {
      window.clearTimeout(hoverTimer.current)
      if (useLive.getState().id === item.id) useLive.setState({ id: null })
    },
    [item.id],
  )

  const activate = () => useLive.setState({ id: item.id })
  const deactivate = () => {
    window.clearTimeout(hoverTimer.current)
    if (useLive.getState().id === item.id) useLive.setState({ id: null })
  }

  return (
    <article
      data-card-index={index}
      className={cn(
        'group/card relative flex flex-col rounded-2xl border bg-card text-card-foreground shadow-xs transition-[box-shadow,border-color,transform] duration-200',
        'hover:border-foreground/15 hover:shadow-[0_8px_30px_-12px_rgb(0_0_0/0.25)] focus-within:border-foreground/20',
        'has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-background',
        className,
      )}
      style={{ height: CARD_H }}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return
        window.clearTimeout(hoverTimer.current)
        hoverTimer.current = window.setTimeout(activate, 140)
      }}
      onPointerLeave={(e) => e.pointerType === 'mouse' && deactivate()}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && deactivate()}
    >
      <div className="relative overflow-hidden rounded-t-2xl border-b bg-muted/40" style={{ height: CARD_THUMB_H }}>
        <Thumb item={item} theme={theme} priority={index !== undefined && index < PRIORITY_THUMBS} />
        {live && (
          <div className={cn('absolute inset-0 bg-background transition-opacity duration-300', rendered ? 'opacity-100' : 'opacity-0')}>
            <PreviewFrame id={id} theme={theme} height={CARD_THUMB_H} lazy={false} decorative onRendered={() => setRendered(true)} onError={() => setRendered(true)} />
          </div>
        )}
        {live && (
          <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-background/85 px-2 py-0.5 text-[10px] font-medium text-foreground shadow-sm backdrop-blur">
            <Radio className={cn('size-3', rendered ? 'text-emerald-500' : 'animate-pulse text-muted-foreground')} />
            {rendered ? tr('piezas.tarjeta.en_vivo') : tr('piezas.comun.cargando')}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 items-start gap-2 px-3.5 pt-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm leading-5 font-medium">
            <Link
              to="/book/$lib/$name"
              params={{ lib: item.library, name: item.name }}
              className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-['']"
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && activate()}
              onPointerDown={(e) => (touch.current = e.pointerType === 'touch')}
              onClick={(e) => {
                // táctil: el primer toque muestra la vista en vivo, el segundo abre el detalle
                if (touch.current && useLive.getState().id !== item.id) {
                  e.preventDefault()
                  activate()
                }
              }}
            >
              <Highlight text={item.title} terms={terms} />
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            <Highlight text={libTitle(item.library)} terms={terms} />
            <span aria-hidden> · </span>
            {item.categories.slice(0, 2).map(catLabel).join(', ')}
          </p>
        </div>
        <LicenseBadge kind={item.source.licenseKind} className="mt-0.5" />
      </div>

      <div
        className={cn(
          'absolute top-2 right-2 z-10 flex gap-1 transition-opacity duration-150',
          'opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:group-focus-within/card:opacity-100',
          fav && '[@media(hover:hover)]:opacity-100',
        )}
      >
        {extra}
        <CardButton label={tr('piezas.guardar.titulo')} onClick={() => openSaveDialog([id])}>
          <BookmarkPlus />
        </CardButton>
        <CardButton
          label={fav ? tr('piezas.tarjeta.quitar_favoritos') : tr('piezas.tarjeta.agregar_favoritos')}
          pressed={fav}
          onClick={async () => {
            const on = await toggleFavorite(id)
            toast(on ? tr('piezas.tarjeta.toast_agregado', { titulo: item.title }) : tr('piezas.tarjeta.toast_quitado', { titulo: item.title }))
          }}
        >
          <Heart className={cn(fav && 'fill-rose-500 text-rose-500')} />
        </CardButton>
      </div>
    </article>
  )
})

export function CardButton({ label, onClick, children, pressed }: { label: string; onClick: () => void; children: React.ReactNode; pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className="grid size-8 place-items-center rounded-lg border bg-background/90 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&_svg]:size-4"
    >
      {children}
    </button>
  )
}

/**
 * Thumbnail con respaldo a placeholder. Solo se pide el PNG si el smoke test ya pasó (`status: ok`):
 * los `untested` todavía no tienen captura y pedirla sería un 404 por tarjeta. El smoke solo
 * captura la variante clara, así que en oscuro se usa la misma (atenuada).
 */
/** Las primeras tarjetas de la grilla (arriba del pliegue) cargan su miniatura sin lazy y con prioridad: son el LCP. */
const PRIORITY_THUMBS = 8

function Thumb({ item, theme, priority = false }: { item: ManifestEntry; theme: 'light' | 'dark'; priority?: boolean }) {
  const candidates = (item.status === 'ok' ? [thumbUrl(item)] : []).filter((u) => !missingThumbs.has(u))
  const [k, setK] = useState(0)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    setK(0)
    setLoaded(false)
  }, [theme, item.id])
  const src = candidates[k]
  return (
    <>
      {/* al cargar la imagen se quita: en oscuro la miniatura va al 90 % y el placeholder se transparentaba */}
      {!loaded && <ThumbFallback item={item} loading={!!src} />}
      {src && (
        <img
          key={src}
          src={src}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => {
            missingThumbs.add(src)
            setK((x) => x + 1)
          }}
          className={cn(
            'absolute inset-0 h-full w-full object-cover object-center',
            // sin fundido en las prioritarias: el LCP cuenta recién cuando la imagen es visible
            !priority && 'transition-opacity duration-300',
            loaded || priority ? 'opacity-100' : 'opacity-0',
            theme === 'dark' && !src.endsWith('-dark.webp') && 'opacity-90',
          )}
        />
      )}
    </>
  )
}

function ThumbFallback({ item, loading }: { item: ManifestEntry; loading: boolean }) {
  const t = useT()
  return (
    <div className="puzel-dots absolute inset-0 grid place-items-center">
      <div className={cn('flex flex-col items-center gap-2 text-muted-foreground', loading && 'animate-pulse')}>
        <span className="grid size-11 place-items-center rounded-xl border bg-card shadow-xs">
          <CategoryIcon category={item.categories[0] ?? 'misc'} className="size-5" />
        </span>
        {!loading && sinFoto.has(realId(item.id)) && <span className="px-6 text-center text-xs text-pretty">{t('piezas.tarjeta.pieza_base')}</span>}
        {!loading && !sinFoto.has(realId(item.id)) && (
          <span className="text-[11px]">
            <span className="[@media(hover:none)]:hidden">{t('piezas.tarjeta.vista_hover')}</span>
            <span className="[@media(hover:hover)]:hidden">{t('piezas.tarjeta.toca_en_vivo')}</span>
          </span>
        )}
      </div>
    </div>
  )
}
