/** Habla con el taller de Puzel (otro proceso de este computador, ver taller-plugin.ts). */
import { nombres, t, useIdioma } from './idioma'
import { useCallback, useEffect, useState } from 'react'
import { create } from 'zustand'
import type { ResumenEquipo } from './dos-ia'

export type Fase = 'trabajando' | 'probando' | 'lista' | 'con_pendientes' | 'detenida' | 'fallo'
export interface Opciones {
  tipos: { id: string; titulo: string; ejemplo: string; funciones: string[]; grandes: string[] }[]
  estilos: { id: string; titulo: string }[]
  constructores: { agente: string; programa: string; modelo: string; titulo: string; /** de qué cupo gasta: dos iguales se acaban juntas */ cupo?: string }[]
  /** el tope de gasto de Ajustes, en dólares */
  tope?: number
  carpeta: string
  impedimento: string
}
export interface Detalle { donde: string; que: string }
export interface Resumen {
  id: string
  /** una carpeta tuya, abierta donde está */
  abierta?: boolean
  nombre: string
  tipo: string
  fase: Fase
  paso: number
  ahora: string
  reglas: { cumple: number; total: number } | null
  costo: number
  cambios?: string[]
  error: string
  agente: string
  modelo: string
  hecha: boolean
  aMedias: string
  lento: boolean
  base?: { paginas: number; original: { repo: string; autor: string } }
  origen?: { repo: string }
  /** se detuvo a esperar a la persona: «copia» (mirar la copia y decir si se arregla) o «gasto» (llegó al tope) */
  pausa?: string
  /** el trabajo de dos IA de esta app, si tiene o tuvo uno */
  equipo?: ResumenEquipo | null
  detalles: Detalle[]
  /** mientras trabaja: en qué paso va, de cuántos, y cuánto falta («faltan ~5 min aprox.») */
  avance?: { proceso: string; n: number; de: number; falta: string; minutos: number | null } | null
}
export type Presupuesto =
  | { que: 'lista' | 'sin-datos'; dice: string }
  | { que: 'estimado'; costo: [number, number]; minutos: [number, number]; parecidas: number; mismaIA: boolean; dice: string }
export interface Version { id: string; cuando: string; texto: string; foto: boolean; quien?: string; archivos?: string[] }
export interface AppT extends Resumen {
  carpeta: string
  pasos: string[]
  /** los pasos que se muestran, con su índice: la misma lista de la que sale «paso n de m» en la barra de abajo */
  etapas?: { texto: string; paso: number }[]
  pausa?: string
  distinta?: { parecido: number; copia: string } | null
  /** la copia sin IA: lo que tiene en frases simples, y cuánto costaría arreglarla con cada modelo */
  enSimple?: string[]
  presupuestos?: Record<string, Presupuesto>
  alEmpezar?: string
  avisoGasto: string
  charla: { de: 'tu' | 'puzel'; texto: string; cuando: string; version?: string }[]
  versiones: Version[]
  porAceptar?: { antes: string; ahora: string } | null
  conserva: { repo: string; autor: string; licencia: string; paginas: string[]; quitado: { que: string; pidio: string }[] } | null
  pendientes: { n: number; regla: string; falta: boolean }[]
  vista?: { url: string; admin: { email: string; clave: string } | null; correos: { para: string; asunto: string; texto: string }[] }
}

const CABECERA = { 'x-puzel-action': 'taller' }
export async function pedir<T>(ruta: string, cuerpo?: object): Promise<T> {
  const r = await fetch(`/__puzel/taller${ruta}`, { method: cuerpo ? 'POST' : 'GET', headers: { ...CABECERA, 'x-puzel-idioma': useIdioma.getState().idioma, 'content-type': 'application/json' }, body: cuerpo && JSON.stringify(cuerpo) }).catch(() => null)
  const j = await r?.json().catch(() => null)
  if (!r?.ok || !j) throw new ErrorTaller(j?.error ?? t('pantalla-barrido.studio.no_responde'), typeof j?.detalle === 'string' ? j.detalle : '')
  return j as T
}
/** Un error del motor: lo que se le dice a la persona y, aparte, lo técnico (lo que dijo el programa) para mostrarlo plegado. */
export class ErrorTaller extends Error {
  constructor(mensaje: string, readonly detalle = '') {
    super(mensaje)
  }
}
export const textoDe = (e: unknown) => (e instanceof Error ? e.message : t('motor-barrido.pedido.fallo'))
export const detalleDe = (e: unknown) => (e instanceof ErrorTaller ? e.detalle : '')
export const ESTADO = nombres<Fase>('pantalla-barrido.fase', ['trabajando', 'probando', 'lista', 'con_pendientes', 'detenida', 'fallo'])
export const andando = (f?: Fase) => f === 'trabajando' || f === 'probando'

