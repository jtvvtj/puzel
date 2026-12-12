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

type Step = { sel: string; title: string; text: string }

/** Paradas del modo libre (el que se abre por defecto). */
export const FREE_TOUR_STEPS: Step[] = [
  { sel: "[data-tour='free-add']", title: 'Agregar', text: 'Títulos, textos, imágenes (también puedes soltarlas o pegarlas con Ctrl+V), formas, botones y, más abajo, todos los componentes del libro.' },
  { sel: "[data-free-board]", title: 'La mesa', text: 'Acomoda todo donde quieras: arrastra para mover, usa las esquinas para cambiar el tamaño y doble clic en un texto para escribir. Las guías rosadas te ayudan a alinear.' },
  { sel: "[data-testid='free-tidy']", title: 'Ordenar', text: 'Empareja los espacios y alinea lo que está casi alineado, respetando cómo lo dejaste. Si no te gusta, «Deshacer orden».' },
  { sel: "[data-testid='free-convert']", title: 'Convertir en página', text: 'Deduce filas, columnas y fondos desde tu diseño y lo abre como página adaptable (en el teléfono las filas se apilan), lista para exportar.' },
  { sel: "aside[aria-label='Propiedades']", title: 'Propiedades', text: 'Con algo elegido: textos, colores, tamaños, capas y, con varios elegidos, alinear y repartir el espacio.' },
  { sel: "[data-tour='export']", title: 'Código y exportación', text: '«Código» muestra el page.tsx; «Exportar» descarga un proyecto Vite listo para correr y «Exportar Expo», uno para el teléfono.' },
  { sel: "[data-testid='canvas-help']", title: 'Ayuda, cuando quieras', text: 'El video y este tour siempre están aquí. ¡A construir!' },
]

/** Paradas según el modo que está abierto. */
export const tourSteps = (): Step[] => (document.querySelector('[data-mode="free"]') ? FREE_TOUR_STEPS : TOUR_STEPS)

export const TOUR_STEPS: Step[] = [
  { sel: "[class*='_PuckLayout-nav_']", title: 'Bloques y Estructura', text: '«Bloques» es el catálogo para arrastrar. «Estructura» muestra el árbol de la página para seleccionar y reordenar.' },
  { sel: "[data-tour='search']", title: 'Busca entre todo el libro', text: 'Escribe un nombre, una categoría («pricing», «hero») o una librería. Busca en 9.000+ componentes.' },
  { sel: "[data-tour='primitives']", title: 'Bloques base', text: 'Cajas para organizar (Sección, Pila, Grilla, Columnas) y piezas simples (texto, botón, imagen, ícono). Las cajas aceptan otros bloques adentro.' },
  { sel: "[data-tour='book']", title: 'Componentes del libro', text: 'Cada uno con su miniatura. Deja el cursor encima para verlo en vivo y arrástralo al lienzo para usarlo.' },
  { sel: "[class*='_PuckCanvas-root_']", title: 'El lienzo', text: 'Tu página. Suelta bloques aquí, haz clic para seleccionarlos y usa la barra negra para subir al contenedor, duplicar o borrar.' },
  { sel: "[class*='_ViewportControls-actionsInner_']", title: 'Tamaños de pantalla', text: 'Cambia entre teléfonos, tablet y escritorio, o acerca y aleja con la lupa.' },
  { sel: "[class*='_SidebarSection_']", title: 'Propiedades', text: 'Con un bloque seleccionado, aquí editas sus textos, colores y opciones. Los cambios se ven al instante.' },
  { sel: "[data-tour='file']", title: 'Tus proyectos', text: 'Todo se guarda solo en este navegador. Desde aquí creas, abres, importas o descargas proyectos.' },
  { sel: "[data-tour='templates']", title: 'Plantillas', text: 'Landing, dashboard, login o perfil móvil: se abren como proyecto nuevo, listos para editar.' },
  { sel: "[data-tour='export']", title: 'Código y exportación', text: '«Código» muestra el page.tsx; «Exportar» descarga un proyecto Vite listo para correr y «Exportar Expo», uno para el teléfono.' },
  { sel: "[data-testid='canvas-help']", title: 'Ayuda, cuando quieras', text: 'El video y este tour siempre están aquí. ¡A construir!' },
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
    <div className="fixed inset-0 z-[95]" role="dialog" aria-modal="true" aria-labelledby="tgh-tour-title">
      {/* oscurecido con el foco recortado */}
      <svg className="absolute inset-0 h-full w-full" onClick={() => (last ? onClose() : setK((x) => x + 1))}>
        <defs>
          <mask id="tgh-tour-mask">
            <rect width="100%" height="100%" fill="white" />
            <motion.rect rx={14} fill="black" initial={false} animate={{ x: hole.x, y: hole.y, width: hole.w, height: hole.h }} transition={spring} />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgb(9 9 11 / 0.72)" mask="url(#tgh-tour-mask)" />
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
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary tabular-nums">
            Paso {k + 1} de {STEPS.length}
          </span>
          <button type="button" onClick={onClose} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Salir del tour">
            <X className="size-4" />
          </button>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
            <h2 id="tgh-tour-title" className="mt-3 text-[17px] font-semibold tracking-tight">
              {step.title}
            </h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{step.text}</p>
            {!rect && <p className="mt-2 text-[12px] text-muted-foreground italic">(Esta parte no está visible ahora: ábrela o agranda la ventana para verla.)</p>}
          </motion.div>
        </AnimatePresence>
        <div className="mt-4 flex gap-1">
          {STEPS.map((s, i) => (
            <button key={s.title} type="button" onClick={() => setK(i)} aria-label={`Ir al paso ${i + 1}: ${s.title}`} className={cn('h-1.5 flex-1 rounded-full transition-colors', i <= k ? 'bg-primary' : 'bg-muted hover:bg-muted-foreground/30')} />
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2">
          {k === 0 ? (
            <button type="button" onClick={onVideo} className="text-[13px] font-medium text-primary hover:underline">
              Ver el video
            </button>
          ) : (
            <button type="button" onClick={() => setK(k - 1)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[13px] font-medium hover:bg-accent">
              <ChevronLeft className="size-4" /> Anterior
            </button>
          )}
          <button
            type="button"
            data-primary
            onClick={() => (last ? onClose() : setK(k + 1))}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-[13px] font-semibold text-primary-foreground shadow-sm hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {last ? '¡Listo!' : 'Siguiente'} {!last && <ArrowRight className="size-4" />}
          </button>
        </div>
      </motion.div>
    </div>,
    document.body,
  )
}
