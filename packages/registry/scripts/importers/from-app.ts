/**
 * Importer «piezas desde apps»: saca componentes portables de apps de código abierto del catálogo y los deja como
 * items del registry (una librería `app-<repo>` por app, con el LICENSE original y el repo + SHA de origen).
 *
 *   tsx scripts/importers/from-app.ts --list apps.json --work /dev/shm/from-app [--write] [--report r.json]
 *
 * `apps.json` = [{ repo: "owner/name", sha, license }]. Solo licencias permisivas (las copyleft y sin licencia del
 * catálogo se ignoran por ahora; nunca se borran del catálogo).
 *
 * Portable = el componente se sostiene solo: importa React, paquetes npm ya instalados en el registry, `cn` y
 * primitivas de shadcn (`components/ui/*`, que ya están en el libro). Si importa código propio de la app (stores,
 * API, i18n, rutas de Next, Electron/Tauri) o lee red/entorno, no es portable y se anota por qué.
 * Seguridad: el repo solo se clona (sin hooks ni LFS) en una carpeta de trabajo y se lee; nunca se ejecuta nada suyo.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { detectExportName, detectProps, kebab } from './shadcn-registry'
import type { Category } from '../../src/schema'

const REG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const ITEMS_DIR = join(REG_ROOT, 'items')
export const PERMISSIVE = new Set(['MIT', 'Apache-2.0', 'BSD-3-Clause', 'BSD-2-Clause', 'ISC', '0BSD', 'Unlicense', 'CC0-1.0'])

export interface AppSpec {
  repo: string
  sha: string
  license: string
}

export interface Verdict {
  ok: boolean
  reason?: string
  deps: string[]
  registryDeps: string[]
  /** código con imports reescritos a @reg/... (si ok) */
  code?: string
}

const pkgName = (spec: string) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]!)

