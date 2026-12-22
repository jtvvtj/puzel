/** La unión con el programa de escritorio. En el navegador no existe: ahí Puzel funciona sin terminal. */
import { create } from 'zustand'
import type { DelProceso, EstadoT, Escritorio, Que } from './protocolo'
import { t } from '@/lib/idioma'

export const hayEscritorio = () => typeof window !== 'undefined' && !!window.puzelEscritorio
export const pe = (): Escritorio => window.puzelEscritorio!

export const useEstados = create<{ lista: EstadoT[] }>(() => ({ lista: [] }))
const porId = new Map<string, Set<(m: DelProceso) => void>>()
const pedidas = new Map<number, (r: { id?: string; error?: string }) => void>()
const alFin = new Set<(id: string) => void>()
export const alTerminar = (f: (id: string) => void) => (alFin.add(f), () => void alFin.delete(f))
export function alSerDe(id: string, f: (m: DelProceso) => void) {
  const s = porId.get(id) ?? new Set()
  porId.set(id, s.add(f))
  return () => void s.delete(f)
}
let n = 0
let puesta = false
export function conectar() {
  if (puesta || !hayEscritorio()) return
  puesta = true
  pe().alRecibir((m) => {
    if (m.t === 'estados') useEstados.setState({ lista: m.lista })
    else if (m.t === 'abierta') (pedidas.get(m.pide)?.({ id: m.id }), pedidas.delete(m.pide))
    else if (m.t === 'fallo') (pedidas.get(m.pide)?.({ error: m.error }), pedidas.delete(m.pide))
    else if (m.t === 'fin') (alFin.forEach((f) => f(m.id)), porId.delete(m.id))
    else porId.get(m.id)?.forEach((f) => f(m))
  })
  pe().enviar({ t: 'lista' })
}
export function pedirTerminal(que: Que, medida: { cols: number; filas: number }, o: { carpeta?: string; conversacion?: string; libre?: boolean } = {}): Promise<string> {
  const pide = ++n
  return new Promise((ok, mal) => {
    pedidas.set(pide, (r) => (r.id ? ok(r.id) : mal(new Error(r.error ?? t('pantalla-barrido.terminal.no_abre')))))
    pe().enviar({ t: 'abrir', pide, que, ...medida, ...o })
  })
}