/** Algo que se pide una vez, con su error y cómo pedirlo de nuevo. */
export function useDatos<T>(ruta: string | null) {
  const [x, setX] = useState<{ ruta: string | null; datos: T | null; error: string }>({ ruta, datos: null, error: '' })
  // al cambiar de idioma se vuelve a pedir: lo que arma el motor (tipos, avisos, diagnósticos) viene en ese idioma
  const idioma = useIdioma((s) => s.idioma)
  const pedirlo = useCallback(() => {
    if (ruta) pedir<T>(ruta).then((datos) => setX({ ruta, datos, error: '' }), (e) => setX({ ruta, datos: null, error: textoDe(e) }))
  }, [ruta, idioma])
  useEffect(pedirlo, [pedirlo])
  return { datos: x.ruta === ruta ? x.datos : null, error: x.ruta === ruta ? x.error : '', otraVez: pedirlo }
}

/** Las fotos piden la misma cabecera que lo demás: por eso no van directo en <img src>. */
const fotos = new Map<string, string | null>()
/** undefined: todavía se está sacando. */
const traer = async (ruta: string): Promise<string | null | undefined> => {
  if (fotos.has(ruta)) return fotos.get(ruta)
  const r = await fetch(`/__puzel/taller${ruta}`, { headers: { ...CABECERA, 'x-puzel-idioma': useIdioma.getState().idioma } }).catch(() => null)
  if (r?.status === 202) return undefined
  // 204: no hay foto (es normal; se muestra el respaldo)
  const u = r?.ok && r.status !== 204 ? URL.createObjectURL(await r.blob()) : null
  fotos.set(ruta, u)
  return u
}
export function useFoto(ruta: string | null): string | null | undefined {
  const [u, setU] = useState<{ ruta: string | null; url: string | null | undefined }>({ ruta, url: undefined })
  useEffect(() => {
    let vivo = true
    let reloj: ReturnType<typeof setTimeout>
    // mientras no esté lista se vuelve a preguntar; si la persona se va de la página, se deja de pedir
    const ver = () => {
      if (ruta) void traer(ruta).then((url) => vivo && (url === undefined ? (reloj = setTimeout(ver, 1500)) : setU({ ruta, url })))
    }
    ver()
    return () => ((vivo = false), clearTimeout(reloj))
  }, [ruta])
  return ruta === null ? null : u.ruta === ruta ? u.url : undefined
}

/** La app con que se está trabajando: la comparten todas las páginas de «Mi app». */
const CLAVE = 'puzel-app'
const leida = () => {
  try {
    return localStorage.getItem(CLAVE)
  } catch {
    return null
  }
}
interface Mia { apps: Resumen[] | null; error: string; id: string | null; elegir: (id: string | null) => void; cargar: () => Promise<void> }
export const useMia = create<Mia>((set, get) => ({
  apps: null,
  error: '',
  id: leida(),
  elegir: (id) => {
    try {
      if (id) localStorage.setItem(CLAVE, id)
      else localStorage.removeItem(CLAVE)
    } catch {}
    set({ id })
  },
  cargar: async () => {
    try {
      const apps = await pedir<Resumen[]>('/apps')
      const { id, elegir } = get()
      if (!apps.some((a) => a.id === id)) elegir(apps[0]?.id ?? null)
      set({ apps, error: '' })
    } catch (e) {
      set({ apps: get().apps ?? [], error: textoDe(e) })
    }
  },
}))

/** Un cambio que otra página dejó escrito para la conversación. Nunca se envía solo. */
export const useBorrador = create<{ texto: string; escribir: (t: string) => void }>((set) => ({ texto: '', escribir: (texto) => set({ texto }) }))
