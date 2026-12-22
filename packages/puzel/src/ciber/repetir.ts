/**
 * `repetirAtaque`: convierte cada hallazgo del último ataque en una prueba fija (sin IA, comprobar/ataques-fijas.ts)
 * y las corre contra la app arreglada. El resultado queda en `.puzel/estado.json` (`ataquesFijos`), el informe del
 * ataque se actualiza (lo que ya no entra queda «arreglado») y `comprobar` las repite de ahora en adelante.
 */
import { join, resolve } from 'node:path'
import { updateEstado, readEstado, type EstadoRegla } from '../estado'
import { t as tr } from '../idioma'
import { correrAtaquesFijos } from '../comprobar/ataques-fijas'
import { claveHallazgo, guardarFijas, leerAtaque, leerFijas, leerInforme, ultimoInforme, escribirJson, ATAQUES } from './registro'
import type { Hallazgo, ResumenAtaque } from './tipos'

export interface Repetida {
  resultados: Record<number, EstadoRegla>
  hallazgos: Hallazgo[]
  ataque: ResumenAtaque | null
  /** las líneas para la terminal */
  lineas: string[]
}

/** Los hallazgos que quedaron como pruebas fijas: los guardados, o los del ataque pedido. */
export function hallazgosFijos(dirIn: string, id?: string): Hallazgo[] {
  const dir = resolve(dirIn)
  if (!id) return leerFijas(dir)
  return (id === 'actual' ? leerAtaque(dir) : leerInforme(dir, id))?.hallazgos ?? leerFijas(dir)
}

/**
 * Repite SOLO las pruebas fijas (sin IA). `id`: de qué ataque (por defecto, el último informe o el vivo).
 */
export async function repetirAtaque(dirIn: string, id?: string): Promise<Repetida> {
  const dir = resolve(dirIn)
  const ataque = id ? (id === 'actual' ? leerAtaque(dir) : leerInforme(dir, id)) : ultimoInforme(dir)
  const hallazgos = hallazgosFijos(dir)
  const resultados = hallazgos.length ? await correrAtaquesFijos(dir, hallazgos) : {}
  anotarFijas(dir, resultados)
  const lineas: string[] = hallazgos.length ? [tr('ciber.repetir.titulo', { n: hallazgos.length })] : [tr('ciber.repetir.sin_hallazgos')]
  for (const h of hallazgos) {
    const r = resultados[h.n]
    if (r?.estado === 'cumple') lineas.push(tr('ciber.repetir.ya_no', { titulo: h.titulo }))
    else if (r?.estado === 'falta') lineas.push(tr('ciber.repetir.sigue', { titulo: h.titulo }))
    else lineas.push(tr('ciber.repetir.mano', { titulo: h.titulo, detalle: r?.detalle ?? '' }))
  }
  // lo que ya no entra queda «arreglado» en el informe del ataque
  const informe = id ? (id === 'actual' ? leerAtaque(dir) : leerInforme(dir, id)) : ataque
  if (informe) {
    // se cruza por título+evidencia, no por número (el número puede diferir entre el informe y las fijas)
    const porClave = new Map(hallazgos.map((h) => [claveHallazgo(h), resultados[h.n]]))
    const nuevos = informesActualiza(informe, porClave)
    escribirJson(dir, join(ATAQUES, informe.id, 'informe.json'), nuevos)
  }
  return { resultados, hallazgos, ataque: informe, lineas }
}

function informesActualiza(informe: ResumenAtaque, porClave: Map<string, EstadoRegla | undefined>): ResumenAtaque {
  return {
    ...informe,
    hallazgos: informe.hallazgos.map((h) => {
      if (h.estado === 'descartado') return h
      const r = porClave.get(claveHallazgo(h))?.estado
      return r === 'cumple' ? { ...h, estado: h.estado === 'verificado' ? h.estado : ('arreglado' as const) } : r === 'falta' ? { ...h, estado: 'nuevo' as const, repetible: true } : h
    }),
  }
}

/**
 * Anota los resultados: lo que no se pudo comprobar no borra una falla conocida (seguiría frenando la publicación), y
 * lo que la prueba detectó queda como repetible. `resultados` va por el número de las pruebas fijas guardadas.
 */
export function anotarFijas(dir: string, resultados: Record<number, EstadoRegla>): void {
  const hs = leerFijas(dir)
  const vigentes = new Set(hs.map((h) => String(h.n)))
  updateEstado(dir, (e) => {
    const antes = e.ataquesFijos ?? {}
    const juntos = { ...antes, ...Object.fromEntries(Object.entries(resultados).filter(([n, r]) => !(r.estado === 'no_comprobada' && antes[Number(n)]?.estado === 'falta'))) }
    e.ataquesFijos = Object.fromEntries(Object.entries(juntos).filter(([n]) => vigentes.has(n))) as Record<number, EstadoRegla>
  })
  if (hs.some((h) => resultados[h.n]?.estado === 'falta' && !h.repetible))
    try {
      guardarFijas(dir, hs.map((h) => (resultados[h.n]?.estado === 'falta' ? { ...h, repetible: true } : h)))
    } catch {} // el asistente que arma la app corre `comprobar` sin poder escribir aquí: lo anota la próxima de Puzel
}

/** La persona dice que no es una falla (por ejemplo, un catálogo que sí es público): deja de frenar y no se vuelve a probar. */
export function descartarHallazgo(dir: string, h: Hallazgo): void {
  const k = claveHallazgo(h)
  guardarFijas(dir, leerFijas(dir).filter((x) => claveHallazgo(x) !== k))
  anotarFijas(dir, {})
  const informe = ultimoInforme(dir)
  if (informe) escribirJson(dir, join(ATAQUES, informe.id, 'informe.json'), { ...informe, hallazgos: informe.hallazgos.map((x) => (claveHallazgo(x) === k ? { ...x, estado: 'descartado' as const } : x)) })
}

/** Las que `comprobar` corre al final: guardadas en `.puzel/ataques/fijas.json`. */
export async function correrFijasGuardadas(dir: string): Promise<Record<number, EstadoRegla>> {
  const hs = leerFijas(dir)
  if (!hs.length) return {}
  const resultados = await correrAtaquesFijos(dir, hs)
  anotarFijas(dir, resultados)
  return resultados
}

/** Para el gate de publicar: los hallazgos que volvieron a entrar (estado 'falta'), con su detalle. */
export function fijasQueVolvieron(dirIn: string): { n: number; detalle: string }[] {
  const dir = resolve(dirIn)
  const fijas = readEstado(dir)?.ataquesFijos ?? {}
  const volvieron = Object.entries(fijas)
    .filter(([, f]) => f.estado === 'falta')
    .map(([n, f]) => ({ n: Number(n), detalle: f.detalle }))
  // una falla que sí se repetía y ya no figura: alguien borró el resultado, no se arregló
  const borradas = leerFijas(dir).filter((h) => h.repetible === true && !fijas[h.n])
  return [...volvieron, ...borradas.map((h) => ({ n: h.n, detalle: tr('ciber.fijas.no_pudo', { evidencia: h.evidencia }) }))]
}
