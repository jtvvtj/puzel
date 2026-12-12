/**
 * Tutorial animado del canvas (se carga al abrir «Ayuda»). Cinco pasos, cada uno con una escena en miniatura del
 * propio canvas animada con motion: arrastrar, ver antes de poner, editar, probar tamaños y exportar.
 * Avanza solo; al tocar cualquier control se detiene. Con «reducir movimiento» del sistema, motion desactiva los
 * desplazamientos (MotionConfig reducedMotion="user").
 */
import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, MotionConfig, motion, type Transition } from 'motion/react'
import { Check, ChevronLeft, ChevronRight, Code2, Download, Monitor, MousePointer2, Package, Pause, Play, Search, Smartphone, Tablet } from '@/components/icons'
import { Button, Dialog } from '@/components/ui'
import { cn } from '@/lib/cn'

const LOOP = 6
const loop = (times: number[], duration = LOOP): Transition => ({ duration, times, repeat: Infinity, ease: 'easeInOut' })

/* ───────────── piezas de la maqueta ───────────── */

function Cursor({ left, top, times, click }: { left: string[]; top: string[]; times: number[]; click?: number[] }) {
  return (
    <motion.div
      className="pointer-events-none absolute z-20 -translate-x-1 -translate-y-1 text-foreground drop-shadow-md"
     
      animate={{ left, top, scale: click ?? left.map(() => 1) }}
      transition={loop(times)}
    >
      <MousePointer2 className="size-5 fill-background" />
    </motion.div>
  )
}

/** Maqueta del canvas: panel de bloques, lienzo y panel de propiedades. */
function Shell({ left, center, right, top }: { left?: ReactNode; center?: ReactNode; right?: ReactNode; top?: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="flex h-8 shrink-0 items-center gap-1.5 border-b bg-card px-2.5">
        <span className="size-2 rounded-full bg-red-400/70" />
        <span className="size-2 rounded-full bg-amber-400/70" />
        <span className="size-2 rounded-full bg-emerald-400/70" />
        <div className="ml-2 flex min-w-0 flex-1 items-center justify-end gap-1.5">{top}</div>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[27%_1fr_25%]">
        <div className="relative border-r bg-card/60 p-2">{left}</div>
        <div className="relative bg-muted/40 p-3">{center}</div>
        <div className="relative border-l bg-card/60 p-2">{right}</div>
      </div>
    </div>
  )
}

const Row = ({ children, accent }: { children: ReactNode; accent?: boolean }) => (
  <div className={cn('mb-1.5 truncate rounded-md border bg-background px-2 py-1 text-[10px] font-medium', accent && 'border-primary/60 text-primary')}>{children}</div>
)
const Bar = ({ w = '100%', className }: { w?: string; className?: string }) => <div className={cn('h-2 rounded-full bg-foreground/10', className)} style={{ width: w }} />
const Label = ({ children }: { children: ReactNode }) => <p className="mb-1 text-[9px] font-semibold tracking-wide text-muted-foreground uppercase">{children}</p>

/** Página de ejemplo dentro del lienzo. */
function Page({ children }: { children?: ReactNode }) {
  return <div className="h-full rounded-md border bg-background p-2.5 shadow-sm">{children}</div>
}

/* ───────────── escenas ───────────── */

function SceneDrag() {
  const t = [0, 0.1, 0.2, 0.55, 0.65, 0.9, 1]
  return (
    <Shell
      left={
        <>
          <Label>Bloques</Label>
          <Row>Sección</Row>
          <Row accent>Tarjeta</Row>
          <Row>Botón</Row>
          <Row>Grilla</Row>
        </>
      }
      center={
        <Page>
          <Bar w="45%" className="mb-2 h-3" />
          <Bar w="80%" className="mb-3" />
          <motion.div
            className="rounded-md border-2 border-dashed border-primary/60 bg-primary/5"
           
            animate={{ opacity: [0, 0, 0, 1, 0, 0, 0] }}
            transition={loop(t)}
          >
            <motion.div
              className="m-1.5 rounded-md border bg-card p-2 shadow-sm"
             
              animate={{ opacity: [0, 0, 0, 0, 1, 1, 0], scale: [0.92, 0.92, 0.92, 0.92, 1, 1, 0.92] }}
              transition={loop(t)}
            >
              <Bar w="40%" className="mb-1.5 bg-primary/40" />
              <Bar w="85%" className="mb-1" />
              <Bar w="70%" />
            </motion.div>
            <div className="h-1" />
          </motion.div>
        </Page>
      }
      right={
        <>
          <Label>Propiedades</Label>
          <p className="text-[9px] text-muted-foreground">Elige un bloque para editarlo</p>
        </>
      }
    />
  )
}

