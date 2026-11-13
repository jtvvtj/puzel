import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { readEntry, readTop } from './entry'
import { VENDOR_DIR } from './paths'

export interface CloneTarget {
  id: string
  repo: string
  url: string
  sha: string
  pinned: boolean
}

/** Resuelve id → repo + SHA (el fijado en top.yml, o el headSha registrado en el YAML). */
export function resolveTarget(idOrRepo: string): CloneTarget {
  const id = idOrRepo.includes('/') ? idOrRepo.toLowerCase().replace('/', '__') : idOrRepo.toLowerCase()
  const top = readTop().apps.find((a) => a.id === id)
  const entry = readEntry(id)
  const repo = top?.repo ?? entry?.repo
  if (!repo) throw new Error(`«${idOrRepo}» no está en el catálogo (ni en top.yml ni en data/apps/${id}.yml)`)
  const sha = top?.sha ?? entry?.metrics.headSha
  if (!sha) throw new Error(`«${id}» no tiene SHA fijado; corre \`pnpm --filter @tgh/catalog pin\` o \`refresh\``)
  return { id, repo, url: `https://github.com/${repo}.git`, sha, pinned: !!top?.sha }
}

const git = (cwd: string, args: string[], timeout = 600_000) =>
  execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', timeout, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1' } }).trim()

/**
 * Clon superficial en el SHA exacto: `git init` + `fetch --depth 1 <sha>` + checkout detached.
 * (GitHub permite fetch por SHA.) Idempotente: si ya está en ese SHA no hace nada.
 */
export function cloneAt(t: CloneTarget, log: (m: string) => void = console.log): string {
  const dir = join(VENDOR_DIR, t.id)
  mkdirSync(dir, { recursive: true })
  if (existsSync(join(dir, '.git'))) {
    try {
      if (git(dir, ['rev-parse', 'HEAD']) === t.sha) {
        log(`  = ${t.id} ya está en ${t.sha.slice(0, 10)}`)
        return dir
      }
    } catch {
      /* repo vacío: seguir */
    }
  } else {
    git(dir, ['init', '-q'])
    git(dir, ['remote', 'add', 'origin', t.url])
  }
  log(`  ↓ ${t.repo} @ ${t.sha.slice(0, 10)} → vendor-apps/${t.id}`)
  git(dir, ['fetch', '-q', '--depth', '1', 'origin', t.sha])
  git(dir, ['-c', 'advice.detachedHead=false', 'checkout', '-q', '--force', 'FETCH_HEAD'])
  const head = git(dir, ['rev-parse', 'HEAD'])
  if (head !== t.sha) throw new Error(`SHA inesperado tras checkout: ${head} ≠ ${t.sha}`)
  return dir
}
