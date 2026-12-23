/** Habla con el chat de la IA (packages/puzel/src/chat.ts): conversaciones por app y sus novedades en vivo. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { pedir, textoDe } from '@/lib/taller'
import { t as tr } from './idioma'

/** El título con que el motor guarda una conversación hasta el primer mensaje (packages/puzel/src/chat.ts). */
const SIN_TITULO = 'Conversación nueva'
export const tituloDeChat = (titulo: string) => (titulo === SIN_TITULO ? tr('pantalla-chat.chat.conversacion_nueva') : titulo)

export type Permisos = 'preguntar' | 'cambios' | 'todo'
type Base = { n: number; turno: number }
export type EventoChat = Base &
  (
    | { tipo: 'usuario'; texto: string; adjuntos: { tipo: string; nombre: string; mini?: string }[] }
    | { tipo: 'texto'; id: string; texto: string }
    | { tipo: 'paso'; id: string; frase: string; detalle?: string; estado: 'andando' | 'listo' | 'fallo' }
    | { tipo: 'cambio'; id: string; archivo: string; diff: string; mas: number; menos: number; nuevo: boolean; deshacible: boolean; deshecho?: boolean }
    | { tipo: 'permiso'; id: string; frase: string; detalle: string; respuesta?: 'si' | 'no' }
    | { tipo: 'fin'; archivos: string[]; costo: number; segundos: number; detenido?: boolean }
    | { tipo: 'error'; texto: string }
  )
export interface ConversacionChat {
  id: string
  titulo: string
  agente: string
  modelo: string
  permisos: Permisos
  sesion: string
  costo: number
  turno: number
  eventos: EventoChat[]
  trabajando: boolean
}
/** ¿La terminal puede seguir esta conversación? Claude Code y OpenCode guardan las suyas en la misma carpeta en el chat y en
 *  la terminal (.puzel/conversaciones). Codex en la terminal usa la carpeta de la persona, y ahí la del chat no está.
 *  Una IA de este computador tampoco: lo conversado con ella se guarda aparte, y la terminal no llega a ella. */
export const sigueEnTerminal = (agente: string | undefined, modelo = '') => agente !== 'codex' && !modelo.startsWith('local/')
export interface Programa { agente: string; programa: string; modelo: string; titulo: string; cobro: 'gratis' | 'local' | 'plan' | 'cuenta' | 'uso'; queEs: string }
export interface ListaChat {
  conversaciones: { id: string; titulo: string; cambiado: string; agente: string; modelo: string; costo: number }[]
  programas: Programa[]
  trabajando: string | null
}
export type AdjuntoChat =
  | { tipo: 'archivo'; ruta: string }
  | { tipo: 'renglones'; ruta: string; desde: number; hasta: number; texto: string }
  | { tipo: 'imagen'; nombre: string; mime: string; datos: string; mini?: string }

/** Junta una novedad con lo que ya se tiene: el texto se suma; pasos, cambios y permisos se reemplazan. */
export function juntar(evs: EventoChat[], e: EventoChat): EventoChat[] {
  const i = 'id' in e ? evs.findLastIndex((x) => x.tipo === e.tipo && x.turno === e.turno && 'id' in x && x.id === e.id) : -1
  if (i < 0) return [...evs, e]
  const r = evs.slice()
  r[i] = e.tipo === 'texto' ? { ...e, texto: (evs[i] as Extract<EventoChat, { tipo: 'texto' }>).texto + e.texto } : { ...evs[i], ...e }
  return r as EventoChat[]
}

/** La conversación en vivo. Si se corta la conexión, se vuelve a pedir entera. */
export function useConversacion(app: string, conv: string | null) {
  const [c, setC] = useState<ConversacionChat | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    setC(null)
    setError('')
    if (!conv) return
    const corta = new AbortController()
    let vivo = true
    const conectar = async () => {
      while (vivo) {
        try {
          const r = await fetch(`/__puzel/taller/apps/${app}/chat/${conv}/eventos`, { headers: { 'x-puzel-action': 'taller' }, signal: corta.signal })
          if (!r.ok || !r.body) {
            const j = await r.json().catch(() => null)
            throw new Error(j?.error ?? tr('pantalla-barrido.chat.no_abre'))
          }
          setError('')
          const lector = r.body.pipeThrough(new TextDecoderStream()).getReader()
          let resto = ''
          for (;;) {
            const { value, done } = await lector.read()
            if (done) break
            resto += value
            const ls = resto.split('\n')
            resto = ls.pop() ?? ''
            for (const l of ls) {
              if (!l.trim()) continue
              const e = JSON.parse(l)
              if (e.tipo === 'latido') continue
              if (e.tipo === 'todo') setC(e.conversacion)
              else
                setC((x) => {
                  if (!x) return x
                  const trabajando = e.tipo === 'usuario' ? true : e.tipo === 'fin' ? false : x.trabajando
                  // el primer mensaje le pone nombre a la conversación (el motor hace lo mismo al guardarla)
                  const titulo = x.titulo === SIN_TITULO && e.tipo === 'usuario' ? (String(e.texto ?? '').trim().replace(/\s+/g, ' ').slice(0, 59) || 'Imagen') : x.titulo
                  return { ...x, titulo, trabajando, costo: e.tipo === 'fin' ? x.costo + e.costo : x.costo, eventos: juntar(x.eventos, e) }
                })
            }
          }
        } catch (e) {
          if (!vivo) return
          setError(textoDe(e))
        }
        await new Promise((ok) => setTimeout(ok, 1500))
      }
    }
    void conectar()
    return () => {
      vivo = false
      corta.abort()
    }
  }, [app, conv])
  return { c, error }
}

export interface FinVisto { conv: string; /** el último «terminó» de esa conversación; 0: todavía ninguno */ n: number }
/** ¿Acaba de terminar una respuesta? Abrir una conversación con respuestas viejas no cuenta; la primera de una nueva, sí. */
export const terminoAhora = (antes: FinVisto | null, ahora: FinVisto): boolean => antes?.conv === ahora.conv && ahora.n !== antes.n && ahora.n !== 0

/** Las conversaciones de la app y qué IA hay. */
export function useListaChat(app: string) {
  const [l, setL] = useState<ListaChat | null>(null)
  const [error, setError] = useState('')
  const pedido = useRef(0)
  const cargar = useCallback(() => {
    const n = ++pedido.current
    pedir<ListaChat>(`/apps/${app}/chat`).then((x) => n === pedido.current && (setL(x), setError('')), (e) => n === pedido.current && setError(textoDe(e)))
  }, [app])
  useEffect(cargar, [cargar])
  return { l, error, cargar }
}

export const chat = {
  nueva: (app: string, x: { agente: string; modelo: string; permisos: Permisos }) => pedir<ConversacionChat>(`/apps/${app}/chat/nueva`, x),
  enviar: (app: string, conv: string, x: { texto: string; adjuntos: AdjuntoChat[]; agente?: string; modelo?: string; permisos?: Permisos }) => pedir<{ ok: true }>(`/apps/${app}/chat/${conv}/enviar`, x),
  detener: (app: string, conv: string) => pedir(`/apps/${app}/chat/${conv}/detener`, {}),
  permiso: (app: string, conv: string, permiso: string, si: boolean) => pedir(`/apps/${app}/chat/${conv}/permiso`, { permiso, si }),
  deshacer: (app: string, conv: string, cambio: string) => pedir<{ ok: true; archivo: string }>(`/apps/${app}/chat/${conv}/deshacer`, { cambio }),
  borrar: (app: string, conv: string) => pedir<ListaChat>(`/apps/${app}/chat/${conv}/borrar`, {}),
}
