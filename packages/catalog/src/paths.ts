import { fileURLToPath } from 'node:url'
import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs'
import { dirname, join } from 'node:path'

export const PKG_DIR = fileURLToPath(new URL('..', import.meta.url))
export const ROOT = join(PKG_DIR, '..', '..')
export const DATA_DIR = join(ROOT, 'data', 'apps')
export const CACHE_DIR = join(PKG_DIR, '.cache')
export const VENDOR_DIR = join(ROOT, 'vendor-apps')

export const P = {
  discovered: join(CACHE_DIR, 'discovered.json'),
  enriched: join(CACHE_DIR, 'enriched.json'),
  scorecard: join(CACHE_DIR, 'scorecard.json'),
  top: join(DATA_DIR, 'top.yml'),
  index: join(DATA_DIR, 'index.json'),
  sqlite: join(DATA_DIR, 'index.sqlite'),
  stats: join(DATA_DIR, 'stats.json'),
}

export function readJson<T>(path: string, fallback: T): T {
  if (!existsSync(path)) return fallback
  return JSON.parse(readFileSync(path, 'utf8')) as T
}

/** Escritura atómica (tmp + rename) para no dejar JSON a medias si se interrumpe. */
export function writeJson(path: string, data: unknown, pretty = false): void {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = `${path}.${process.pid}.tmp`
  writeFileSync(tmp, pretty ? JSON.stringify(data, null, 2) + '\n' : JSON.stringify(data))
  renameSync(tmp, path)
}

export function writeText(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = `${path}.${process.pid}.tmp`
  writeFileSync(tmp, text)
  renameSync(tmp, path)
}

/** Parseo mínimo de flags: --limit 200 --top --force posicional... */
const BOOLEAN_FLAGS = new Set(['top', 'force', 'dry-run', 'no-scorecard', 'all', 'host', 'keep', 'json'])

export function parseArgs(argv = process.argv.slice(2)): { flags: Record<string, string | true>; positional: string[] } {
  const flags: Record<string, string | true> = {}
  const positional: string[] = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!
    if (a === '--') continue
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=', 2) as [string, string | undefined]
      if (v !== undefined) flags[k] = v
      else if (!BOOLEAN_FLAGS.has(k) && argv[i + 1] && !argv[i + 1]!.startsWith('--')) flags[k] = argv[++i]!
      else flags[k] = true
    } else positional.push(a)
  }
  return { flags, positional }
}

export const log = (...a: unknown[]) => console.log(...a)
