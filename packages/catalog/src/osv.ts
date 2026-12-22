/**
 * Vulnerabilidades conocidas por repo: SBOM del grafo de dependencias de GitHub (SPDX) →
 * OSV querybatch (solo versiones exactas, p. ej. las de lockfiles) → severidad por vulnerabilidad
 * (GHSA `database_specific.severity`). Todo inyectable para testear con mocks; nada se escribe aquí.
 *
 * Alcance honesto: el SBOM de GitHub refleja lo que su grafo detecta en la rama por defecto
 * (manifiestos/lockfiles soportados). Sin lockfile hay rangos, no versiones, y no se puede consultar.
 */
import { sleep } from './github'

export type Severity = 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW' | 'UNKNOWN'

export interface OsvRepoEntry {
  /** dependencias con versión exacta consultadas */
  deps: number
  /** ids de vulnerabilidades distintas que afectan a esas versiones */
  total: number
  critical: number
  high: number
  /** críticas SIN versión corregida publicada (las únicas que excluyen del catálogo) */
  criticalUnfixed: number
  /** false = GitHub no entregó SBOM (grafo desactivado, repo enorme, error) */
  sbom: boolean
  fetchedAt: string
}

export interface OsvCache {
  repos: Record<string, OsvRepoEntry>
  /** severidad por id (se reutiliza entre repos y corridas) */
  vulns: Record<string, VulnInfo>
}

/** Severidad + si existe una versión corregida (algún evento `fixed` en los rangos afectados). */
export interface VulnInfo {
  s: Severity
  fix: boolean
}

type OsvVuln = {
  database_specific?: { severity?: string }
  affected?: { ecosystem_specific?: { severity?: string }; ranges?: { events?: Record<string, string>[] }[] }[]
}

export function hasFix(v: OsvVuln): boolean {
  return !!v.affected?.some((a) => a.ranges?.some((r) => r.events?.some((e) => typeof e.fixed === 'string' && e.fixed.length > 0)))
}

interface SpdxSbom {
  sbom?: { packages?: { name?: string; versionInfo?: string; externalRefs?: { referenceType?: string; referenceLocator?: string }[] }[] }
}

const EXACT_VERSION = /^v?\d+(\.\d+)*([-+][0-9A-Za-z.-]+)?$/
const SUPPORTED = /^pkg:(npm|pypi|cargo|golang|maven|nuget|gem|composer|pub|hex|swift|cocoapods|github)\//

/** purls con versión exacta (las de rangos `^1.2`, `>=3` o sin versión se descartan). */
export function purlsFromSbom(json: SpdxSbom): string[] {
  const out = new Set<string>()
  for (const p of json.sbom?.packages ?? []) {
    for (const ref of p.externalRefs ?? []) {
      if (ref.referenceType !== 'purl' || !ref.referenceLocator) continue
      const purl = ref.referenceLocator
      if (!SUPPORTED.test(purl) || purl.startsWith('pkg:github/')) continue
      const at = purl.lastIndexOf('@')
      if (at <= 4) continue
      const version = decodeURIComponent(purl.slice(at + 1).split(/[?#]/)[0] ?? '')
      if (!EXACT_VERSION.test(version)) continue
      out.add(purl.split(/[?#]/)[0]!)
    }
  }
  return [...out]
}

export function severityOf(v: OsvVuln): Severity {
  const s = (v.database_specific?.severity ?? v.affected?.find((a) => a.ecosystem_specific?.severity)?.ecosystem_specific?.severity ?? '').toUpperCase()
  if (s === 'CRITICAL' || s === 'HIGH' || s === 'MODERATE' || s === 'LOW') return s
  if (s === 'MEDIUM') return 'MODERATE'
  return 'UNKNOWN'
}

export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>

async function postJson<T>(fetchFn: FetchFn, url: string, body: unknown): Promise<T | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetchFn(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'puzel-catalog/0.1' }, body: JSON.stringify(body) })
      if (res.ok) return (await res.json()) as T
      if (res.status < 500 && res.status !== 429) return null
    } catch {
      /* reintento */
    }
    await sleep(1000 * 2 ** attempt)
  }
  return null
}

/** OSV querybatch en tandas de 1000; devuelve, por purl, los ids de vulnerabilidades. */
export async function osvQueryBatch(purls: string[], fetchFn: FetchFn = fetch): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>()
  for (let i = 0; i < purls.length; i += 1000) {
    const chunk = purls.slice(i, i + 1000)
    const res = await postJson<{ results?: { vulns?: { id: string }[] }[] }>(fetchFn, 'https://api.osv.dev/v1/querybatch', {
      queries: chunk.map((purl) => ({ package: { purl } })),
    })
    if (!res) throw new Error('OSV querybatch no respondió')
    chunk.forEach((purl, j) => {
      const ids = res.results?.[j]?.vulns?.map((v) => v.id) ?? []
      if (ids.length) out.set(purl, ids)
    })
  }
  return out
}

/** Severidad de cada id (usa y completa la caché). */
export async function resolveSeverities(ids: string[], cache: Record<string, VulnInfo>, fetchFn: FetchFn = fetch, concurrency = 8): Promise<void> {
  const todo = [...new Set(ids)].filter((id) => !cache[id])
  let k = 0
  const worker = async () => {
    while (k < todo.length) {
      const id = todo[k++]!
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetchFn(`https://api.osv.dev/v1/vulns/${encodeURIComponent(id)}`, { headers: { 'User-Agent': 'puzel-catalog/0.1' } })
          if (res.ok) {
            const v = (await res.json()) as OsvVuln
            cache[id] = { s: severityOf(v), fix: hasFix(v) }
            break
          }
          if (res.status === 404) {
            cache[id] = { s: 'UNKNOWN', fix: false }
            break
          }
        } catch {
          /* reintento */
        }
        await sleep(800 * 2 ** attempt)
      }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker))
}

/**
 * Agrega por repo. Un mismo advisory suele aparecer con varios ids (GHSA + CVE/PYSEC): se cuentan
 * ids distintos, así que el total es una cota superior; critical/high usan solo ids con severidad.
 */
export function summarize(purls: string[], hits: Map<string, string[]>, sev: Record<string, VulnInfo>, sbom: boolean, now = new Date()): OsvRepoEntry {
  const ids = new Set<string>()
  for (const p of purls) for (const id of hits.get(p) ?? []) ids.add(id)
  let critical = 0
  let high = 0
  let criticalUnfixed = 0
  for (const id of ids) {
    const v = sev[id]
    if (v?.s === 'CRITICAL') {
      critical++
      if (!v.fix) criticalUnfixed++
    } else if (v?.s === 'HIGH') high++
  }
  return { deps: purls.length, total: ids.size, critical, high, criticalUnfixed, sbom, fetchedAt: now.toISOString() }
}

/** Penalización del score por vulnerabilidades OSV (0 a −10): críticas pesan 5, altas 1. */
export function osvPenalty(o: { critical: number; high: number } | null | undefined): number | null {
  if (!o) return null
  return -Math.min(10, o.critical * 5 + o.high)
}
