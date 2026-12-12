/**
 * Centro de ayuda del canvas, a pantalla completa: video guiado (Player), tour sobre la pantalla real (Tour) y
 * atajos con preguntas frecuentes. Se carga recién al abrir «Ayuda».
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { ArrowRight, ChevronDown, Compass, Film, Keyboard, Lightbulb, X } from '@/components/icons'
import { Kbd, modKey } from '@/components/ui'
import { cn } from '@/lib/cn'
import { Player } from './Player'
import { tourSteps } from './Tour'

export type HelpTab = 'video' | 'tour' | 'faq'

const TABS: { id: HelpTab; label: string; icon: ReactNode }[] = [
  { id: 'video', label: 'Video guiado', icon: <Film className="size-4" /> },
  { id: 'tour', label: 'Tour en tu pantalla', icon: <Compass className="size-4" /> },
  { id: 'faq', label: 'Atajos y preguntas', icon: <Keyboard className="size-4" /> },
]

export default function HelpCenter({ onClose, onTour, initialTab = 'video' }: { onClose: () => void; onTour: () => void; initialTab?: HelpTab }) {
  const [tab, setTab] = useState<HelpTab>(initialTab)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return createPortal(
    <MotionConfig reducedMotion="user">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Centro de ayuda del canvas"
        className="fixed inset-0 z-[90] flex flex-col overflow-hidden text-white"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <div className="absolute inset-0 bg-zinc-950/95 backdrop-blur-xl" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_15%_0%,rgb(249_115_22/0.18),transparent_70%),radial-gradient(40%_40%_at_100%_100%,rgb(99_102_241/0.2),transparent_70%)]" />

        <motion.div className="relative mx-auto flex min-h-0 w-full max-w-[1500px] flex-1 flex-col px-5 pt-4 pb-5 sm:px-8" initial={{ y: 24, scale: 0.98 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
          <header className="flex flex-wrap items-center gap-x-6 gap-y-3 pb-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-orange-400 shadow-lg shadow-primary/30">
                <Lightbulb className="size-5 text-white" />
              </span>
              <div>
                <h1 className="text-[18px] leading-tight font-semibold tracking-tight">Cómo usar el canvas</h1>
                <p className="text-[13px] text-white/55">Del lienzo en blanco a un proyecto que corre, en un minuto y medio.</p>
              </div>
            </div>
            <div role="tablist" aria-label="Secciones de ayuda" className="flex rounded-xl bg-white/5 p-1 ring-1 ring-white/10">
              {TABS.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === x.id}
                  onClick={() => setTab(x.id)}
                  className={cn('relative flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-colors', tab === x.id ? 'text-zinc-900' : 'text-white/70 hover:text-white')}
                >
                  {tab === x.id && <motion.span layoutId="help-tab" className="absolute inset-0 rounded-lg bg-white" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="relative">{x.icon}</span>
                  <span className="relative">{x.label}</span>
                </button>
              ))}
            </div>
            <button ref={closeRef} type="button" onClick={onClose} className="ml-auto grid size-9 place-items-center rounded-lg text-white/70 ring-1 ring-white/10 hover:bg-white/10 hover:text-white" aria-label="Cerrar ayuda (Esc)">
              <X className="size-5" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div key={tab} className="h-full" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
                {tab === 'video' && <Player onTour={onTour} onClose={onClose} />}
                {tab === 'tour' && <TourIntro onTour={onTour} />}
                {tab === 'faq' && <Faq />}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
    </MotionConfig>,
    document.body,
  )
}

function TourIntro({ onTour }: { onTour: () => void }) {
  const [TOUR_STEPS] = useState(tourSteps)
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 py-6 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <p className="text-[12px] font-semibold tracking-wider text-primary uppercase">Tour interactivo</p>
        <h2 className="mt-2 font-serif text-[44px] leading-[1.05] font-semibold tracking-tight">Te muestro cada parte, sobre tu propia pantalla.</h2>
        <p className="mt-4 text-[16px] text-white/65">
          Un foco recorre el canvas real y explica qué hace cada zona. {TOUR_STEPS.length} paradas, menos de un minuto. Usa <Kbd className="bg-white/10 text-white">→</Kbd> para avanzar y{' '}
          <Kbd className="bg-white/10 text-white">Esc</Kbd> para salir.
        </p>
        <button type="button" onClick={onTour} className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[16px] font-semibold text-zinc-900 shadow-xl transition hover:scale-[1.03]">
          <Compass className="size-5" /> Empezar el tour <ArrowRight className="size-4" />
        </button>
      </div>
      <ol className="relative space-y-1.5">
        <span className="absolute top-3 bottom-3 left-[15px] w-px bg-gradient-to-b from-primary via-white/20 to-transparent" />
        {TOUR_STEPS.map((s, k) => (
          <motion.li key={s.title} className="relative flex gap-4 rounded-xl px-1 py-1.5" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * k }}>
            <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-zinc-900 text-[12px] font-bold ring-1 ring-white/15 tabular-nums">{k + 1}</span>
            <span className="pt-1">
              <span className="block text-[14px] font-medium">{s.title}</span>
              <span className="line-clamp-1 text-[12px] text-white/50">{s.text}</span>
            </span>
          </motion.li>
        ))}
      </ol>
    </div>
  )
}

const SHORTCUTS: [ReactNode, string][] = [
  [<><Kbd>{modKey}</Kbd><Kbd>Z</Kbd></>, 'Deshacer'],
  [<><Kbd>{modKey}</Kbd><Kbd>Shift</Kbd><Kbd>Z</Kbd></>, 'Rehacer'],
  [<><Kbd>{modKey}</Kbd><Kbd>K</Kbd></>, 'Buscar componentes en todo el Studio'],
  [<Kbd>Esc</Kbd>, 'Cerrar menús, diálogos y esta ayuda'],
]

const FAQ: [string, string][] = [
  ['¿Dónde se guardan mis proyectos?', 'En este navegador (IndexedDB), cada cambio unos instantes después de hacerlo. No se suben a ningún servidor: si cambias de navegador o borras sus datos, usa «Archivo › Descargar JSON» para llevártelos e «Importar JSON» para abrirlos.'],
  ['¿Qué trae el proyecto exportado?', 'Un proyecto Vite + React + Tailwind con tu page.tsx, el código de cada componente que usaste, sus estilos y dependencias, y los textos de licencia. Se corre con npm install y npm run dev.'],
  ['¿Puedo usar cualquier componente en un proyecto comercial?', 'Depende de su licencia: la ficha y la tarjeta lo dicen («Libre», «Con atribución» o «Uso privado»). Al exportar puedes marcar «Excluir componentes con licencia restringida».'],
  ['¿Y si quiero escribir mi propio código?', 'Usa el bloque «JSX personalizado» (sección Avanzado): escribes React con clases de Tailwind y se compila en el navegador, dentro del lienzo.'],
  ['¿Qué hace «Exportar Expo»?', 'Arma un proyecto Expo (React Native) con los componentes móviles de tu página. Los bloques que solo existen para web quedan comentados en App.tsx para que los reemplaces.'],
  ['¿Por qué algunas miniaturas solo muestran un ícono?', 'Son componentes que no pintan nada hasta que interactúas (un diálogo cerrado, un efecto que sigue al cursor). Deja el cursor encima de la tarjeta para verlos en vivo.'],
]

function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="mx-auto grid max-w-5xl gap-8 py-4 lg:grid-cols-[0.8fr_1.2fr]">
      <section>
        <h2 className="text-[13px] font-semibold tracking-wider text-white/50 uppercase">Atajos de teclado</h2>
        <ul className="mt-3 space-y-2">
          {SHORTCUTS.map(([keys, label]) => (
            <li key={label} className="flex items-center justify-between gap-4 rounded-xl bg-white/[0.04] px-4 py-3 ring-1 ring-white/10">
              <span className="text-[14px]">{label}</span>
              <span className="flex gap-1 [&_kbd]:bg-white/10 [&_kbd]:text-white">{keys}</span>
            </li>
          ))}
        </ul>
        <h2 className="mt-7 text-[13px] font-semibold tracking-wider text-white/50 uppercase">En el video</h2>
        <ul className="mt-3 space-y-2 text-[14px] text-white/70">
          <li className="flex justify-between">
            Reproducir / pausar
            <span className="flex gap-1 [&_kbd]:bg-white/10 [&_kbd]:text-white">
              <Kbd>Espacio</Kbd>
            </span>
          </li>
          <li className="flex justify-between">
            Capítulo anterior / siguiente
            <span className="flex gap-1 [&_kbd]:bg-white/10 [&_kbd]:text-white">
              <Kbd>←</Kbd>
              <Kbd>→</Kbd>
            </span>
          </li>
        </ul>
      </section>
      <section>
        <h2 className="text-[13px] font-semibold tracking-wider text-white/50 uppercase">Preguntas frecuentes</h2>
        <div className="mt-3 space-y-2">
          {FAQ.map(([q, a], k) => (
            <div key={q} className="overflow-hidden rounded-xl bg-white/[0.04] ring-1 ring-white/10">
              <button type="button" onClick={() => setOpen(open === k ? null : k)} aria-expanded={open === k} className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-[15px] font-medium hover:bg-white/[0.03]">
                {q}
                <motion.span animate={{ rotate: open === k ? 180 : 0 }}>
                  <ChevronDown className="size-4 text-white/60" />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {open === k && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
                    <p className="px-4 pb-4 text-[14px] leading-relaxed text-white/65">{a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
