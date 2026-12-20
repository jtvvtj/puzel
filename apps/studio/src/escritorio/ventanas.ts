/** Las ventanas flotantes: dónde está cada una, su tamaño y qué terminales tiene en sus pestañas. */
import { create } from 'zustand'
import { useAjustes } from './ajustes'
import { alTerminar, pedirTerminal } from './conexion'
import type { Que } from './protocolo'
import { tomar, Vista } from './vista'

export interface Caja { x: number; y: number; w: number; h: number }
export type Lado = 'medio' | 'arriba' | 'abajo' | 'izquierda' | 'derecha'
export const LADOS: [Lado, string][] = [['medio', 'Al medio'], ['arriba', 'Arriba'], ['abajo', 'Abajo'], ['izquierda', 'A la izquierda'], ['derecha', 'A la derecha']]
export interface VentanaT extends Caja { clave: number; ids: string[]; activa: string | null; grande: boolean; anclada?: Lado | null; tam?: number }
export const MIN = { w: 380, h: 240 }
const DONDE = 'puzel-terminal'
const ANCLA = 'puzel-terminal-ancla'
/** Cómo la dejó la última vez: la próxima que se abre parte igual. */
export const anclaGuardada = (): { anclada: Lado | null; tam: number } => {
  try {
    const x = JSON.parse(localStorage.getItem(ANCLA) ?? 'null') as { anclada: Lado | null; tam: number } | null
    return x && (x.anclada === null || ['medio', 'arriba', 'abajo', 'izquierda', 'derecha'].includes(x.anclada)) && Number.isFinite(x.tam) ? x : { anclada: null, tam: 320 }
  } catch {
    return { anclada: null, tam: 320 }
  }
}
/** Las vistas dibujadas en esta página, por terminal. */
export const vistas = new Map<string, Vista>()
// para las pruebas: leer lo que hay dibujado. Es de esta misma página; nadie de afuera llega a ella
if (typeof window !== 'undefined') Object.assign(window, { __vistas: vistas })
let clave = 0

