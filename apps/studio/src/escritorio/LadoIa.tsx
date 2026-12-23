/** El chat con la IA a la derecha del editor: se achica arrastrando su borde y se esconde con «IA». Recuerda cómo quedó. */
import { useEffect, useState } from 'react'
import { Chat, type ChatProps } from './Chat'
import { Divisor } from './Divisor'
import { hayEscritorio, pe } from './conexion'
import { useVentanas } from './ventanas'
import { sigueEnTerminal } from '@/lib/chat'
import { useT } from '@/lib/idioma'

const MIN = 300
const MAX = 760
const INICIAL = 400
interface Estado { abierto: boolean; ancho: number }
const leer = (k: string, abierto: boolean): Estado => {
  try {
    const x = JSON.parse(localStorage.getItem(k) ?? 'null') as Estado | null
    if (x && typeof x.abierto === 'boolean' && typeof x.ancho === 'number') return { abierto: x.abierto, ancho: Math.min(MAX, Math.max(MIN, x.ancho)) }
  } catch {
    // nada guardado que sirva
  }
  return { abierto, ancho: INICIAL }
}

/** El panel abierto o cerrado, recordado por lugar («archivos» o «mesa»). */
export function usePanelIa(donde: string, abiertoAlPrincipio: boolean) {
  const k = `puzel-ia-panel:${donde}`
  const [e, setE] = useState<Estado>(() => leer(k, abiertoAlPrincipio))
  useEffect(() => localStorage.setItem(k, JSON.stringify(e)), [k, e])
  return { ...e, alternar: () => setE((x) => ({ ...x, abierto: !x.abierto })), abrir: () => setE((x) => ({ ...x, abierto: true })), ancho: e.ancho, ponerAncho: (ancho: number) => setE((x) => ({ ...x, ancho: Math.min(MAX, Math.max(MIN, ancho)) })) }
}

/** Seguir en la terminal la misma conversación: Claude con --resume; OpenCode escribiendo su comando en una terminal nueva.
 *  Codex no la encontraría (ver sigueEnTerminal): el chat no muestra el botón. */
export async function abrirEnTerminal(x: { agente: string; modelo: string; sesion: string }) {
  if (!hayEscritorio() || !sigueEnTerminal(x.agente, x.modelo) || !/^[\w-]{1,80}$/.test(x.sesion)) return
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

export function LadoIa({ ancho, ponerAncho, ...chat }: ChatProps & { /** sin él, todo el ancho que haya */ ancho?: number; ponerAncho: (n: number) => void }) {
  const t = useT()
  return (
    <div className="relative flex h-full min-h-0 max-w-full min-w-0" style={{ width: ancho ?? '100%' }}>
      {ancho !== undefined && <Divisor ancho={ancho} ponerAncho={ponerAncho} min={MIN} max={MAX} inicial={INICIAL} etiqueta={t('pantalla-chat.lado.achicar')} lado="derecha" />}
      <Chat {...chat} onAbrirEnTerminal={chat.onAbrirEnTerminal ?? ((x) => void abrirEnTerminal(x))} className="w-full" />
    </div>
  )
}
