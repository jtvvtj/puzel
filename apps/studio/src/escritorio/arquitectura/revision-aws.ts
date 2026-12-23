/**
 * «Revisar con las reglas de AWS»: los datos de la pantalla. Los tipos son los de packages/puzel/src/revision-aws/tipos.ts
 * (no se importan entre paquetes); lo que devuelve el motor ya viene revisado y se muestra siempre como texto.
 */
import { useCallback, useEffect, useState } from 'react'
import type { Variables } from '@/lib/idioma'
import { pedir, textoDe } from '@/lib/taller'
import type { Evidencia } from './modelo'

export type Forma = 'rapida' | 'tema' | 'completa'
export type Gravedad = 'critica' | 'alta' | 'media' | 'baja'
export type Cuando = 'primero' | 'planificar' | 'esperar'
export type EstadoPractica = 'cumple' | 'a_medias' | 'falta' | 'no_aplica' | 'no_se_sabe'
export interface Punto {
  id: string
  gravedad: Gravedad
  cuando: Cuando
  titulo: string
  que: string
  porque: string
  arreglo: string
  practicas: { id: string; titulo: string; url: string }[]
  lugares: Evidencia[]
  ordenes?: true
}
export interface Practica { id: string; titulo: string; url: string; pilar: string; estado: EstadoPractica; nota: string }
export interface Revision {
  plan: { id: string; creado: string; forma: Forma; tema?: string; modelo: string; gastoUsd: number; minutos: number }
  estado: 'preparando' | 'corriendo' | 'termino' | 'parcial' | 'fallo'
  motivo?: string
  detalle?: string
  minutos: number
  gastoUsd: number
  gastoReal: boolean
  puntos: Punto[]
  practicas: Practica[]
  alcance: { total: number; paginas: number }
  descartados: number
  app: { cortado: boolean }
  cuando: string
}
export interface Estimado { usd: number | null; minutos: number }
export interface DatosRevision {
  usa: boolean
  revision: Revision | null
  anterior: Revision | null
  cambio: boolean
  temas: string[]
  /** modelo → 'rapida' | 'completa' | id del tema → costo aproximado */
  costos: Record<string, Record<string, Estimado>>
}
export interface Pedido { forma: Forma; tema?: string; modelo: string; gastoUsd: number; minutos: number }

export const corriendo = (r: Revision | null | undefined) => r?.estado === 'preparando' || r?.estado === 'corriendo'
export const conAlgo = (r: Revision | null | undefined) => !!r && r.puntos.length + r.practicas.length > 0
export const ORDEN_CUANDO: Cuando[] = ['primero', 'planificar', 'esperar']
export const ORDEN_ESTADO: EstadoPractica[] = ['falta', 'a_medias', 'no_se_sabe', 'cumple', 'no_aplica']
export const GASTOS = [0.2, 0.5, 1, 2, 5, 10, 20]
export const MINUTOS = [10, 20, 30, 60, 120, 240]
/** Los topes con que parte cada forma. */
export const TOPES: Record<Forma, { gastoUsd: number; minutos: number }> = { rapida: { gastoUsd: 0.5, minutos: 20 }, tema: { gastoUsd: 1, minutos: 60 }, completa: { gastoUsd: 5, minutos: 240 } }
/** «0,03», «1,2»: dos cifras que digan algo, sin fingir exactitud. */
export const dolares = (n: number, idioma: string) => (n > 0 && n < 0.01 ? '<' : '') + new Intl.NumberFormat(idioma, { maximumFractionDigits: 2 }).format(n > 0 ? Math.max(0.01, n) : 0)
/** Un enlace solo se abre si es de la documentación de AWS. */
export const esDeAws = (url: string) => url.startsWith('https://docs.aws.amazon.com/')

/** El mensaje que queda escrito en el chat. Lo que escribió la otra IA va entre comillas que no puede cerrar. */
export function pedidoDe(p: Punto, t: (clave: string, v?: Variables) => string): string {
  const dato = (x: string) => x.replace(/[«»“”"]/g, "'")
  return [
    t('revision-aws.pedido'),
    '',
    t('revision-aws.pedido.problema', { x: dato(p.titulo) }),
    t('revision-aws.pedido.que', { x: dato(p.que) }),
    ...(p.arreglo ? [t('revision-aws.pedido.arreglo', { x: dato(p.arreglo) })] : []),
    t('revision-aws.pedido.donde', { x: p.lugares.map((l) => `«${dato(l.archivo)}:${l.linea}»`).join(', ') }),
    ...(p.practicas.length ? [t('revision-aws.pedido.guia', { x: p.practicas.map((x) => `${x.id} ${x.url}`).join(', ') })] : []),
    '',
    t('revision-aws.pedido.no'),
  ].join('\n')
}

/** La revisión de una app; mientras corre, pregunta cada pocos segundos. `null`: todavía no se sabe (o el motor no contesta). */
export function useRevisionAws(app: string) {
  const ruta = `/apps/${app}/revision-aws`
  const [x, setX] = useState<{ app: string; d: DatosRevision | null }>({ app, d: null })
  const cargar = useCallback(() => pedir<DatosRevision>(ruta).then((d) => setX({ app, d }), () => {}), [app, ruta])
  useEffect(() => void cargar(), [cargar])
  const d = x.app === app ? x.d : null
  const anda = corriendo(d?.revision)
  useEffect(() => {
    if (!anda) return
    const reloj = setInterval(() => {
      pedir<{ revision: Revision | null }>(`${ruta}?avance=1`).then(({ revision }) => {
        if (corriendo(revision)) setX((v) => (v.d ? { ...v, d: { ...v.d, revision } } : v))
        else void cargar()
      }, () => {})
    }, 3000)
    return () => clearInterval(reloj)
  }, [anda, ruta, cargar])
  /** '' si resultó; si no, qué dijo el motor. */
  const mandar = (cuerpo: object) => pedir(ruta, cuerpo).then(() => cargar().then(() => ''), textoDe)
  return { d, empezar: (p: Pedido) => mandar({ accion: 'empezar', ...p }), parar: () => mandar({ accion: 'parar' }) }
}
