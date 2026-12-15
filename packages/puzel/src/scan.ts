/**
 * `scan`: huella de un proyecto para saber qué piezas encajan. Lee package.json, tsconfig, components.json y la
 * estructura de carpetas; no lee código fuente (rápido y barato). Un directorio vacío o inexistente es «desde cero».
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { Fingerprint } from './types'

const readJson = (p: string): Record<string, unknown> | null => {
  try {
    // tsconfig admite comentarios y comas finales
    const txt = readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'])\/\/.*$/gm, '$1').replace(/,(\s*[}\]])/g, '$1')
    return JSON.parse(txt) as Record<string, unknown>
  } catch {
    return null
  }
}

const IGNORE = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.expo', 'coverage', '.turbo', 'out'])

export function walk(dir: string, max: number, out: string[] = [], depth = 0): string[] {
  if (out.length >= max || depth > 6 || !existsSync(dir)) return out
  let entries: string[] = []
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const e of entries.sort()) {
    if (IGNORE.has(e) || e.startsWith('.')) continue
    const p = join(dir, e)
    let st
    try {
      st = statSync(p)
    } catch {
      continue
    }
    if (st.isDirectory()) walk(p, max, out, depth + 1)
    else out.push(p)
    if (out.length >= max) break
  }
  return out
}

const major = (v: unknown): number | null => {
  const m = /(\d+)/.exec(String(v ?? ''))
  return m ? Number(m[1]) : null
}

export function scan(dir: string, libraries: Set<string> = new Set()): Fingerprint {
  const fp: Fingerprint = {
    dir,
    exists: existsSync(dir),
    framework: 'none',
    runtime: null,
    react: false,
    typescript: false,
    tailwind: null,
    shadcn: false,
    alias: null,
    srcDir: 'src',
    deps: [],
    routes: [],
    components: [],
    installed: [],
    notes: [],
  }
  const pkg = readJson(join(dir, 'package.json'))
  if (!pkg) {
    fp.notes.push(fp.exists ? 'Sin package.json: se trata como proyecto nuevo.' : 'La carpeta no existe: proyecto nuevo.')
    return fp
  }
  const all = { ...(pkg.dependencies as Record<string, string>), ...(pkg.devDependencies as Record<string, string>) }
  fp.deps = Object.keys(all).sort()
  const has = (d: string) => d in all
  fp.react = has('react')
  fp.typescript = has('typescript') || existsSync(join(dir, 'tsconfig.json'))
  fp.framework = has('expo') ? 'expo' : has('react-native') ? 'react-native' : has('next') ? 'next' : has('@remix-run/react') || has('@react-router/dev') ? 'remix' : has('astro') ? 'astro' : has('vite') ? 'vite' : fp.react ? 'other' : 'none'
  fp.runtime = fp.framework === 'expo' || fp.framework === 'react-native' ? 'react-native' : fp.react ? 'web' : null
  const tw = major(all.tailwindcss) ?? (has('@tailwindcss/vite') || has('@tailwindcss/postcss') ? 4 : null)
  fp.tailwind = tw == null ? null : tw >= 4 ? 4 : 3
  fp.shadcn = existsSync(join(dir, 'components.json'))

  fp.srcDir = existsSync(join(dir, 'src')) ? 'src' : '.'
  const ts = readJson(join(dir, 'tsconfig.json')) ?? readJson(join(dir, 'tsconfig.app.json')) ?? readJson(join(dir, 'jsconfig.json'))
  const paths = (ts?.compilerOptions as { paths?: Record<string, string[]> } | undefined)?.paths
  const at = paths?.['@/*']?.[0]
  if (at) fp.alias = at.replace(/^\.\//, '').replace(/\/\*$/, '') || '.'

  const files = walk(join(dir, fp.srcDir), 4000).map((p) => relative(dir, p))
  if (fp.srcDir === '.') files.push(...walk(join(dir, 'app'), 500).map((p) => relative(dir, p)))
  fp.routes = files.filter((f) => /(^|\/)(app|pages|routes)\/.*\.(tsx|jsx|ts|js|mdx)$/.test(f) && !/\.(test|spec)\./.test(f)).slice(0, 40)
  const comps = files.filter((f) => /(^|\/)components\/.*\.(tsx|jsx)$/.test(f))
  fp.components = [...new Set(comps.map((f) => f.split('/').pop()!.replace(/\.(tsx|jsx)$/, '')))].slice(0, 60)
  for (const f of comps) {
    const m = /components\/([^/]+)\/([^/]+)\//.exec(f)
    if (m && libraries.has(m[1]!)) fp.installed.push(`${m[1]}/${m[2]}`)
  }
  fp.installed = [...new Set(fp.installed)]

  if (fp.runtime === 'web' && fp.tailwind == null) fp.notes.push('Sin Tailwind: las piezas usan Tailwind v4 (instálalo o elige piezas de estilo «css»).')
  if (fp.tailwind === 3) fp.notes.push('Tailwind v3: algunas piezas usan sintaxis de v4 (p. ej. `size-*`, `@theme`).')
  if (fp.runtime === 'web' && !fp.alias) fp.notes.push('Sin alias `@/`: `add` reescribe los imports como rutas relativas.')
  return fp
}
