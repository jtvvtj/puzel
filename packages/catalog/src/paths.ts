import { fileURLToPath } from 'node:url'
import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync, readdirSync, rmSync, statSync } from 'node:fs'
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
  /** Todas las entradas calculadas por `score` (T0 incluidos); `build` las fusiona con los YAML T1+. */
  scored: join(CACHE_DIR, 'scored.json'),
  raw: join(CACHE_DIR, 'raw'),
  top: join(DATA_DIR, 'top.yml'),
  index: join(DATA_DIR, 'index.json'),
  sqlite: join(DATA_DIR, 'index.sqlite'),
  stats: join(DATA_DIR, 'stats.json'),
  examples: join(DATA_DIR, 'examples.json'),
  /** Resultados de OSV por repo (SBOM de GitHub → OSV querybatch) y severidad por vulnerabilidad. */
  osv: join(CACHE_DIR, 'osv.json'),
  /** Hallazgos Semgrep ERROR revisados a mano como falsos positivos, por app. */
  semgrepReviews: join(ROOT, 'data', 'semgrep-reviews.yml'),
  /** Críticas de osv revisadas a mano, por app. */
  osvReviews: join(ROOT, 'data', 'osv-reviews.yml'),
  /** Ajustes de build por app revisados a mano. */
  buildRecipes: join(ROOT, 'data', 'build-recipes.yml'),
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
const BOOLEAN_FLAGS = new Set(['top', 'force', 'dry-run', 'no-scorecard', 'all', 'host', 'keep', 'json', 'merge', 'check', 'scanners-docker', 'no-docker', 'compose-up', 'no-tests', 'no-osv', 'no-sbom', 'examples'])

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

/** Tamaño total (bytes) de un directorio, recursivo. */
export function dirSize(dir: string): number {
  if (!existsSync(dir)) return 0
  let total = 0
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    total += st.isDirectory() ? dirSize(p) : st.size
  }
  return total
}

/** Límite de la caché de la API (disco del host casi lleno: mantenerla chica). */
export const CACHE_BUDGET_BYTES = 200 * 1024 * 1024

/**
 * Mantiene .cache bajo el presupuesto: primero borra descargas crudas (re-descargables),
 * luego archivos temporales huérfanos. Nunca borra discovered/enriched/scorecard (son la caché útil).
 */
export function enforceCacheBudget(logFn: (m: string) => void = log, budget = CACHE_BUDGET_BYTES): number {
  if (!existsSync(CACHE_DIR)) return 0
  for (const f of readdirSync(CACHE_DIR)) if (f.endsWith('.tmp') || f.endsWith('.full.json')) rmSync(join(CACHE_DIR, f), { force: true })
  let size = dirSize(CACHE_DIR)
  if (size > budget * 0.5) {
    rmSync(P.raw, { recursive: true, force: true })
    size = dirSize(CACHE_DIR)
  }
  const mb = (size / 1024 / 1024).toFixed(1)
  if (size > budget) logFn(`  ⚠ .cache ocupa ${mb} MB (> ${budget / 1024 / 1024} MB): revisa qué creció`)
  else logFn(`  · .cache: ${mb} MB`)
  return size
}
