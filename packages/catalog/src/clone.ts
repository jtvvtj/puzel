import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, statfsSync } from 'node:fs'
import { join } from 'node:path'
import { readEntry, readTop } from './entry'
import { VENDOR_DIR, readJson, writeJson } from './paths'
import type { AppEntry, TopFile } from './schema'

export interface CloneTarget {
  id: string
  repo: string
  url: string
  sha: string
  pinned: boolean
}

/** Fuentes de datos para resolver un id (inyectables en tests). */
export interface CatalogLookup {
  readTop: () => TopFile
  readEntry: (id: string) => AppEntry | null
}
const defaultLookup: CatalogLookup = { readTop, readEntry }

export const SHA_RE = /^[0-9a-f]{40}$/
/** owner/repo seguro para armar una URL https de GitHub (sin `..`, espacios ni esquemas raros). */
export const SAFE_REPO_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]+$/

/** Normaliza `owner/repo` u `owner__repo` al id del catálogo. */
export const toId = (idOrRepo: string) => (idOrRepo.includes('/') ? idOrRepo.toLowerCase().replace('/', '__') : idOrRepo.toLowerCase())

/** Resuelve id → repo + SHA (el fijado en top.yml, o el headSha registrado en el YAML). */
export function resolveTarget(idOrRepo: string, lookup: CatalogLookup = defaultLookup): CloneTarget {
  const id = toId(idOrRepo)
  const top = lookup.readTop().apps.find((a) => a.id === id)
  const entry = lookup.readEntry(id)
  const repo = top?.repo ?? entry?.repo
  if (!repo) throw new Error(`«${idOrRepo}» no está en el catálogo (ni en top.yml ni en data/apps/${id}.yml)`)
  if (!SAFE_REPO_RE.test(repo) || repo.includes('..')) throw new Error(`repo inválido «${repo}»`)
  const sha = top?.sha ?? entry?.metrics.headSha
  if (!sha) throw new Error(`«${id}» no tiene SHA fijado; corre \`pnpm --filter @puzel/catalog pin\` o \`refresh\``)
  if (!SHA_RE.test(sha)) throw new Error(`«${id}»: SHA inválido «${sha}» (se exige el SHA completo de 40 caracteres)`)
  return { id, repo, url: `https://github.com/${repo}.git`, sha, pinned: !!top?.sha }
}

export type GitFn = (cwd: string, args: string[], timeoutMs?: number) => string

export const realGit: GitFn = (cwd, args, timeout = 600_000) =>
  execFileSync('git', args, {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
    timeout,
    // Sin prompts de credenciales, sin LFS (binarios grandes) y sin hooks/config del usuario que alteren el clon.
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1', GIT_CONFIG_NOSYSTEM: '1' },
  }).trim()

export interface CloneDeps {
  git: GitFn
  exists: (p: string) => boolean
  mkdir: (p: string) => void
  vendorDir: string
  /** Bytes libres en el disco de vendorDir (null = desconocido). */
  freeBytes: (p: string) => number | null
}

export function freeBytesAt(p: string): number | null {
  try {
    const s = statfsSync(p)
    return Number(s.bavail) * Number(s.bsize)
  } catch {
    return null
  }
}

/**
 * Disco del anfitrión que de verdad se llena. En WSL2 el ext4.vhdx de Linux (y el de Docker Desktop) viven en C: y
 * crecen sin achicarse: `statfs` de /home puede decir cientos de GB libres con C: casi lleno. `PUZEL_HOST_DISK`
 * lo fija a mano (vale también `TGH_HOST_DISK`, el nombre de antes); vacío ("") lo desactiva. Por defecto, /mnt/c si existe.
 */
export function hostDiskPath(env: NodeJS.ProcessEnv = process.env, exists: (p: string) => boolean = existsSync): string | null {
  const fijo = env.PUZEL_HOST_DISK ?? env.TGH_HOST_DISK
  if (fijo !== undefined) return fijo || null
  return exists('/mnt/c') ? '/mnt/c' : null
}

