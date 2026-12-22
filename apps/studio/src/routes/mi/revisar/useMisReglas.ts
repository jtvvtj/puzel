/**
 * Los datos de «Mis reglas» y sus acciones, compartidos por la lista y por el árbol de Revisar. Si algo falla se guarda lo
 * que dijo el motor junto a la regla (o al formulario), sin borrar lo que ya se veía.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useIdioma } from '@/lib/idioma'
import { pedir, textoDe } from '@/lib/taller'
import type { MisReglas, Prueba } from './mis-reglas-tipos'
import type { Borrador } from './mis-reglas'

export type Haciendo = 'guardar' | 'proponer' | 'aprobar' | 'comprobar' | 'quitar'
/** Para lo que no es de una regla: el formulario de arriba y «Comprobar todas». */
export const NUEVA = '+nueva'
export const TODAS = '+todas'

export function useMisReglas(app: string) {
  const base = `/apps/${app}/mis-reglas`
  const idioma = useIdioma((s) => s.idioma)
  const [datos, setDatos] = useState<MisReglas | null>(null)
  const [error, setError] = useState('')
  const [haciendo, setHaciendo] = useState<Record<string, Haciendo | undefined>>({})
  const [fallos, setFallos] = useState<Record<string, string>>({})
  /** por qué la IA no encontró cómo probar una regla */
  const [explica, setExplica] = useState<Record<string, string>>({})
  // una lectura que salió antes de un cambio no puede pisar lo que dejó ese cambio
  const cambios = useRef(0)

  const recargar = useCallback(async () => {
    const vez = cambios.current
    try {
      const d = await pedir<MisReglas>(base)
      if (vez === cambios.current) (setDatos(d), setError(''))
    } catch (e) {
      if (vez === cambios.current) setError(textoDe(e))
    }
  }, [base])
  useEffect(() => void recargar(), [recargar, idioma])

  const comprobando = !!datos?.comprobando
  useEffect(() => {
    if (!comprobando) return
    const reloj = setInterval(() => void recargar(), 2000)
    return () => clearInterval(reloj)
  }, [comprobando, recargar])

  /** Pide algo al motor marcando a quién le toca. null: falló (y quedó dicho en `fallos`). */
  const hacer = async <T,>(quien: string, que: Haciendo, accion: string, cuerpo: object): Promise<T | null> => {
    setHaciendo((h) => ({ ...h, [quien]: que }))
    setFallos(({ [quien]: _, ...f }) => f)
    try {
      return await pedir<T>(`${base}/${accion}`, cuerpo)
    } catch (e) {
      setFallos((f) => ({ ...f, [quien]: textoDe(e) }))
      return null
    } finally {
      cambios.current++
      setHaciendo(({ [quien]: _, ...h }) => h)
    }
  }
  const poner = (d: MisReglas | null) => (d && (setDatos(d), setError('')), d)

  const proponer = async (regla: string) => {
    setExplica(({ [regla]: _, ...x }) => x)
    const r = await hacer<{ propuesta: Prueba | null; explica: string }>(regla, 'proponer', 'proponer', { regla })
    if (!r) return
    if (r.explica) setExplica((x) => ({ ...x, [regla]: r.explica }))
    setDatos((d) => d && { ...d, reglas: d.reglas.map((x) => (x.id === regla ? { ...x, prueba: r.propuesta ?? undefined } : x)) })
    await recargar()
  }
  const comprobar = async (regla?: string) => poner(await hacer<MisReglas>(regla ?? TODAS, 'comprobar', 'comprobar', regla ? { regla } : {}))

  return {
    datos, error, haciendo, fallos, explica, recargar, proponer, comprobar,
    /** Devuelve el id de la nueva, o null si no se pudo. */
    crear: async (b: Borrador): Promise<string | null> => {
      const antes = new Set(datos?.reglas.map((r) => r.id))
      const d = poner(await hacer<MisReglas>(NUEVA, 'guardar', 'crear', { ...b, texto: b.texto.trim() }))
      return d ? (d.reglas.find((r) => !antes.has(r.id))?.id ?? '') : null
    },
    editar: async (regla: string, c: Partial<Borrador> & { activa?: boolean }) => {
      const d = poner(await hacer<MisReglas>(regla, 'guardar', 'editar', { regla, ...c }))
      if (d && c.texto !== undefined) setExplica(({ [regla]: _, ...x }) => x)
      return d
    },
    quitar: async (regla: string) => poner(await hacer<MisReglas>(regla, 'quitar', 'quitar', { regla })),
    aprobar: async (regla: string, huella: string) => {
      const d = poner(await hacer<MisReglas>(regla, 'aprobar', 'aprobar', { regla, huella }))
      // rechazada: puede que la prueba haya cambiado; se trae la de ahora para leerla de nuevo
      if (!d) await recargar()
      return d
    },
  }
}
export type UsoMisReglas = ReturnType<typeof useMisReglas>
