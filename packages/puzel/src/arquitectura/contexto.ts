/**
 * Lo que todos los detectores necesitan de la carpeta, calculado una vez: paquetes (npm, Python, Go, Ruby, PHP) con su
 * línea, variables de entorno (de los ejemplos y las que lee el código), archivos de código sin pruebas, e imports.
 */
import { parse as parseYaml } from 'yaml'
import { buscar, evidencia, todas, type Archivo, type Lectura } from './leer'
import type { Evidencia } from './tipos'

export interface Dep { nombre: string; version: string; ev: Evidencia; eco: 'npm' | 'py' | 'go' | 'rb' | 'php' }
export interface Ctx {
  dir: string
  archivos: Archivo[]
  porRuta: Map<string, Archivo>
  /** código fuente de la app (sin pruebas, ni ejemplos, ni scripts de configuración) */
  codigo: Archivo[]
  deps: Map<string, Dep>
  /** variables de los .env.example (nombre → evidencia) */
  envEjemplo: Map<string, Evidencia>
  /** variables que lee el código (nombre → evidencias) */
  envCodigo: Map<string, Evidencia[]>
  lenguajes: Set<string>
  monorepo: boolean
  deApp: boolean
  /** yaml leído con cuidado */
  yaml: (a: Archivo) => unknown
  tieneDep: (re: RegExp) => Dep | undefined
  depsQue: (re: RegExp) => Dep[]
  /** archivos de código que importan un paquete (o un prefijo) */
  importan: (paquete: RegExp) => { a: Archivo; ev: Evidencia }[]
}

const ES_CODIGO = /\.(tsx?|jsx?|mjs|cjs|mts|cts|svelte|vue|astro|py|go|rb|php)$/
const ES_PRUEBA = /(^|\/)(tests?|__tests__|__mocks__|e2e|cypress|playwright|fixtures?|examples?|ejemplos?|stories|storybook|docs|scripts?\/seed|\.github)\//i
const ES_PRUEBA_ARCHIVO = /\.(test|spec|stories|e2e|cy)\.\w+$|(^|\/)(test_[\w]+|[\w]+_test)\.(py|go)$|(^|\/)(vite|vitest|jest|playwright|tailwind|postcss|eslint|prettier|babel|webpack|rollup|tsup|svelte|astro|nuxt|next|remix)\.config\.\w+$/i