const leida = (): Caja | null => {
  try {
    const c = JSON.parse(localStorage.getItem(DONDE) ?? 'null') as Caja | null
    return c && [c.x, c.y, c.w, c.h].every(Number.isFinite) ? c : null
  } catch {
    return null
  }
}
const recuerda = (c: Caja) => {
  try {
    localStorage.setItem(DONDE, JSON.stringify({ x: c.x, y: c.y, w: c.w, h: c.h }))
  } catch {}
}
/** Siempre queda un pedazo de la barra a la vista, para poder agarrarla. */
export const dentro = (c: Caja): Caja => {
  const w = Math.max(MIN.w, Math.min(c.w, innerWidth))
  const h = Math.max(MIN.h, Math.min(c.h, innerHeight - 40))
  return { w, h, x: Math.max(140 - w, Math.min(c.x, innerWidth - 140)), y: Math.max(0, Math.min(c.y, innerHeight - 50)) }
}
/** Al abrir se ve entera, aunque la última vez haya quedado casi afuera. */
const entera = (c: Caja): Caja => {
  const d = dentro(c)
  return { ...d, x: Math.max(0, Math.min(d.x, innerWidth - d.w)), y: Math.max(0, Math.min(d.y, innerHeight - d.h)) }
}
/** Al medio de verdad, con espacio arriba y abajo. */
const alMedio = (): Caja => {
  const w = Math.min(800, innerWidth - 120)
  const h = Math.min(500, innerHeight - 260)
  return { w, h, x: Math.round((innerWidth - w) / 2), y: Math.round((innerHeight - h) / 2) }
}
interface Estado {
  ventanas: VentanaT[]
  escondidas: boolean
  error: string
  poner: (clave: number, c: Partial<VentanaT>) => void
  alFrente: (clave: number) => void
  abrir: (que: Que, o?: { en?: number; aparte?: boolean; carpeta?: string; conversacion?: string }) => Promise<string | null>
  recibir: (ids: string[]) => void
  quitar: (id: string) => void
  mostrar: (id?: string) => void
  esconder: (si: boolean) => void
  centrar: (clave: number) => void
}
export const useVentanas = create<Estado>((set, get) => ({
  ventanas: [],
  escondidas: false,
  error: '',
  poner: (k, c) => {
    set((s) => ({ ventanas: s.ventanas.map((v) => (v.clave === k ? { ...v, ...c } : v)) }))
    const v = get().ventanas.find((x) => x.clave === k)
    if (v && !v.grande && !v.anclada) recuerda(v)
    if (v && ('anclada' in c || 'tam' in c)) {
      // solo una anclada a la vez: si se ancla otra, la anterior vuelve a flotar
      if (c.anclada) set((s) => ({ ventanas: s.ventanas.map((w) => (w.clave !== k && w.anclada ? { ...w, anclada: null } : w)) }))
      try {
        localStorage.setItem(ANCLA, JSON.stringify({ anclada: v.anclada ?? null, tam: v.tam ?? 320 }))
      } catch {}
    }
  },
  alFrente: (k) => {
    const { ventanas } = get()
    if (ventanas.at(-1)?.clave !== k) set({ ventanas: [...ventanas.filter((v) => v.clave !== k), ...ventanas.filter((v) => v.clave === k)] })
  },
  abrir: async (que, o = {}) => {
    const s = get()
    const en = o.aparte ? undefined : (s.ventanas.find((v) => v.clave === o.en) ?? s.ventanas.at(-1))
    const ultima = s.ventanas.at(-1)
    // la ventana aparece antes de que conteste el programa: se siente inmediata
    const yaAnclada = s.ventanas.some((x) => x.anclada)
    const g = anclaGuardada()
    const v: VentanaT = en ?? { clave: ++clave, ids: [], activa: null, grande: false, ...(yaAnclada ? {} : { anclada: g.anclada, tam: g.tam }), ...entera(ultima ? { ...ultima, x: ultima.x + 36, y: ultima.y + 36 } : (leida() ?? alMedio())) }
    const vista = tomar()
    const provisoria = `nueva-${Math.random().toString(36).slice(2)}`
    vistas.set(provisoria, vista)
    const con = { ...v, ids: [...v.ids, provisoria], activa: provisoria }
    set({ escondidas: false, error: '', ventanas: [...s.ventanas.filter((x) => x.clave !== v.clave), con] })
    // recién dibujada ya sabe cuántas letras caben
    await new Promise((ok) => setTimeout(ok))
    try {
      const id = await pedirTerminal(que, vista.medida(), { carpeta: o.carpeta, conversacion: o.conversacion, libre: !useAjustes.getState().soloApp })
      vistas.delete(provisoria)
      vistas.set(id, vista)
      vista.une(id)
      set((z) => ({ ventanas: z.ventanas.map((x) => ({ ...x, ids: x.ids.map((i) => (i === provisoria ? id : i)), activa: x.activa === provisoria ? id : x.activa })) }))
      return id
    } catch (e) {
      get().quitar(provisoria)
      set({ error: e instanceof Error ? e.message : 'No pude abrir la terminal.' })
      return null
    }
  },
  recibir: (ids) => {
    if (!ids.length) return
    for (const id of ids) {
      if (vistas.has(id)) continue
      const v = tomar()
      vistas.set(id, v)
    }
    const { ventanas } = get()
    const v = { clave: ++clave, ids, activa: ids[0]!, grande: false, ...entera(leida() ?? alMedio()) }
    set({ escondidas: false, ventanas: [...ventanas, v] })
    setTimeout(() => ids.forEach((id) => vistas.get(id)?.une(id)))
  },
  quitar: (id) => {
    vistas.get(id)?.tira()
    vistas.delete(id)
    set((s) => ({
      ventanas: s.ventanas.flatMap((v) => {
        if (!v.ids.includes(id)) return [v]
        const ids = v.ids.filter((i) => i !== id)
        return ids.length ? [{ ...v, ids, activa: v.activa === id ? ids[Math.max(0, v.ids.indexOf(id) - 1)]! : v.activa }] : []
      }),
    }))
  },
  mostrar: (id) => {
    set((s) => ({ escondidas: false, ventanas: id ? s.ventanas.map((v) => (v.ids.includes(id) ? { ...v, activa: id } : v)).sort((a, b) => Number(a.ids.includes(id)) - Number(b.ids.includes(id))) : s.ventanas }))
  },
  esconder: (escondidas) => set({ escondidas }),
  centrar: (k) => get().poner(k, { ...alMedio(), grande: false }),
}))
alTerminar((id) => useVentanas.getState().quitar(id))
