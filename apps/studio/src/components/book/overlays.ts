/**
 * Estado de los overlays globales del libro (paleta ⌘K y "Guardar en colección").
 * Vive en un módulo sin dependencias pesadas: el AppShell puede abrirlos y montar sus
 * componentes bajo demanda sin cargar el manifest en el bundle principal.
 */
import { create } from 'zustand'

export const usePalette = create<{ open: boolean }>(() => ({ open: false }))
export const openPalette = () => usePalette.setState({ open: true })
export const closePalette = () => usePalette.setState({ open: false })
export const togglePalette = () => usePalette.setState((s) => ({ open: !s.open }))

export const useSave = create<{ ids: string[] | null }>(() => ({ ids: null }))
/** Abre el diálogo para guardar uno o varios componentes (ids "<lib>/<name>"). */
export const openSaveDialog = (ids: string[]) => useSave.setState({ ids: ids.map((id) => id.split('#')[0]!) })
export const closeSaveDialog = () => useSave.setState({ ids: null })
