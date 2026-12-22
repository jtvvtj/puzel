/** Avisa cuando al disco del sistema le queda poco espacio. Solo mira y avisa: no borra ni detiene nada. */
import { statfs } from 'node:fs/promises'
import { homedir } from 'node:os'
import type { Idioma } from './textos'

const GB = 1024 ** 3
/** Bajo esto se avisa. */
export const POCO = 2 * GB
/** Desde aquí se da por recuperado: recién entonces, si vuelve a bajar, se avisa de nuevo. */
export const HOLGADO = 3 * GB
const CADA = 60_000

/**
 * Si toca avisar ahora. `avisado` es si ya se avisó de esta bajada; `libre`, los bytes libres (null: no se pudo medir).
 * Entre POCO y HOLGADO, o sin medición, todo queda como estaba: así no se repite cuando oscila cerca del límite.
 */
export function decide(avisado: boolean, libre: number | null): { avisado: boolean; avisar: boolean } {
  if (libre === null || !Number.isFinite(libre) || libre < 0) return { avisado, avisar: false }
  if (libre < POCO) return { avisado: true, avisar: !avisado }
  return { avisado: avisado && libre < HOLGADO, avisar: false }
}

/** La carpeta cuyo disco se mide: en Windows, la raíz del disco del sistema; en Mac y Linux, tu carpeta personal. */
export function discoDe(plataforma: string = process.platform, env: NodeJS.ProcessEnv = process.env, casa: string = homedir()): string {
  if (plataforma !== 'win32') return casa
  const d = /^[A-Za-z]:/.exec(env.SystemDrive ?? '')?.[0] ?? /^[A-Za-z]:/.exec(casa)?.[0] ?? 'C:'
  return `${d}\\`
}

/** Los bytes que puedes usar en ese disco, o null si no se pudo medir. */
export async function libreEn(carpeta: string): Promise<number | null> {
  try {
    const d = await statfs(carpeta)
    // hay discos que no dicen su tamaño (todo en cero): eso no es estar lleno
    return d.blocks > 0 ? d.bavail * d.bsize : null
  } catch {
    return null
  }
}

/** 1,4 GB · 730 MB. Siempre hacia abajo, para no decir que queda más de lo que hay. */
export function cuanto(bytes: number, idioma: Idioma): string {
  if (bytes < GB) return `${Math.floor(bytes / 1024 ** 2)} MB`
  return `${new Intl.NumberFormat(idioma, { maximumFractionDigits: 1 }).format(Math.floor((bytes / GB) * 10) / 10)} GB`
}

/** Mide al partir y cada minuto, y llama a `avisa` con lo que queda, ya escrito. Devuelve cómo detenerlo. */
export function vigilarEspacio(avisa: (queda: string) => void, idioma: Idioma, mide: () => Promise<number | null> = () => libreEn(discoDe())): () => void {
  let avisado = false
  let midiendo = false
  let fin = false
  const mira = async () => {
    // un disco lento puede tardar más de un minuto: no se juntan mediciones
    if (midiendo || fin) return
    midiendo = true
    try {
      const libre = await mide()
      if (fin) return
      const r = decide(avisado, libre)
      avisado = r.avisado
      if (r.avisar && libre !== null) avisa(cuanto(libre, idioma))
    } catch {
      // medir o avisar falló: no se molesta a nadie por eso
    } finally {
      midiendo = false
    }
  }
  const reloj = setInterval(() => void mira(), CADA)
  reloj.unref()
  void mira()
  return () => {
    fin = true
    clearInterval(reloj)
  }
}
