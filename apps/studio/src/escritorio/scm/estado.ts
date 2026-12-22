/** El estado de Git de cada app (`EstadoScm` del contrato), compartido por la vista, la barra de actividad y la de abajo. */
import { create } from 'zustand'
import { toast } from '@/components/ui'
import { t } from '@/lib/idioma'
import { ErrorScm, hacerScm, leerScm } from './api'
import { avisarScm } from './evento'
import type { Cambio, EstadoScm } from './tipos'

export type VistaLado = 'carpetas' | 'cambios'
interface Git {
  de: Record<string, EstadoScm>
  error: Record<string, string>
  /** la acción que está corriendo ('' = ninguna), como `repository.operations` de VS Code */
  ocupado: string
  /** qué muestra el lado izquierdo de Archivos: el explorador o «Control de código fuente» */
  vista: VistaLado
  cargar: (id: string, traer?: boolean) => Promise<void>
  poner: (id: string, e: EstadoScm) => void
  ponerVista: (v: VistaLado) => void
  /** Una acción del contrato (`scm/<accion>`); si falla se dice en un aviso y devuelve false. */
  hacer: (id: string, accion: string, cuerpo?: object) => Promise<boolean>
  /** Igual, pero el error se lanza (para preguntar «¿forzar?» y reintentar). */
  intentar: (id: string, accion: string, cuerpo?: object) => Promise<EstadoScm>
}
const guardada = (): VistaLado => {
  try {
    return localStorage.getItem('puzel-vista-lado') === 'cambios' ? 'cambios' : 'carpetas'
  } catch {
    return 'carpetas'
  }
}
export const textoError = (x: unknown) => (x instanceof ErrorScm && x.status === 404 ? t('pantalla-scm.aviso.no_disponible') : x instanceof Error ? x.message : String(x))

const enVuelo = new Map<string, Promise<void>>()

export const useGit = create<Git>((set, get) => ({
  de: {},
  error: {},
  ocupado: '',
  vista: guardada(),
  cargar: (id, traer) => {
    // varias partes piden a la vez (vista, árbol, barra, el aviso SCM_CAMBIO): una sola lectura en vuelo por app
    const ya = enVuelo.get(id)
    if (ya && !traer) return ya
    const p: Promise<void> = leerScm<EstadoScm>(id, 'estado', traer ? { traer: 1 } : {}).then(
      (e) => set((s) => ({ de: { ...s.de, [id]: e }, error: { ...s.error, [id]: '' } })),
      (x) => set((s) => ({ error: { ...s.error, [id]: textoError(x) } })),
    ).finally(() => enVuelo.get(id) === p && enVuelo.delete(id))
    enVuelo.set(id, p)
    return p
  },
  poner: (id, e) => set((s) => ({ de: { ...s.de, [id]: e } })),
  ponerVista: (vista) => {
    try {
      localStorage.setItem('puzel-vista-lado', vista)
    } catch {}
    set({ vista })
  },
  intentar: async (id, accion, cuerpo = {}) => {
    set({ ocupado: accion })
    try {
      const e = await hacerScm(id, accion, cuerpo)
      get().poner(id, e)
      // el margen, las diferencias abiertas y la línea de tiempo vuelven a leer (la vista ya tiene el estado nuevo)
      avisarScm({ app: id, estado: true })
      return e
    } finally {
      set({ ocupado: '' })
    }
  },
  hacer: async (id, accion, cuerpo = {}) => {
    if (get().ocupado) return false
    try {
      await get().intentar(id, accion, cuerpo)
      return true
    } catch (x) {
      toast(textoError(x))
      void get().cargar(id)
      return false
    }
  },
}))

/** Todos los cambios de una app, en una lista (para contar o buscar). */
export const todosLos = (e: EstadoScm | undefined): Cambio[] => (e ? [...e.grupos.merge, ...e.grupos.indice, ...e.grupos.arbol, ...e.grupos.sinSeguir] : [])
/** Las ramas de VS Code: 'sync' corre mientras se sincroniza, sube o baja. */
export const sincronizando = (o: string) => o === 'sincronizar' || o === 'subir' || o === 'bajar' || o === 'publicar'
