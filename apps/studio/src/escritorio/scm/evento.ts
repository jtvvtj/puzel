/**
 * El aviso «el repositorio cambió» entre las partes del Control de código (vista, árbol, barra, margen, diferencias,
 * línea de tiempo). Lo dispara quien HACE algo que cambia el repo (almacenar, quitar, confirmar, descartar, cambiar de
 * rama, revertir/almacenar un bloque, guardar desde la diferencia, restaurar contenido…); quien lo escucha solo vuelve a
 * LEER (nunca lo dispara al leer), así no hay bucles.
 */
export const SCM_CAMBIO = 'puzel-scm-cambio'

export interface DetalleScm {
  /** la app donde cambió (sin app: todas) */
  app?: string
  /** quien avisa ya puso el `EstadoScm` nuevo en `useGit`: la vista no necesita volver a pedirlo */
  estado?: boolean
}

export function avisarScm(d: DetalleScm = {}) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<DetalleScm>(SCM_CAMBIO, { detail: d }))
}

/** Escucha el aviso; devuelve con qué dejar de escuchar (para el `return` de un `useEffect`). */
export function alCambiarScm(fn: (d: DetalleScm) => void): () => void {
  const f = (e: Event) => fn((e as CustomEvent<DetalleScm | null>).detail ?? {})
  window.addEventListener(SCM_CAMBIO, f)
  return () => window.removeEventListener(SCM_CAMBIO, f)
}

/** ¿Hay que volver a pedir el estado de `app` por este aviso? (no si es de otra app o si ya viene puesto) */
export const pideEstado = (d: DetalleScm, app: string) => (!d.app || d.app === app) && !(d.estado && d.app === app)

/** Abrir un archivo en «Archivos» desde otra parte (p. ej. el aviso de «Volver a este momento»): si Archivos está a la
 *  vista lo abre al tiro (escucha ABRIR_ARCHIVO); si no, queda en sus pestañas guardadas para cuando se abra. */
export const ABRIR_ARCHIVO = 'puzel-abrir-archivo'
export function pedirAbrirArchivo(app: string, ruta: string) {
  try {
    const k = `puzel-pestanas:${app}`
    const antes = JSON.parse(localStorage.getItem(k) ?? 'null') ?? { pestanas: [], activa: null }
    const pestanas: string[] = Array.isArray(antes.pestanas) ? antes.pestanas : []
    localStorage.setItem(k, JSON.stringify({ pestanas: pestanas.includes(ruta) ? pestanas : [...pestanas, ruta].slice(-20), activa: ruta }))
  } catch {}
  window.dispatchEvent(new CustomEvent<{ app: string; ruta: string }>(ABRIR_ARCHIVO, { detail: { app, ruta } }))
}