export function contexto(dir: string, l: Lectura): Ctx {
  const archivos = l.archivos
  const porRuta = new Map(archivos.map((a) => [a.ruta, a]))
  const codigo = archivos.filter((a) => ES_CODIGO.test(a.ruta) && !ES_PRUEBA.test(a.ruta) && !ES_PRUEBA_ARCHIVO.test(a.ruta) && !/\.d\.ts$/.test(a.ruta))
  const deps = new Map<string, Dep>()
  const lenguajes = new Set<string>()
  const pon = (d: Dep) => !deps.has(d.nombre) && deps.set(d.nombre, d)
  let paquetes = 0
  for (const a of archivos) {
    const prof = a.ruta.split('/').length
    if (/(^|\/)package\.json$/.test(a.ruta) && prof <= 4) {
      paquetes++
      try {
        const j = JSON.parse(a.texto) as Record<string, Record<string, string> | undefined>
        for (const k of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
          for (const [n, v] of Object.entries(j[k] ?? {})) {
            const i = a.texto.indexOf(`"${n}"`)
            pon({ nombre: n, version: String(v), ev: evidencia(a, Math.max(0, i)), eco: 'npm' })
          }
        }
      } catch {}
    } else if (/(^|\/)requirements[\w.-]*\.txt$/.test(a.ruta) && prof <= 3) {
      for (const m of todas(a, /^\s*([A-Za-z0-9][A-Za-z0-9._-]*)(\[[^\]]*\])?\s*([=<>~!].*)?$/m)) pon({ nombre: m[1]!.toLowerCase().replace(/_/g, '-'), version: (m[3] ?? '').trim(), ev: evidencia(a, m.index!), eco: 'py' })
    } else if (/(^|\/)pyproject\.toml$/.test(a.ruta) && prof <= 3) {
      // [project] dependencies = ["fastapi>=0.1", …] y [tool.poetry.dependencies] fastapi = "…"
      for (const m of todas(a, /^\s*["']([A-Za-z0-9][A-Za-z0-9._-]*)(?:\[[^\]]*\])?\s*([=<>~!][^"']*)?["']\s*,?\s*$/m)) pon({ nombre: m[1]!.toLowerCase().replace(/_/g, '-'), version: (m[2] ?? '').trim(), ev: evidencia(a, m.index!), eco: 'py' })
      const poetry = /\[tool\.poetry\.dependencies\]([\s\S]*?)(\n\[|$)/.exec(a.texto)
      if (poetry) for (const m of poetry[1]!.matchAll(/^\s*([A-Za-z0-9][A-Za-z0-9._-]*)\s*=/gm)) if (m[1] !== 'python') pon({ nombre: m[1]!.toLowerCase().replace(/_/g, '-'), version: '', ev: evidencia(a, poetry.index + poetry[0].indexOf(m[0])), eco: 'py' })
    } else if (/(^|\/)Pipfile$/.test(a.ruta)) {
      for (const m of todas(a, /^\s*([A-Za-z0-9][A-Za-z0-9._-]*)\s*=\s*["'*{]/m)) pon({ nombre: m[1]!.toLowerCase(), version: '', ev: evidencia(a, m.index!), eco: 'py' })
    } else if (/(^|\/)go\.mod$/.test(a.ruta)) {
      for (const m of todas(a, /^\s*(?:require\s+)?([a-z0-9.-]+\.[a-z]+\/[^\s]+)\s+(v[^\s]+)/m)) pon({ nombre: m[1]!, version: m[2]!, ev: evidencia(a, m.index!), eco: 'go' })
    } else if (/(^|\/)Gemfile$/.test(a.ruta)) {
      for (const m of todas(a, /^\s*gem\s+['"]([\w-]+)['"]/m)) pon({ nombre: m[1]!, version: '', ev: evidencia(a, m.index!), eco: 'rb' })
    } else if (/(^|\/)composer\.json$/.test(a.ruta) && prof <= 3) {
      try {
        const j = JSON.parse(a.texto) as { require?: Record<string, string> }
        for (const [n, v] of Object.entries(j.require ?? {})) pon({ nombre: n, version: v, ev: evidencia(a, Math.max(0, a.texto.indexOf(`"${n}"`))), eco: 'php' })
      } catch {}
    }
  }
  for (const a of codigo) {
    const ext = /\.(\w+)$/.exec(a.ruta)?.[1] ?? ''
    lenguajes.add(({ ts: 'TypeScript', tsx: 'TypeScript', mts: 'TypeScript', cts: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript', py: 'Python', go: 'Go', rb: 'Ruby', php: 'PHP', svelte: 'Svelte', vue: 'Vue', astro: 'Astro' } as Record<string, string>)[ext] ?? ext)
  }
  const envEjemplo = new Map<string, Evidencia>()
  for (const a of archivos.filter((x) => /(^|\/)\.env\.[\w.]+$/.test(x.ruta))) for (const m of todas(a, /^\s*(?:export\s+)?([A-Z][A-Z0-9_]{1,80})\s*=/m)) if (!envEjemplo.has(m[1]!)) envEjemplo.set(m[1]!, evidencia(a, m.index!, 'config'))
  const envCodigo = new Map<string, Evidencia[]>()
  const RE_ENV = /Deno\.env\.get\(\s*['"`]([A-Z][A-Z0-9_]{1,80})['"`]|(?:process\.env|import\.meta\.env|\benv)\s*(?:\.\s*|\[\s*['"`]|\(\s*['"`])([A-Z][A-Z0-9_]{1,80})|getenv\(\s*['"]([A-Z][A-Z0-9_]{1,80})['"]|environ(?:\.get\(|\[)\s*['"]([A-Z][A-Z0-9_]{1,80})['"]|\bENV(?:\.fetch\(|\[)\s*['"]([A-Z][A-Z0-9_]{1,80})['"]|\benv\(\s*['"]([A-Z][A-Z0-9_]{1,80})['"]|os\.Getenv\(\s*"([A-Z][A-Z0-9_]{1,80})"|import\s*\{([^}]*)\}\s*from\s*['"]\$env\/(?:static|dynamic)\/(?:private|public)['"]/
  for (const a of codigo) {
    for (const m of todas(a, RE_ENV)) {
      const nombres = m[8] ? m[8].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]!).filter((x) => /^[A-Z][A-Z0-9_]+$/.test(x)) : [m.slice(1, 8).find(Boolean)!]
      for (const n of nombres) {
        const xs = envCodigo.get(n) ?? []
        if (xs.length < 6) xs.push(evidencia(a, m.index!))
        envCodigo.set(n, xs)
      }
    }
  }
  const yamlCache = new Map<string, unknown>()
  const yaml = (a: Archivo) => {
    if (!yamlCache.has(a.ruta)) {
      try {
        yamlCache.set(a.ruta, parseYaml(a.texto, { maxAliasCount: 50, merge: true }))
      } catch {
        yamlCache.set(a.ruta, null)
      }
    }
    return yamlCache.get(a.ruta)
  }
  const importCache = new Map<string, { a: Archivo; ev: Evidencia }[]>()
  const importan = (re: RegExp) => {
    const k = re.source
    if (importCache.has(k)) return importCache.get(k)!
    const out: { a: Archivo; ev: Evidencia }[] = []
    const fuente = re.source.replace(/^\^/, '').replace(/\$$/, '')
    const js = new RegExp(`(?:from\\s+|import\\s*\\(\\s*|require\\(\\s*|import\\s+)['"\`](?:${fuente})(?:['"\`/])`)
    const fuentePy = fuente.replace(/-/g, '_')
    const py = new RegExp(`^\\s*(?:from\\s+(?:${fuentePy})(?:\\.[\\w.]+)?\\s+import|import\\s+(?:${fuentePy})\\b)`, 'm')
    const go = new RegExp(`"(?:${fuente})(?:/[^"]*)?"`)
    for (const a of codigo) {
      const r = a.ruta.endsWith('.py') ? py : a.ruta.endsWith('.go') ? go : js
      const ev = buscar(a, r)
      if (ev) out.push({ a, ev })
    }
    importCache.set(k, out)
    return out
  }
  const lista = [...deps.values()]
  return {
    dir,
    archivos,
    porRuta,
    codigo,
    deps,
    envEjemplo,
    envCodigo,
    lenguajes,
    monorepo: paquetes > 1 || archivos.some((a) => /^(pnpm-workspace\.yaml|turbo\.json|nx\.json|lerna\.json)$/.test(a.ruta)),
    deApp: porRuta.has('puzel.json') || archivos.some((a) => a.ruta.startsWith('servidor/base/')),
    yaml,
    tieneDep: (re) => lista.find((d) => re.test(d.nombre)),
    depsQue: (re) => lista.filter((d) => re.test(d.nombre)),
    importan,
  }
}

/** Evidencias de que se usa una variable: la del código primero, después la del ejemplo. */
export function evEnv(ctx: Ctx, nombre: string): Evidencia[] {
  return [...(ctx.envCodigo.get(nombre) ?? []).slice(0, 2), ...(ctx.envEjemplo.has(nombre) ? [ctx.envEjemplo.get(nombre)!] : [])]
}
export const envConocida = (ctx: Ctx, nombre: string) => ctx.envCodigo.has(nombre) || ctx.envEjemplo.has(nombre)
