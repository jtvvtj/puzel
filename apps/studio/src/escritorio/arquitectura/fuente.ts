/**
 * De dónde sale el modelo: GET /apps/:id/arquitectura (el motor; docs/arquitectura/contrato.md). Para ver la pantalla sin
 * motor (desarrollo y pruebas) se puede pedir un ejemplo con `localStorage['puzel-arq-ejemplo']`; la pantalla lo avisa.
 */
import { useCallback, useEffect, useState } from 'react'
import { useIdioma } from '@/lib/idioma'
import { pedir, textoDe } from '@/lib/taller'
import { EJEMPLOS, type Ejemplo } from './fixtures'
import type { Arquitectura, ElementoPersona } from './modelo'

export function ejemploPedido(): Ejemplo | null {
  try {
    const x = localStorage.getItem('puzel-arq-ejemplo')
    return x && x in EJEMPLOS ? (x as Ejemplo) : null
  } catch {
    return null
  }
}

export function useArquitectura(app: string) {
  const idioma = useIdioma((s) => s.idioma)
  const [x, setX] = useState<{ app: string; m: Arquitectura | null; error: string; ejemplo: Ejemplo | null }>({ app, m: null, error: '', ejemplo: null })
  const cargar = useCallback(
    (fresco = false) => {
      const ej = ejemploPedido()
      if (ej) return void setX({ app, m: EJEMPLOS[ej](), error: '', ejemplo: ej })
      pedir<Arquitectura>(`/apps/${app}/arquitectura${fresco ? '?fresco=1' : ''}`).then(
        (m) => setX({ app, m, error: '', ejemplo: null }),
        (e) => setX((v) => ({ app, m: v.app === app ? v.m : null, error: textoDe(e), ejemplo: null })),
      )
    },
    // al cambiar de idioma se vuelve a pedir: los textos de notas y flujos vienen traducidos
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [app, idioma],
  )
  useEffect(() => {
    cargar()
  }, [cargar])
  // se vuelve a leer cuando la app cambia (cada cambio queda como una versión en el historial)
  useEffect(() => {
    let antes = -1
    const mira = () =>
      void pedir<{ versiones: number }>(`/apps/${app}/resumen`).then((r) => {
        if (antes >= 0 && r.versiones !== antes) cargar()
        antes = r.versiones
      }, () => {})
    mira()
    const t = setInterval(mira, 5000)
    return () => clearInterval(t)
  }, [app, cargar])
  const mismo = x.app === app
  return {
    m: mismo ? x.m : null,
    error: mismo ? x.error : '',
    ejemplo: mismo ? x.ejemplo : null,
    otraVez: () => cargar(true),
    poner: (m: Arquitectura) => setX({ app, m, error: '', ejemplo: null }),
  }
}

export const agregarElemento = (app: string, elemento: ElementoPersona) => pedir<Arquitectura>(`/apps/${app}/arquitectura`, { accion: 'agregar', elemento })
export const quitarElemento = (app: string, id: string) => pedir<Arquitectura>(`/apps/${app}/arquitectura`, { accion: 'quitar', id })