/** Lo más chico entre el disco de `p` y el del anfitrión (null = ninguno se pudo medir). */
export function effectiveFreeBytes(p: string, host: string | null = hostDiskPath(), measure: (p: string) => number | null = freeBytesAt): number | null {
  const vals = [measure(p), host ? measure(host) : null].filter((v): v is number => v != null)
  return vals.length ? Math.min(...vals) : null
}

const defaultDeps: CloneDeps = {
  git: realGit,
  exists: existsSync,
  mkdir: (p) => mkdirSync(p, { recursive: true }),
  vendorDir: VENDOR_DIR,
  freeBytes: (p) => effectiveFreeBytes(p),
}

export interface CloneOpts {
  log?: (m: string) => void
  /** No clonar si el disco tiene menos de esto libre (bytes). Por defecto 2 GiB. */
  minFreeBytes?: number
  deps?: Partial<CloneDeps>
}

export const DEFAULT_MIN_FREE = 2 * 1024 ** 3

/**
 * Clon superficial en el SHA exacto: `git init` + `fetch --depth 1 <sha>` + checkout detached.
 * (GitHub permite fetch por SHA.) Idempotente: si ya está en ese SHA no hace nada.
 * Se niega a clonar si queda poco disco (los repos del top pueden pesar cientos de MB).
 */
export function cloneAt(t: CloneTarget, opts: CloneOpts = {}): string {
  const d: CloneDeps = { ...defaultDeps, ...opts.deps }
  const log = opts.log ?? console.log
  if (!SHA_RE.test(t.sha)) throw new Error(`SHA inválido «${t.sha}»`)
  const dir = join(d.vendorDir, t.id)
  if (d.exists(join(dir, '.git'))) {
    try {
      if (d.git(dir, ['rev-parse', 'HEAD']) === t.sha) {
        log(`  = ${t.id} ya está en ${t.sha.slice(0, 10)}`)
        return dir
      }
    } catch {
      /* repo vacío: seguir */
    }
  }
  d.mkdir(d.vendorDir)
  const free = d.freeBytes(d.vendorDir)
  const min = opts.minFreeBytes ?? DEFAULT_MIN_FREE
  if (free != null && free < min) {
    throw new Error(`disco casi lleno: ${(free / 1024 ** 3).toFixed(2)} GiB libres < ${(min / 1024 ** 3).toFixed(2)} GiB mínimo (usa --min-free-gb para cambiarlo)`)
  }
  if (!d.exists(join(dir, '.git'))) {
    d.mkdir(dir)
    d.git(dir, ['init', '-q'])
    d.git(dir, ['remote', 'add', 'origin', t.url])
  }
  log(`  ↓ ${t.repo} @ ${t.sha.slice(0, 10)} → vendor-apps/${t.id}`)
  d.git(dir, ['fetch', '-q', '--depth', '1', '--no-tags', 'origin', t.sha])
  d.git(dir, ['-c', 'advice.detachedHead=false', '-c', 'core.hooksPath=/dev/null', 'checkout', '-q', '--force', 'FETCH_HEAD'])
  const head = d.git(dir, ['rev-parse', 'HEAD'])
  if (head !== t.sha) throw new Error(`SHA inesperado tras checkout: ${head} ≠ ${t.sha}`)
  return dir
}

// ───────────────────────── lockfile de vendor-apps ─────────────────────────
export interface CloneLockEntry {
  repo: string
  sha: string
  pinned: boolean
  clonedAt: string
}
export type CloneLock = Record<string, CloneLockEntry>

export const lockPath = (vendorDir = VENDOR_DIR) => join(vendorDir, 'clone-lock.json')

/** Registra qué SHA quedó en disco por id (vendor-apps/clone-lock.json, gitignored junto con los clones). */
export function recordClone(t: CloneTarget, vendorDir = VENDOR_DIR, now = new Date()): CloneLock {
  const p = lockPath(vendorDir)
  const lock = readJson<CloneLock>(p, {})
  lock[t.id] = { repo: t.repo, sha: t.sha, pinned: t.pinned, clonedAt: now.toISOString() }
  writeJson(p, lock, true)
  return lock
}
