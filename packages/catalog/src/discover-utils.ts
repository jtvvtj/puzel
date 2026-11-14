/**
 * Utilidades puras de DISCOVER (testeables sin red): segmentación de búsquedas, parseo de
 * awesome-selfhosted-data y de carpetas de ejemplos oficiales (next.js, expo, supabase).
 */
import { parse as parseYaml } from 'yaml'
import { parseGithubRepo } from './github'
import type { ExampleRow } from './index-format'

/** Punto medio en escala logarítmica para partir un rango de estrellas. */
export function splitStars(lo: number, hi: number): [[number, number], [number, number]] | null {
  if (hi - lo < 1) return null
  const mid = Math.min(hi - 1, Math.max(lo, Math.floor(Math.sqrt(Math.max(1, lo) * hi))))
  return [
    [lo, mid],
    [mid + 1, hi],
  ]
}

/** Parte un rango de fechas YYYY-MM-DD en dos mitades (null si ya es de un día). */
export function splitDates(from: string, to: string): [[string, string], [string, string]] | null {
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  const days = Math.round((b - a) / 86_400_000)
  if (!(days >= 1)) return null
  const mid = new Date(a + Math.floor(days / 2) * 86_400_000)
  const next = new Date(mid.getTime() + 86_400_000)
  const d = (x: Date) => x.toISOString().slice(0, 10)
  return [
    [from, d(mid)],
    [d(next), to],
  ]
}

/** Entrada de awesome-selfhosted-data/software/*.yml → owner/repo (o null si no está en GitHub / archivada). */
export function parseSelfhostedYaml(text: string): { repo: string; tags: string[] } | null {
  try {
    const doc = parseYaml(text) as { source_code_url?: string; tags?: string[]; archived?: boolean; depends_3rdparty?: boolean }
    if (!doc || typeof doc !== 'object' || doc.archived) return null
    const repo = doc.source_code_url ? parseGithubRepo(doc.source_code_url) : null
    if (!repo) return null
    return { repo, tags: Array.isArray(doc.tags) ? doc.tags.filter((t): t is string => typeof t === 'string') : [] }
  } catch {
    return null
  }
}

/** Monorepos con carpetas de ejemplos oficiales que se indexan aparte (data/apps/examples.json). */
export interface ExampleSource {
  repo: string
  /** rama o ref */
  ref: string
  /** carpeta raíz de los ejemplos ('' = raíz del repo) */
  dir: string
  /** profundidad: 1 = cada subcarpeta es un ejemplo; 2 = categoría/ejemplo */
  depth: 1 | 2
  license: string
}

export const EXAMPLE_SOURCES: ExampleSource[] = [
  { repo: 'vercel/next.js', ref: 'canary', dir: 'examples', depth: 1, license: 'MIT' },
  { repo: 'expo/examples', ref: 'master', dir: '', depth: 1, license: 'MIT' },
  { repo: 'supabase/supabase', ref: 'master', dir: 'examples', depth: 2, license: 'Apache-2.0' },
]

const IGNORED_DIRS = /^(\.|_|node_modules$|scripts?$|assets?$|docs?$|test|\.github$|shared$|common$|utils?$)/i

/** Stack aproximado a partir del nombre de la carpeta (sin descargar nada más). */
export function stackFromName(name: string, repo: string): string[] {
  const n = name.toLowerCase()
  const s = new Set<string>()
  if (repo === 'vercel/next.js' || /next/.test(n)) s.add('nextjs')
  if (repo === 'expo/examples' || /expo|react-native/.test(n)) s.add('expo').add('react-native')
  if (repo === 'supabase/supabase' || /supabase/.test(n)) s.add('supabase')
  const kw: [RegExp, string][] = [
    [/tailwind/, 'tailwind'], [/prisma/, 'prisma'], [/drizzle/, 'drizzle'], [/graphql|apollo/, 'graphql'], [/redux/, 'redux'],
    [/mongo/, 'mongodb'], [/postgres|pg\b/, 'postgres'], [/mysql/, 'mysql'], [/sqlite/, 'sqlite'], [/firebase/, 'firebase'],
    [/stripe/, 'stripe'], [/auth|clerk/, 'auth'], [/svelte/, 'svelte'], [/vue|nuxt/, 'vue'], [/flutter/, 'flutter'],
    [/remix/, 'remix'], [/astro/, 'astro'], [/angular/, 'angular'], [/typescript|-ts$/, 'typescript'], [/react(?!-native)/, 'react'],
  ]
  for (const [re, tag] of kw) if (re.test(n)) s.add(tag)
  return [...s]
}

/** Arma filas de ejemplos a partir de nombres de carpetas (categoría opcional). */
export function exampleRows(src: ExampleSource, dirs: { path: string }[], fetchedAt: string): ExampleRow[] {
  const rows: ExampleRow[] = []
  const seen = new Set<string>()
  for (const { path } of dirs) {
    const parts = path.split('/').filter(Boolean)
    const name = parts[parts.length - 1] ?? ''
    if (!name || parts.some((p) => IGNORED_DIRS.test(p))) continue
    const slug = path.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const id = `${src.repo.toLowerCase().replace('/', '__')}--${slug}`
    if (seen.has(id)) continue
    seen.add(id)
    rows.push({
      id,
      r: src.repo,
      path,
      n: name,
      u: `https://github.com/${src.repo}/tree/${src.ref}/${path}`,
      l: src.license,
      s: stackFromName(parts.join('-'), src.repo),
      at: fetchedAt.slice(0, 10),
    })
  }
  return rows.sort((a, b) => a.id.localeCompare(b.id))
}
