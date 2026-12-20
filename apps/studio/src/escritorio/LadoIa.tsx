/** El chat con la IA a la derecha del editor: se achica arrastrando su borde y se esconde con «IA». Recuerda cómo quedó. */
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { Chat, type ChatProps } from './Chat'
import { hayEscritorio, pe } from './conexion'
import { useVentanas } from './ventanas'

const MIN = 300
const MAX = 760
interface Estado { abierto: boolean; ancho: number }
const leer = (k: string, abierto: boolean): Estado => {
  try {
    const x = JSON.parse(localStorage.getItem(k) ?? 'null') as Estado | null
    if (x && typeof x.abierto === 'boolean' && typeof x.ancho === 'number') return { abierto: x.abierto, ancho: Math.min(MAX, Math.max(MIN, x.ancho)) }
  } catch {
    // nada guardado que sirva
  }
  return { abierto, ancho: 400 }
}

/** El panel abierto o cerrado, recordado por lugar («archivos» o «mesa»). */
export function usePanelIa(donde: string, abiertoAlPrincipio: boolean) {
  const k = `puzel-ia-panel:${donde}`
  const [e, setE] = useState<Estado>(() => leer(k, abiertoAlPrincipio))
  useEffect(() => localStorage.setItem(k, JSON.stringify(e)), [k, e])
  return { ...e, alternar: () => setE((x) => ({ ...x, abierto: !x.abierto })), ancho: e.ancho, ponerAncho: (ancho: number) => setE((x) => ({ ...x, ancho: Math.min(MAX, Math.max(MIN, ancho)) })) }
}

/** Seguir en la terminal la misma conversación: Claude con --resume; OpenCode escribiendo su comando en una terminal nueva. */
export async function abrirEnTerminal(x: { agente: string; modelo: string; sesion: string }) {
  if (!hayEscritorio() || !/^[\w-]{1,80}$/.test(x.sesion)) return
  const v = useVentanas.getState()
  if (x.agente === 'claude') {
    const id = await v.abrir('seguir', { conversacion: x.sesion })
    if (id) v.mostrar(id)
    return
  }
  const id = await v.abrir('vacia')
  if (!id) return
  v.mostrar(id)
  const modelo = /^[\w./:-]{1,100}$/.test(x.modelo) ? ` -m ${x.modelo}` : ''
  // la terminal recién nacida tarda un poco en estar lista para escribir
  setTimeout(() => pe().enviar({ t: 'escribir', id, d: `opencode -s ${x.sesion}${modelo}\r` }), 900)
}

export function LadoIa({ ancho, ponerAncho, ...chat }: ChatProps & { ancho: number; ponerAncho: (n: number) => void }) {
  const [moviendo, setMoviendo] = useState(false)
  const poner = useRef(ponerAncho)
  poner.current = ponerAncho
  // los oyentes del arrastre no cambian entre dibujos: si no, se soltaría solo al primer movimiento
  const fin = useRef<() => void>(() => {})
  useEffect(() => () => fin.current(), [])
  const empezar = (x: number) => {
    const desde = ancho
    const mover = (ev: PointerEvent) => poner.current(desde + x - ev.clientX)
    const soltar = () => {
      setMoviendo(false)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
    }
    fin.current = soltar
    setMoviendo(true)
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
  }
  return (
    <div className="relative flex h-full min-h-0 shrink-0" style={{ width: ancho }}>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Achicar o agrandar el chat"
        aria-valuenow={ancho}
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'ArrowLeft' ? ponerAncho(ancho + 24) : e.key === 'ArrowRight' ? ponerAncho(ancho - 24) : undefined)}
        onPointerDown={(e) => {
          e.preventDefault()
          empezar(e.clientX)
        }}
        className={cn('absolute inset-y-0 -left-1 z-10 w-2 cursor-col-resize outline-none hover:bg-ring/40 focus-visible:bg-ring/60', moviendo && 'bg-ring/60')}
      />
      <Chat {...chat} onAbrirEnTerminal={chat.onAbrirEnTerminal ?? ((x) => void abrirEnTerminal(x))} className="w-full" />
      {/* mientras se arrastra, el editor no se queda con el mouse */}
      {moviendo && <div className="fixed inset-0 z-50 cursor-col-resize" />}
    </div>
  )
}