function SceneDragOverlay() {
  const t = [0, 0.1, 0.2, 0.55, 0.65, 0.9, 1]
  return (
    <>
      <motion.div
        className="pointer-events-none absolute z-10 w-[20%] rounded-md border border-primary bg-card px-2 py-1 text-[10px] font-medium shadow-lg"
       
        animate={{ left: ['4%', '4%', '4%', '42%', '42%', '42%', '4%'], top: ['33%', '33%', '33%', '52%', '52%', '52%', '33%'], opacity: [0, 0, 1, 1, 0, 0, 0], rotate: [0, 0, -3, -3, 0, 0, 0] }}
        transition={loop(t)}
      >
        Tarjeta
      </motion.div>
      <Cursor left={['18%', '18%', '18%', '56%', '56%', '56%', '18%']} top={['36%', '36%', '36%', '55%', '55%', '55%', '36%']} times={t} click={[1, 1, 0.8, 0.8, 1, 1, 1]} />
    </>
  )
}

function ScenePreview() {
  const t = [0, 0.08, 0.3, 0.45, 0.55, 0.9, 1]
  const thumbs = ['from-primary/40 to-primary/10', 'from-sky-400/50 to-violet-400/30', 'from-emerald-400/40 to-amber-300/30']
  return (
    <>
      <Shell
        left={
          <>
            <div className="mb-2 flex items-center gap-1 rounded-md border bg-background px-1.5 py-1 text-[10px]">
              <Search className="size-2.5 text-muted-foreground" />
              <motion.span
                className="overflow-hidden whitespace-nowrap"
               
                animate={{ width: ['0ch', '0ch', '5.2ch', '5.2ch', '5.2ch', '5.2ch', '0ch'] }}
                transition={loop(t)}
              >
                botón
              </motion.span>
            </div>
            {thumbs.map((g, k) => (
              <motion.div
                key={g}
                className="mb-1.5 overflow-hidden rounded-md border bg-card"
               
                animate={{ opacity: [0, 0, 0, 1, 1, 1, 0], y: [6, 6, 6, 0, 0, 0, 6] }}
                transition={{ ...loop(t), delay: k * 0.08 }}
              >
                <div className={cn('h-6 bg-gradient-to-br', g, k === 1 && 'ring-2 ring-primary ring-inset')} />
                <div className="px-1.5 py-0.5 text-[8px] font-medium">{['Botón brillo', 'Botón 3D', 'Botón borde'][k]}</div>
              </motion.div>
            ))}
          </>
        }
        center={<Page><Bar w="50%" className="mb-2 h-3" /><Bar w="75%" /></Page>}
        right={<Label>Propiedades</Label>}
      />
      {/* vista en vivo flotante */}
      <motion.div
        className="pointer-events-none absolute top-[22%] left-[30%] z-10 w-[42%] overflow-hidden rounded-lg border bg-popover shadow-2xl"
       
        animate={{ opacity: [0, 0, 0, 0, 1, 1, 0], scale: [0.95, 0.95, 0.95, 0.95, 1, 1, 0.95] }}
        transition={loop(t)}
      >
        <div className="grid h-20 place-items-center bg-background">
          <motion.div
            className="rounded-full bg-gradient-to-r from-sky-500 to-violet-500 px-4 py-1.5 text-[10px] font-semibold text-white shadow-lg"
            animate={{ scale: [1, 1.08, 1], boxShadow: ['0 0 0 0 rgb(139 92 246 / 0.5)', '0 0 0 8px rgb(139 92 246 / 0)', '0 0 0 0 rgb(139 92 246 / 0)'] }}
            transition={{ duration: 1.4, repeat: Infinity }}
          >
            Empezar
          </motion.div>
        </div>
        <div className="flex items-center justify-between border-t px-2 py-1 text-[9px]">
          <span className="font-medium">Botón 3D</span>
          <span className="rounded-full bg-emerald-500/15 px-1.5 text-emerald-600 dark:text-emerald-400">● En vivo</span>
        </div>
      </motion.div>
      <Cursor left={['30%', '30%', '30%', '17%', '17%', '17%', '30%']} top={['70%', '70%', '70%', '52%', '52%', '52%', '70%']} times={t} />
    </>
  )
}

