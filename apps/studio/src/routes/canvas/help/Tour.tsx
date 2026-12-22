/**
 * Tour sobre la pantalla real del canvas: oscurece todo menos la parte que explica (un «foco» que viaja de una zona a
 * otra) y muestra una tarjeta con el paso. Las zonas se buscan por selector; si alguna no está (panel cerrado, pantalla
 * angosta) ese paso se muestra centrado sin foco. Teclado: →/Enter siguiente · ← anterior · Esc salir.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ChevronLeft, X } from '@/components/icons'
import { cn } from '@/lib/cn'
import { t as tr, useT } from '@/lib/idioma'

type Step = { sel: string; title: string; text: string }

/** Paradas del modo libre (el que se abre por defecto). */
export const FREE_TOUR_STEPS = (): Step[] => [
  { sel: "[data-tour='free-add']", title: tr('pantalla-lienzo.comun.agregar'), text: tr('pantalla-lienzo.tour.paso_agregar_d') },
  { sel: "[data-free-board]", title: tr('pantalla-lienzo.tour.paso_mesa_t'), text: tr('pantalla-lienzo.tour.paso_mesa_d') },
  { sel: "[data-testid='free-tidy']", title: tr('pantalla-lienzo.libre.ordenar'), text: tr('pantalla-lienzo.tour.paso_ordenar_d') },
  { sel: "[data-testid='free-convert']", title: tr('pantalla-lienzo.comun.convertir_pagina'), text: tr('pantalla-lienzo.tour.paso_convertir_d') },
  { sel: "aside[aria-label='Propiedades']", title: tr('pantalla-lienzo.tour.paso_propiedades_t'), text: tr('pantalla-lienzo.tour.paso_propiedades_d') },
  { sel: "[data-tour='export']", title: tr('pantalla-lienzo.tour.paso_codigo_t'), text: tr('pantalla-lienzo.tour.paso_codigo_d') },
  { sel: "[data-testid='canvas-help']", title: tr('pantalla-lienzo.tour.paso_ayuda_t'), text: tr('pantalla-lienzo.tour.paso_ayuda_d') },
]

/** Paradas según el modo que está abierto. */
export const tourSteps = (): Step[] => (document.querySelector('[data-mode="free"]') ? FREE_TOUR_STEPS() : TOUR_STEPS())

export const TOUR_STEPS = (): Step[] => [
  { sel: "[class*='_PuckLayout-nav_']", title: tr('pantalla-lienzo.tour.paso_bloques_t'), text: tr('pantalla-lienzo.tour.paso_bloques_d') },
  { sel: "[data-tour='search']", title: tr('pantalla-lienzo.tour.paso_buscar_t'), text: tr('pantalla-lienzo.tour.paso_buscar_d') },
  { sel: "[data-tour='primitives']", title: tr('pantalla-lienzo.tour.paso_base_t'), text: tr('pantalla-lienzo.tour.paso_base_d') },
  { sel: "[data-tour='book']", title: tr('pantalla-lienzo.tour.paso_libro_t'), text: tr('pantalla-lienzo.tour.paso_libro_d') },
  { sel: "[class*='_PuckCanvas-root_']", title: tr('pantalla-lienzo.tour.paso_lienzo_t'), text: tr('pantalla-lienzo.tour.paso_lienzo_d') },
  { sel: "[class*='_ViewportControls-actionsInner_']", title: tr('pantalla-lienzo.tour.paso_tamanos_t'), text: tr('pantalla-lienzo.tour.paso_tamanos_d') },
  { sel: "[class*='_SidebarSection_']", title: tr('pantalla-lienzo.tour.paso_propiedades_t'), text: tr('pantalla-lienzo.tour.paso_propiedades2_d') },
  { sel: "[data-tour='file']", title: tr('pantalla-lienzo.tour.paso_proyectos_t'), text: tr('pantalla-lienzo.tour.paso_proyectos_d') },
  { sel: "[data-tour='templates']", title: tr('pantalla-lienzo.header.plantillas'), text: tr('pantalla-lienzo.tour.paso_plantillas_d') },
  { sel: "[data-tour='export']", title: tr('pantalla-lienzo.tour.paso_codigo_t'), text: tr('pantalla-lienzo.tour.paso_codigo_d') },
  { sel: "[data-testid='canvas-help']", title: tr('pantalla-lienzo.tour.paso_ayuda_t'), text: tr('pantalla-lienzo.tour.paso_ayuda_d') },
]

type Rect = { x: number; y: number; w: number; h: number }
const PAD = 8
const CARD_W = 340

function rectOf(sel: string): Rect | null {
  const el = document.querySelector(sel)
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.width < 4 || r.height < 4) return null
  return { x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 }
}

/** Tarjeta al lado con más espacio: derecha, izquierda, abajo o arriba; siempre dentro de la ventana. */
function place(r: Rect | null, cardH: number) {
  const W = window.innerWidth
  const H = window.innerHeight
  if (!r) return { left: W / 2 - CARD_W / 2, top: H / 2 - cardH / 2 }
  const clampY = (y: number) => Math.max(12, Math.min(H - cardH - 12, y))
  const clampX = (x: number) => Math.max(12, Math.min(W - CARD_W - 12, x))
  if (r.x + r.w + 16 + CARD_W < W) return { left: r.x + r.w + 16, top: clampY(r.y) }
  if (r.x - 16 - CARD_W > 0) return { left: r.x - 16 - CARD_W, top: clampY(r.y) }
  if (r.y + r.h + 16 + cardH < H) return { left: clampX(r.x + r.w / 2 - CARD_W / 2), top: r.y + r.h + 16 }
  return { left: clampX(r.x + r.w / 2 - CARD_W / 2), top: clampY(r.y - 16 - cardH) }
}

