/**
 * PIN — resuelve la semilla del Top contra GitHub y escribe data/apps/top.yml con el SHA del HEAD actual.
 * Conserva `reviewed` y notas de entradas existentes. Descarta archivados / inexistentes / sin licencia.
 *   pnpm --filter @puzel/catalog pin [--keep]   (--keep: no cambia SHAs ya fijados)
 */
import { ghGraphql, githubToken, repoId } from '../src/github'
import { readTop, writeTop } from '../src/entry'
import { log, parseArgs } from '../src/paths'
import type { TopEntry } from '../src/schema'
import { TOP_SEED } from '../src/top-seed'

interface Mini {
  nameWithOwner: string
  isArchived: boolean
  licenseInfo: { spdxId: string | null } | null
  defaultBranchRef: { target: { oid: string } | null } | null
}

async function main() {
  const { flags } = parseArgs()
  if (!githubToken()) throw new Error('Falta token de GitHub.')
  const prev = readTop()
  const prevById = new Map(prev.apps.map((a) => [a.id, a]))
  const seeds = TOP_SEED
  const resolved = new Map<number, Mini | null>()
  for (let i = 0; i < seeds.length; i += 50) {
    const chunk = seeds.slice(i, i + 50)
    const q = `query { ${chunk
      .map((s, j) => {
        const [o, n] = s.repo.split('/')
        return `r${j}: repository(owner: ${JSON.stringify(o)}, name: ${JSON.stringify(n)}) { nameWithOwner isArchived licenseInfo { spdxId } defaultBranchRef { target { oid } } }`
      })
      .join('\n')} }`
    const res = await ghGraphql<Record<string, Mini | null>>(q, {}, { log })
    chunk.forEach((_, j) => resolved.set(i + j, res.data?.[`r${j}`] ?? null))
  }
  const apps: TopEntry[] = []
  const dropped: string[] = []
  seeds.forEach((s, i) => {
    const r = resolved.get(i)
    if (!r) return void dropped.push(`${s.repo} (no existe)`)
    if (r.isArchived) return void dropped.push(`${s.repo} (archivado)`)
    if (!r.licenseInfo?.spdxId) return void dropped.push(`${s.repo} (sin licencia)`)
    const id = repoId(r.nameWithOwner)
    const old = prevById.get(id)
    const sha = flags.keep && old?.sha ? old.sha : (r.defaultBranchRef?.target?.oid ?? null)
    if (apps.some((a) => a.id === id)) return
    apps.push({ id, repo: r.nameWithOwner, sha, ...(s.platforms ? { platforms: s.platforms } : {}), note: old?.note ?? s.note, ...(old?.reviewed ? { reviewed: old.reviewed } : {}) })
  })
  writeTop({ pinnedAt: new Date().toISOString(), apps })
  log(`✔ top.yml: ${apps.length} apps fijadas`)
  if (dropped.length) log(`  descartadas: ${dropped.join(', ')}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