function SceneEdit() {
  const t = [0, 0.15, 0.25, 0.45, 0.55, 0.68, 0.78, 0.95, 1]
  const swap = (a: number[]) => ({ opacity: a })
  return (
    <>
      <Shell
        left={
          <>
            <Label>Bloques</Label>
            <Row>Sección</Row>
            <Row>Texto</Row>
            <Row>Botón</Row>
          </>
        }
        center={
          <Page>
            <motion.div
              className="relative rounded-md p-1.5"
             
              animate={{ boxShadow: ['0 0 0 0px transparent', '0 0 0 0px transparent', '0 0 0 2px var(--color-primary)', '0 0 0 2px var(--color-primary)', '0 0 0 2px var(--color-primary)', '0 0 0 2px var(--color-primary)', '0 0 0 2px var(--color-primary)', '0 0 0 2px var(--color-primary)', '0 0 0 0px transparent'] }}
              transition={loop(t)}
            >
              <div className="relative h-5 text-[13px] font-semibold">
                <motion.span className="absolute inset-0" animate={swap([1, 1, 1, 1, 0, 0, 0, 0, 1])} transition={loop(t)}>
                  Hola
                </motion.span>
                <motion.span className="absolute inset-0" animate={swap([0, 0, 0, 0, 1, 1, 1, 1, 0])} transition={loop(t)}>
                  Bienvenida a mi app
                </motion.span>
              </div>
              <Bar w="80%" className="my-2" />
              <motion.div
                className="inline-block rounded-md px-2.5 py-1 text-[9px] font-semibold text-white"
               
                animate={{ backgroundColor: ['#e76f51', '#e76f51', '#e76f51', '#e76f51', '#e76f51', '#e76f51', '#2a9d8f', '#2a9d8f', '#e76f51'] }}
                transition={loop(t)}
              >
                Comenzar
              </motion.div>
            </motion.div>
          </Page>
        }
        right={
          <motion.div animate={{ opacity: [0.35, 0.35, 1, 1, 1, 1, 1, 1, 0.35] }} transition={loop(t)}>
            <Label>Propiedades</Label>
            <p className="mb-0.5 text-[9px] text-muted-foreground">Texto</p>
            <div className="relative mb-2 h-5 rounded border bg-background text-[9px]">
              <motion.span className="absolute inset-0 truncate px-1.5 leading-5" animate={swap([1, 1, 1, 1, 0, 0, 0, 0, 1])} transition={loop(t)}>
                Hola
              </motion.span>
              <motion.span className="absolute inset-0 truncate px-1.5 leading-5" animate={swap([0, 0, 0, 0, 1, 1, 1, 1, 0])} transition={loop(t)}>
                Bienvenida a mi app
              </motion.span>
            </div>
            <p className="mb-0.5 text-[9px] text-muted-foreground">Color</p>
            <div className="flex gap-1">
              {['#e76f51', '#2a9d8f', '#264653'].map((c) => (
                <span key={c} className="size-3.5 rounded border" style={{ background: c }} />
              ))}
            </div>
          </motion.div>
        }
      />
      <Cursor
        left={['50%', '45%', '45%', '84%', '84%', '80.5%', '80.5%', '80.5%', '50%']}
        top={['75%', '38%', '38%', '42%', '42%', '68%', '68%', '68%', '75%']}
        times={t}
        click={[1, 1, 0.8, 1, 0.8, 1, 0.8, 1, 1]}
      />
    </>
  )
}

