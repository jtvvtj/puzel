/**
 * Tandas de VERIFY sin acumular disco: por cada app se mide el disco, se descarta si el repo es
 * más grande que `maxSizeMb`, se verifica y se borra su clon (salvo `keep`). Inyectable para tests.
 */
import type { CloneTarget } from './clone'
import type { VerifyResult } from './schema'

export interface BatchDeps {
  resolve: (id: string) => CloneTarget
  verify: (t: CloneTarget) => VerifyResult
  /** Guarda el resultado en el YAML de la app. */
  persist: (t: CloneTarget, v: VerifyResult) => void
  /** Borra el clon de la app (vendor-apps/<id>). */
  removeClone: (t: CloneTarget) => void
  /** Bytes libres en el disco del clon (null = desconocido). */
  freeBytes: () => number | null
  /** Tamaño del repo en KB según GitHub (null = desconocido). */
  repoSizeKb: (t: CloneTarget) => Promise<number | null>
  log: (m: string) => void
}

export interface BatchOpts {
  minFreeBytes: number
  /** Repos más grandes que esto se saltan (MB, según GitHub). */
  maxSizeMb?: number
  /** Conservar los clones al terminar (por defecto se borran). */
  keep?: boolean
  /** Máximo de apps intentadas (verificadas o con error); las saltadas por tamaño no cuentan. */
  limit?: number
}

export type BatchOutcome =
  | { id: string; kind: 'verified'; result: VerifyResult }
  | { id: string; kind: 'skipped'; reason: string }
  | { id: string; kind: 'error'; message: string }

export interface BatchSummary {
  outcomes: BatchOutcome[]
  /** La tanda se detuvo antes de terminar (disco insuficiente). */
  stoppedForDisk: boolean
}

const gib = (b: number) => (b / 1024 ** 3).toFixed(2)

export async function runVerifyBatch(ids: string[], opts: BatchOpts, d: BatchDeps): Promise<BatchSummary> {
  const outcomes: BatchOutcome[] = []
  let attempted = 0
  for (const id of ids) {
    if (opts.limit != null && attempted >= opts.limit) break
    const free = d.freeBytes()
    if (free != null && free < opts.minFreeBytes) {
      d.log(`⏹ disco insuficiente antes de ${id}: ${gib(free)} GiB libres < ${gib(opts.minFreeBytes)} GiB; tanda detenida`)
      return { outcomes, stoppedForDisk: true }
    }
    let t: CloneTarget
    try {
      t = d.resolve(id)
    } catch (e) {
      outcomes.push({ id, kind: 'error', message: (e as Error).message.split('\n')[0] ?? '' })
      continue
    }
    if (opts.maxSizeMb != null) {
      const kb = await d.repoSizeKb(t)
      if (kb != null && kb > opts.maxSizeMb * 1024) {
        const reason = `repo de ${Math.round(kb / 1024)} MB > ${opts.maxSizeMb} MB`
        d.log(`  ⤼ ${id}: ${reason}, se salta`)
        outcomes.push({ id, kind: 'skipped', reason })
        continue
      }
    }
    d.log(`▶ verify ${id}`)
    attempted++
    try {
      const result = d.verify(t)
      d.persist(t, result)
      outcomes.push({ id, kind: 'verified', result })
    } catch (e) {
      const message = (e as Error).message.split('\n')[0] ?? ''
      outcomes.push({ id, kind: 'error', message })
      if (message.startsWith('disco casi lleno')) {
        if (!opts.keep) d.removeClone(t)
        return { outcomes, stoppedForDisk: true }
      }
    }
    if (!opts.keep) {
      d.removeClone(t)
      d.log(`  🧹 clon de ${id} borrado`)
    }
  }
  return { outcomes, stoppedForDisk: false }
}