export default function Tour({ onClose, onVideo }: { onClose: () => void; onVideo: () => void }) {
  const t = useT()
  const [STEPS] = useState(tourSteps)
  const [k, setK] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)
  const card = useRef<HTMLDivElement>(null)
  const [cardH, setCardH] = useState(220)
  const step = STEPS[k]!
  const last = k === STEPS.length - 1

  // si la zona está fuera de la vista (p. ej. más abajo en el panel), se desplaza hasta ella
  useEffect(() => {
    const el = document.querySelector(step.sel)
    if (!el) return
    const r = el.getBoundingClientRect()
    if (r.top < 0 || r.top > window.innerHeight - 120) el.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [step.sel])

  // sigue a la zona (puede moverse o cambiar de tamaño)
  useEffect(() => {
    let raf = 0
    let prev = ''
    const loop = () => {
      const r = rectOf(step.sel)
      const key = r ? `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${Math.round(r.h)}` : 'none'
      if (key !== prev) {
        prev = key
        setRect(r)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [step.sel])

  useLayoutEffect(() => {
    if (card.current) setCardH(card.current.offsetHeight)
  }, [k])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight' || e.key === 'Enter') (last ? onClose() : setK((x) => x + 1))
      else if (e.key === 'ArrowLeft') setK((x) => Math.max(0, x - 1))
      else return
      e.preventDefault()
      e.stopPropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [last, onClose])

  useEffect(() => {
    card.current?.querySelector<HTMLElement>('[data-primary]')?.focus()
  }, [k])

  const W = typeof window === 'undefined' ? 0 : window.innerWidth
  const H = typeof window === 'undefined' ? 0 : window.innerHeight
  const hole = rect ?? { x: W / 2, y: H / 2, w: 0, h: 0 }
  const pos = place(rect, cardH)
  const spring = { type: 'spring', stiffness: 260, damping: 32 } as const

  return createPortal(
    <div className="fixed inset-0 z-[95]" role="dialog" aria-modal="true" aria-labelledby="puzel-tour-title">
      {/* oscurecido con el foco recortado */}
      <svg className="absolute inset-0 h-full w-full" onClick={() => (last ? onClose() : setK((x) => x + 1))}>
        <defs>
          <mask id="puzel-tour-mask">
            <rect width="100%" height="100%" fill="white" />
            <motion.rect rx={14} fill="black" initial={false} animate={{ x: hole.x, y: hole.y, width: hole.w, height: hole.h }} transition={spring} />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgb(9 9 11 / 0.72)" mask="url(#puzel-tour-mask)" />
      </svg>
      {rect && (
        <motion.div
          className="pointer-events-none absolute rounded-[14px] ring-2 ring-primary"
          initial={false}
          animate={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
          transition={spring}
        >
          <motion.span className="absolute -inset-1.5 rounded-[18px] ring-4 ring-primary/30" animate={{ opacity: [0.2, 0.9, 0.2], scale: [1, 1.015, 1] }} transition={{ duration: 1.8, repeat: Infinity }} />
        </motion.div>
      )}

      <motion.div
        ref={card}
        className="absolute rounded-2xl border bg-popover p-5 text-popover-foreground shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)]"
        style={{ width: CARD_W }}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1, left: pos.left, top: pos.top }}
        transition={spring}
      >
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-enlace tabular-nums">
            {t('pantalla-lienzo.tour.paso', { n: k + 1, total: STEPS.length })}
          </span>
          <button type="button" onClick={onClose} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground" aria-label={t('pantalla-lienzo.tour.salir_aria')}>
            <X className="size-4" />
          </button>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
            <h2 id="puzel-tour-title" className="mt-3 text-[17px] font-semibold tracking-tight">
              {step.title}
            </h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{step.text}</p>
            {!rect && <p className="mt-2 text-[12px] text-muted-foreground italic">{t('pantalla-lienzo.tour.no_visible')}</p>}
          </motion.div>
        </AnimatePresence>
        <div className="mt-4 flex gap-1">
          {STEPS.map((s, i) => (
            <button key={s.title} type="button" onClick={() => setK(i)} aria-label={t('pantalla-lienzo.tour.ir_paso_aria', { n: i + 1, titulo: s.title })} className={cn('h-1.5 flex-1 rounded-full transition-colors', i <= k ? 'bg-primary' : 'bg-muted hover:bg-muted-foreground/30')} />
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2">
          {k === 0 ? (
            <button type="button" onClick={onVideo} className="text-[13px] font-medium text-enlace hover:underline">
              {t('pantalla-lienzo.tour.ver_video')}
            </button>
          ) : (
            <button type="button" onClick={() => setK(k - 1)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[13px] font-medium hover:bg-accent">
              <ChevronLeft className="size-4" /> {t('pantalla-lienzo.tour.anterior')}
            </button>
          )}
          <button
            type="button"
            data-primary
            onClick={() => (last ? onClose() : setK(k + 1))}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-[13px] font-semibold text-primary-foreground shadow-sm hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {last ? t('pantalla-lienzo.comun.listo') : t('pantalla-lienzo.tour.siguiente')} {!last && <ArrowRight className="size-4" />}
          </button>
        </div>
      </motion.div>
    </div>,
    document.body,
  )
}