function SceneDevices() {
  const t = [0, 0.12, 0.27, 0.45, 0.58, 0.78, 0.92, 1]
  const on = (a: number[]) => ({ opacity: a })
  const icons = [
    { icon: <Smartphone className="size-3" />, a: [0, 0, 1, 1, 0, 0, 0, 0] },
    { icon: <Tablet className="size-3" />, a: [0, 0, 0, 0, 1, 1, 0, 0] },
    { icon: <Monitor className="size-3" />, a: [1, 1, 0, 0, 0, 0, 1, 1] },
  ]
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="flex h-8 shrink-0 items-center justify-center gap-1 border-b bg-card">
        {icons.map((x, k) => (
          <span key={k} className="relative grid size-6 place-items-center rounded-md text-muted-foreground">
            <motion.span className="absolute inset-0 rounded-md bg-primary/15" animate={on(x.a)} transition={loop(t)} />
            <span className="relative">{x.icon}</span>
          </span>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 justify-center bg-muted/40 p-3">
        <motion.div
          className="overflow-hidden rounded-lg border bg-background p-2.5 shadow-md"
         
          animate={{ width: ['88%', '88%', '30%', '30%', '58%', '58%', '88%', '88%'], borderRadius: [8, 8, 22, 22, 12, 12, 8, 8] }}
          transition={loop(t)}
        >
          <Bar w="45%" className="mb-2 h-3 bg-primary/30" />
          <Bar w="90%" className="mb-1" />
          <Bar w="70%" className="mb-3" />
          <div className="flex flex-wrap gap-1.5">
            {[0, 1, 2].map((k) => (
              <div key={k} className="h-10 min-w-[60px] flex-1 rounded-md border bg-card" />
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function SceneExport() {
  const t = [0, 0.15, 0.3, 0.36, 0.45, 0.7, 0.92, 1]
  return (
    <>
      <Shell
        top={
          <>
            <motion.span
              className="mr-auto inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-medium text-emerald-700 dark:text-emerald-400"
             
              animate={{ opacity: [0, 1, 1, 1, 1, 1, 1, 0] }}
              transition={loop(t)}
            >
              <Check className="size-2.5" /> Guardado
            </motion.span>
            <span className="inline-flex items-center gap-1 rounded-md border bg-background px-1.5 py-0.5 text-[9px]">
              <Code2 className="size-2.5" /> Código
            </span>
            <motion.span
              className="inline-flex items-center gap-1 rounded-md bg-primary px-1.5 py-0.5 text-[9px] font-medium text-primary-foreground"
             
              animate={{ scale: [1, 1, 1, 0.9, 1, 1, 1, 1] }}
              transition={loop(t)}
            >
              <Download className="size-2.5" /> Exportar
            </motion.span>
          </>
        }
        left={
          <>
            <Label>Bloques</Label>
            <Row>Sección</Row>
            <Row>Tarjeta</Row>
          </>
        }
        center={
          <Page>
            <Bar w="45%" className="mb-2 h-3" />
            <Bar w="80%" className="mb-3" />
            <div className="h-10 rounded-md border bg-card" />
          </Page>
        }
        right={<Label>Propiedades</Label>}
      />
      <motion.div
        className="pointer-events-none absolute right-[6%] z-10 w-[44%] rounded-lg border bg-popover p-2 shadow-2xl"
       
        animate={{ top: ['16%', '16%', '16%', '16%', '22%', '22%', '22%', '16%'], opacity: [0, 0, 0, 0, 1, 1, 0, 0] }}
        transition={loop(t)}
      >
        {[
          ['Proyecto Vite (ZIP)', 'listo para npm run dev'],
          ['Proyecto Expo', 'para el teléfono'],
          ['Solo el código', 'page.tsx'],
        ].map(([a, b], k) => (
          <div key={a} className={cn('flex items-center gap-1.5 rounded-md px-1.5 py-1', k === 0 && 'bg-primary/10')}>
            <Package className="size-3 shrink-0 text-primary" />
            <span className="min-w-0 text-[9px] leading-3">
              <b className="block font-semibold">{a}</b>
              <span className="text-muted-foreground">{b}</span>
            </span>
          </div>
        ))}
      </motion.div>
      <motion.div
        className="pointer-events-none absolute left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-[10px] font-medium shadow-lg"
       
        animate={{ top: ['60%', '60%', '60%', '60%', '60%', '78%', '78%', '60%'], opacity: [0, 0, 0, 0, 0, 1, 1, 0] }}
        transition={loop(t)}
      >
        <Download className="size-3 text-primary" /> mi-proyecto.zip
      </motion.div>
      <Cursor
        left={['55%', '55%', '91%', '91%', '75%', '75%', '75%', '55%']}
        top={['70%', '70%', '8%', '8%', '30%', '30%', '30%', '70%']}
        times={t}
        click={[1, 1, 1, 0.8, 1, 0.8, 1, 1]}
      />
    </>
  )
}

/* ───────────── pasos ───────────── */

type Step = { title: string; text: string; tips: string[]; scene: () => ReactNode }

const STEPS: Step[] = [
  {
    title: 'Arrastra bloques al lienzo',
    text: 'El panel de la izquierda tiene bloques base (sección, pila, grilla, texto, botón…) y los componentes del libro. Arrastra uno y suéltalo donde lo quieras en la página.',
    tips: ['Los bloques de «Layout» (Sección, Pila, Grilla, Columnas) son cajas: suelta otros bloques adentro.', 'En «Estructura» ves el árbol de la página y puedes reordenarlo.'],
    scene: () => (
      <>
        <SceneDrag />
        <SceneDragOverlay />
      </>
    ),
  },
  {
    title: 'Mira el componente antes de ponerlo',
    text: 'Busca por nombre, categoría o librería. Cada resultado muestra su miniatura y, si dejas el cursor encima, aparece al lado funcionando en vivo.',
    tips: ['Prueba buscar «pricing», «hero» o «botón».', 'Sin búsqueda, la lista muestra componentes ya probados.'],
    scene: () => <ScenePreview />,
  },
  {
    title: 'Haz clic para editarlo',
    text: 'Al seleccionar un bloque, el panel de la derecha muestra sus propiedades: textos, colores, tamaños, opciones. Los cambios se ven al instante.',
    tips: ['La barra sobre el bloque permite subir al contenedor, duplicarlo o borrarlo.', 'Ctrl+Z deshace y Ctrl+Shift+Z rehace.'],
    scene: () => <SceneEdit />,
  },
  {
    title: 'Pruébalo en teléfono, tablet y escritorio',
    text: 'Los íconos sobre el lienzo cambian el ancho de la vista. Así compruebas que la página se adapta antes de exportarla.',
    tips: ['La lupa acerca o aleja sin cambiar el tamaño real.', 'Cada proyecto recuerda el último tamaño que usaste.'],
    scene: () => <SceneDevices />,
  },
  {
    title: 'Se guarda solo; exporta cuando quieras',
    text: 'Cada cambio se guarda en este navegador. «Código» muestra el page.tsx, «Exportar» descarga un proyecto Vite listo para correr y «Exportar Expo» uno para el teléfono.',
    tips: ['«Plantillas» abre una página de ejemplo (landing, dashboard, login…) como proyecto nuevo.', 'En «Archivo» puedes crear, importar o descargar proyectos en JSON.'],
    scene: () => <SceneExport />,
  },
]

const AUTO_MS = 9000

export default function CanvasHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const go = (k: number) => {
    setPlaying(false)
    setStep((k + STEPS.length) % STEPS.length)
  }
  useEffect(() => {
    if (!playing || !open) return
    const id = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), AUTO_MS)
    return () => clearTimeout(id)
  }, [playing, open, step])
  const s = STEPS[step]!
  const last = step === STEPS.length - 1

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Cómo usar el canvas"
      description="Arma una página arrastrando bloques, edítala y descárgala como proyecto."
      className="max-w-2xl"
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={() => setPlaying((p) => !p)} className="mr-auto" aria-label={playing ? 'Pausar el recorrido' : 'Reproducir el recorrido'}>
            {playing ? <Pause size={14} /> : <Play size={14} />} {playing ? 'Pausar' : 'Reproducir'}
          </Button>
          <Button size="sm" variant="outline" onClick={() => go(step - 1)} aria-label="Paso anterior">
            <ChevronLeft size={14} /> Anterior
          </Button>
          {last ? (
            <Button size="sm" variant="primary" onClick={onClose}>
              Empezar a armar
            </Button>
          ) : (
            <Button size="sm" variant="primary" onClick={() => go(step + 1)}>
              Siguiente <ChevronRight size={14} />
            </Button>
          )}
        </>
      }
    >
      <MotionConfig reducedMotion="user">
        <div className="px-5 pb-4">
          <div className="relative aspect-[16/8] overflow-hidden rounded-xl border bg-background" aria-hidden>
            <AnimatePresence mode="wait">
              <motion.div key={step} className="absolute inset-0" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
                {s.scene()}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* progreso */}
          <div className="mt-3 flex items-center gap-1.5" role="tablist" aria-label="Pasos">
            {STEPS.map((x, k) => (
              <button
                key={x.title}
                type="button"
                role="tab"
                aria-selected={k === step}
                aria-label={`Paso ${k + 1}: ${x.title}`}
                onClick={() => go(k)}
                className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {k < step && <span className="absolute inset-0 bg-primary" />}
                {k === step && (
                  <motion.span
                    key={`${step}-${playing}`}
                    className="absolute inset-y-0 left-0 bg-primary"
                    initial={{ width: playing ? '0%' : '100%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: playing ? AUTO_MS / 1000 : 0, ease: 'linear' }}
                  />
                )}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="mt-3" aria-live="polite">
              <p className="text-xs font-medium text-muted-foreground">
                Paso {step + 1} de {STEPS.length}
              </p>
              <h3 className="mt-0.5 text-base font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
              <ul className="mt-2 space-y-1">
                {s.tips.map((tip) => (
                  <li key={tip} className="flex gap-2 text-[13px]">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>
      </MotionConfig>
    </Dialog>
  )
}
