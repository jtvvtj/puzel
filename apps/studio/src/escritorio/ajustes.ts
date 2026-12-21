/** Lo que la persona elige en Ajustes. Se guarda en este computador. */
import { create } from 'zustand'
import { useTheme } from '@/lib/theme'
import { hayEscritorio, pe } from './conexion'

export interface AjustesT {
  colores: 'auto' | 'oscuro' | 'claro'
  letra: 1 | 1.15 | 1.3
  agente: 'claude' | 'opencode' | 'codex'
  /** tecla de la terminal, tal como la manda el teclado */
  tecla: { ctrl: boolean; alt: boolean; shift: boolean; code: string; dice: string }
  avisar: boolean
  /** Claude Code y OpenCode abren viendo solo la carpeta de la app */
  soloApp: boolean
  /** el aviso de abajo cuando hay muchos cambios que no están en GitHub */
  avisoGitHub: boolean
}
const CLAVE = 'puzel-ajustes'
const DE_FABRICA: AjustesT = { colores: 'oscuro', letra: 1, agente: 'claude', tecla: { ctrl: true, alt: false, shift: false, code: 'Semicolon', dice: 'ñ' }, avisar: true, soloApp: true, avisoGitHub: true }
/** La IA que eligió al instalar llega una vez, en la dirección. */
const elegida = (): Partial<AjustesT> => {
  const ia = new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('ia')
  return ia === 'claude' || ia === 'opencode' || ia === 'codex' ? ({ agente: ia } as const) : {}
}
const leidos = (): AjustesT => {
  try {
    return { ...DE_FABRICA, ...(JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<AjustesT>), ...elegida() }
  } catch {
    return DE_FABRICA
  }
}
export const useAjustes = create<AjustesT & { poner: (x: Partial<AjustesT>) => void }>((set, get) => ({
  ...leidos(),
  poner: (x) => {
    set(x)
    const { poner: _, ...todo } = get()
    try {
      localStorage.setItem(CLAVE, JSON.stringify(todo))
    } catch {}
    aplicar()
  },
}))
const oscuroSistema = () => matchMedia('(prefers-color-scheme: dark)').matches
export function aplicar() {
  const e = elegida()
  if (e.agente) {
    history.replaceState(history.state, '', location.pathname)
    return useAjustes.getState().poner(e)
  }
  const { colores, letra } = useAjustes.getState()
  const quiere = colores === 'auto' ? (oscuroSistema() ? 'dark' : 'light') : colores === 'oscuro' ? 'dark' : 'light'
  const t = useTheme.getState()
  if (t.theme !== quiere) t.toggle()
  if (hayEscritorio()) pe().zoom(letra)
}
export function esTecla(e: KeyboardEvent): boolean {
  const { tecla: t } = useAjustes.getState()
  return e.ctrlKey === t.ctrl && e.altKey === t.alt && e.shiftKey === t.shift && e.code === t.code
}