/** Imports del archivo (también `import type` y `export … from`). */
export function importsOf(code: string): { spec: string; typeOnly: boolean }[] {
  const out: { spec: string; typeOnly: boolean }[] = []
  // `import x from "m"`, `import "m"`, `export … from "m"` (solo especificadores sin espacios: no texto de JSX)
  for (const m of code.matchAll(/(?:^|\n)\s*import\s+(type\s+)?(?:[^'";]*?\s+from\s+)?(['"])([^'"\s]+)\2/g)) out.push({ spec: m[3]!, typeOnly: !!m[1] })
  for (const m of code.matchAll(/(?:^|\n)\s*export\s+(type\s+)?[^'";]*?\s+from\s+(['"])([^'"\s]+)\2/g)) out.push({ spec: m[3]!, typeOnly: !!m[1] })
  for (const m of code.matchAll(/\bimport\(\s*(['"])([^'"]+)\1\s*\)/g)) out.push({ spec: m[2]!, typeOnly: false })
  return out
}

const FORBIDDEN_CODE: [RegExp, string][] = [
  [/['"]use server['"]/, 'acción de servidor'],
  [/\bfetch\s*\(/, 'pide datos por red'],
  [/\bprocess\.env\b|\bimport\.meta\.env\b/, 'lee variables de entorno'],
  [/\b(useTranslation|useTranslations|useIntl|useLingui)\b/, 'traducciones de la app'],
  [/\b(ipcRenderer|window\.electron|window\.api\.|__TAURI__)\b/, 'API de escritorio (Electron/Tauri)'],
  [/\blocalStorage\b|\bsessionStorage\b/, 'guarda datos en el navegador'],
]

/**
 * ¿Es portable? `fileRel` = ruta dentro del repo (para resolver `./ui/x`). `installed` = paquetes npm del registry.
 * `shadcn` = primitivas disponibles en items/shadcn.
 */
export function judge(code: string, fileRel: string, installed: Set<string>, shadcn: Set<string>): Verdict {
  const deps = new Set<string>()
  const registryDeps = new Set<string>()
  const rewrites = new Map<string, string>()
  for (const [re, why] of FORBIDDEN_CODE) if (re.test(code)) return { ok: false, reason: why, deps: [], registryDeps: [] }
  // el validador del registry lee todo `from "…"` (también en comentarios): uno que no es un módulo lo haría fallar
  if (/\bfrom\s+(['"])[^'"\n]*\s[^'"\n]*\1/.test(code)) return { ok: false, reason: 'texto que parece un import', deps: [], registryDeps: [] }
  for (const { spec } of importsOf(code)) {
    if (spec === 'react' || spec === 'react-dom' || spec.startsWith('react/') || spec.startsWith('react-dom/')) continue
    if (/\.(css|scss|svg|png|jpe?g|webp|gif|json)$/.test(spec)) return { ok: false, reason: `importa un recurso de la app (${spec})`, deps: [], registryDeps: [] }
    if (spec === 'cn' || /^(@|~)\/(lib|utils)\/(utils|cn)$/.test(spec) || /^(\.\.?\/)+(lib\/)?(utils|cn)$/.test(spec)) {
      rewrites.set(spec, '@reg/lib/utils')
      continue
    }
    // primitivas de shadcn: @/components/ui/x, ./ui/x, ../ui/x
    const ui = /(?:^(?:@|~)\/components\/ui\/|(?:^|\/)ui\/)([a-z0-9-]+)$/.exec(spec)
    if (ui && (spec.startsWith('@') || spec.startsWith('~') || spec.startsWith('.'))) {
      const n = ui[1]!
      if (!shadcn.has(n)) return { ok: false, reason: `usa una primitiva que no está en el libro (ui/${n})`, deps: [], registryDeps: [] }
      registryDeps.add(`shadcn/${n}`)
      rewrites.set(spec, `@reg/shadcn/${n}/${n}`)
      continue
    }
    if (spec.startsWith('.') || spec.startsWith('@/') || spec.startsWith('~/') || spec.startsWith('#')) return { ok: false, reason: `importa código de la app (${spec})`, deps: [], registryDeps: [] }
    if (spec.startsWith('next/') || spec === 'next') return { ok: false, reason: `depende de Next.js (${spec})`, deps: [], registryDeps: [] }
    const pkg = pkgName(spec)
    if (!installed.has(pkg)) return { ok: false, reason: `paquete npm no instalado en el registry (${pkg})`, deps: [], registryDeps: [] }
    deps.add(pkg)
  }
  let out = code
  for (const [from, to] of rewrites) out = out.split(`'${from}'`).join(`"${to}"`).split(`"${from}"`).join(`"${to}"`)
  void fileRel
  return { ok: true, deps: [...deps].filter((d) => d !== 'react' && d !== 'react-dom').sort(), registryDeps: [...registryDeps].sort(), code: out }
}

const CATEGORY_WORDS: [Category, RegExp][] = [
  ['auth', /\b(login|signin|sign-in|signup|sign-up|register|auth|password|otp)\b/],
  ['pricing', /\b(pricing|price|plan|plans|billing|subscription)\b/],
  ['chart', /\b(chart|graph|plot|sparkline|stats?-chart)\b/],
  ['table', /\b(table|datatable|data-table|grid-view)\b/],
  ['dashboard', /\b(dashboard|stat|stats|kpi|metric|metrics|overview|widget)\b/],
  ['navigation', /\b(nav|navbar|navigation|sidebar|breadcrumb|header|topbar|menu-bar)\b/],
  ['footer', /\bfooter\b/],
  ['hero', /\bhero\b/],
  ['faq', /\bfaq\b/],
  ['testimonial', /\b(testimonial|review)s?\b/],
  ['cta', /\b(cta|call-to-action)\b/],
  ['feature', /\bfeatures?\b/],
  ['dialog', /\b(dialog|modal|drawer|sheet|popover|confirm)\b/],
  ['menu', /\b(menu|dropdown|command|context-menu|palette)\b/],
  ['tabs', /\btabs?\b/],
  ['form', /\b(form|fields?|editor|settings)\b/],
  ['input', /\b(input|select|picker|upload|dropzone|search|combobox|slider|textarea|checkbox|radio)\b/],
  ['toggle', /\b(toggle|switch)\b/],
  ['feedback', /\b(toast|alert|notification|banner|empty-state|empty|error|callout)\b/],
  ['loader', /\b(loader|loading|spinner|skeleton|progress)\b/],
  ['avatar', /\bavatars?\b/],
  ['badge', /\b(badge|tag|chip|pill|status)\b/],
  ['media', /\b(image|video|audio|player|gallery|preview|thumbnail|viewer)\b/],
  ['carousel', /\b(carousel|slider|slideshow)\b/],
  ['list', /\b(list|feed|timeline|activity|item|items|row)\b/],
  ['card', /\bcards?\b/],
  ['layout', /\b(layout|shell|container|section|page|panel|split)\b/],
  ['button', /\b(button|btn)\b/],
]

/** Categoría por la ruta y el nombre del archivo (Card de precios → pricing; sin pistas → misc). */
export function categorize(fileRel: string): Category {
  const words = ` ${kebab(fileRel.replace(/\.(t|j)sx$/, '').split('/').slice(-3).join(' '))
    .split('-')
    .join(' ')} `
  for (const [cat, re] of CATEGORY_WORDS) if (re.test(words.replace(/\s+/g, ' '))) return cat
  return 'misc'
}

/** Archivos de componentes: `components/**.tsx`, sin primitivas `ui/`, pruebas, historias ni node_modules. */
export function componentFiles(root: string): string[] {
  const out: string[] = []
  const walk = (d: string, depth: number) => {
    if (depth > 10 || out.length > 3000) return
    let entries: string[] = []
    try {
      entries = readdirSync(d)
    } catch {
      return
    }
    for (const e of entries) {
      if (e === 'node_modules' || e.startsWith('.') || e === 'dist' || e === 'build') continue
      const p = join(d, e)
      let st
      try {
        st = lstatSync(p) // lstat: un enlace simbólico no se sigue (podría apuntar fuera del repo)
      } catch {
        continue
      }
      if (st.isSymbolicLink()) continue
      if (st.isDirectory()) walk(p, depth + 1)
      else if (!st.isFile()) continue
      else if (/\.tsx$/.test(e) && !/\.(test|spec|stories)\.tsx$/.test(e)) {
        const rel = relative(root, p)
        if (/(^|\/)components\//.test(rel) && !/(^|\/)components\/ui\//.test(rel)) out.push(rel)
      }
    }
  }
  walk(root, 0)
  return out.sort()
}

/** Archivo normal (no enlace, no dispositivo) cuya ruta real está dentro de `root`. */
export function isRegularInside(p: string, root: string): boolean {
  try {
    const st = lstatSync(p)
    if (!st.isFile()) return false
    const real = realpathSync(p)
    const base = realpathSync(root)
    return real.startsWith(base + sep)
  } catch {
    return false
  }
}

const LICENSE_FILES = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE', 'license', 'License.md', 'COPYING']

function git(args: string[], cwd: string) {
  // core.symlinks=false: los enlaces del repo se escriben como archivos de texto, nunca como enlaces reales
  return spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'protocol.file.allow=never', '-c', 'core.symlinks=false', ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GIT_LFS_SKIP_SMUDGE: '1', GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' },
    timeout: 180_000,
  })
}

export interface AppReport {
  repo: string
  library: string
  files: number
  portable: number
  written: string[]
  reasons: Record<string, number>
  categories: Record<string, number>
  error?: string
}

export function importApp(app: AppSpec, work: string, o: { write: boolean; installed: Set<string>; shadcn: Set<string>; today: string }): AppReport {
  const library = `app-${kebab(app.repo.split('/')[1]!)}`
  const rep: AppReport = { repo: app.repo, library, files: 0, portable: 0, written: [], reasons: {}, categories: {} }
  if (!PERMISSIVE.has(app.license)) return { ...rep, error: `licencia ${app.license}: se ignora por ahora` }
  if (!/^[\w.-]+\/[\w.-]+$/.test(app.repo) || !/^[0-9a-f]{40}$/.test(app.sha)) return { ...rep, error: 'repo o SHA inválido' }
  const dir = join(work, library)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  try {
    for (const args of [['init', '-q'], ['remote', 'add', 'origin', `https://github.com/${app.repo}.git`], ['fetch', '-q', '--depth', '1', 'origin', app.sha], ['checkout', '-q', 'FETCH_HEAD']]) {
      const r = git(args, dir)
      if (r.status !== 0) return { ...rep, error: `git ${args[0]}: ${(r.stderr || '').trim().slice(0, 160)}` }
    }
    const lic = LICENSE_FILES.map((f) => join(dir, f)).find((p) => isRegularInside(p, dir))
    if (!lic) return { ...rep, error: 'sin archivo LICENSE en la raíz' }
    const files = componentFiles(dir)
    rep.files = files.length
    const used = new Set<string>()
    const outDir = join(ITEMS_DIR, library)
    for (const rel of files) {
      if (!isRegularInside(join(dir, rel), dir)) continue
      const code = readFileSync(join(dir, rel), 'utf8')
      const loc = code.split('\n').length
      let v: Verdict
      if (loc < 12) v = { ok: false, reason: 'demasiado chico', deps: [], registryDeps: [] }
      else if (loc > 500) v = { ok: false, reason: 'demasiado grande (>500 líneas)', deps: [], registryDeps: [] }
      else v = judge(code, rel, o.installed, o.shadcn)
      const base = kebab(basename(rel, '.tsx'))
      let exportName = v.ok ? detectExportName(code, base) : ''
      // solo exportado por defecto (`export default function X` sin `export { X }`): el registry lo pide como «default»
      if (exportName && exportName !== 'default' && new RegExp(`export\\s+default\\s+(?:function\\s+|class\\s+)?${exportName}\\b`).test(code) && !new RegExp(`export\\s+(?:const|function|class)\\s+${exportName}\\b|export\\s*\\{[^}]*\\b${exportName}\\b`).test(code)) exportName = 'default'
      if (v.ok && (!/^[A-Z]/.test(exportName) && exportName !== 'default')) v = { ok: false, reason: 'sin componente exportado', deps: [], registryDeps: [] }
      if (!v.ok) {
        const key = v.reason!.replace(/\s*\(.*\)$/, '')
        rep.reasons[key] = (rep.reasons[key] ?? 0) + 1
        continue
      }
      rep.portable++
      let name = base === 'index' ? kebab(basename(dirname(rel))) : base
      if (used.has(name)) name = kebab(`${basename(dirname(rel))}-${base}`)
      if (used.has(name) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) continue
      used.add(name)
      const category = categorize(rel)
      rep.categories[category] = (rep.categories[category] ?? 0) + 1
      if (!o.write) continue
      const itemDir = join(outDir, name)
      mkdirSync(itemDir, { recursive: true })
      writeFileSync(join(itemDir, `${name}.tsx`), v.code!)
      const appName = app.repo.split('/')[1]!
      const item = {
        name,
        title: `${exportName === 'default' ? name.replace(/-/g, ' ') : exportName.replace(/([a-z])([A-Z])/g, '$1 $2')} (${appName})`,
        description: `Componente de la app ${app.repo}, extraído tal cual (${rel}).`,
        library,
        categories: [category],
        tags: [library, 'desde-app'],
        platforms: ['web'],
        runtime: 'react',
        exportName,
        files: [`${name}.tsx`],
        dependencies: v.deps,
        registryDependencies: v.registryDeps,
        props: exportName === 'default' ? {} : detectProps(v.code!, exportName),
        defaultProps: {},
        preview: { height: 360, layout: 'centered', theme: 'both' },
        source: { url: `https://github.com/${app.repo}/blob/${app.sha}/${rel}`, repo: `https://github.com/${app.repo}`, license: app.license, licenseKind: 'permissive', author: app.repo.split('/')[0] },
        status: 'untested',
        addedAt: o.today,
      }
      writeFileSync(join(itemDir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
      rep.written.push(`${library}/${name}`)
    }
    if (o.write && rep.written.length) {
      writeFileSync(join(outDir, 'LICENSE'), readFileSync(lic, 'utf8'))
      writeFileSync(
        join(outDir, 'library.json'),
        JSON.stringify({ library, title: app.repo.split('/')[1], url: `https://github.com/${app.repo}`, repo: `https://github.com/${app.repo}`, license: app.license, licenseKind: 'permissive', notes: `Piezas sacadas de la app ${app.repo} (SHA ${app.sha.slice(0, 10)}) con el importer «desde apps»: solo los componentes que se sostienen solos.` }, null, 2) + '\n',
      )
    }
    return rep
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2)
  const arg = (k: string) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : undefined)
  const list = JSON.parse(readFileSync(resolve(arg('list') ?? 'apps.json'), 'utf8')) as AppSpec[]
  const work = resolve(arg('work') ?? '/dev/shm/from-app')
  mkdirSync(work, { recursive: true })
  const pkg = JSON.parse(readFileSync(join(REG_ROOT, 'package.json'), 'utf8')) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
  const installed = new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }))
  const shadcn = new Set(readdirSync(join(ITEMS_DIR, 'shadcn')).filter((n) => existsSync(join(ITEMS_DIR, 'shadcn', n, 'item.json'))))
  const today = new Date().toISOString().slice(0, 10)
  const reports: AppReport[] = []
  for (const app of list) {
    const r = importApp(app, work, { write: argv.includes('--write'), installed, shadcn, today })
    reports.push(r)
    console.log(`${r.error ? '✖' : '✔'} ${app.repo}: ${r.error ?? `${r.portable}/${r.files} portables${r.written.length ? `, ${r.written.length} escritos` : ''}`}`)
  }
  const out = arg('report')
  if (out) writeFileSync(resolve(out), JSON.stringify(reports, null, 2))
}
