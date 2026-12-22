/**
 * Qué apps del catálogo puede copiar Puzel («Usar esta como base»), mirando sus archivos en GitHub sin bajarlas ni ejecutarlas.
 * Escribe data/apps/bases.json: repo → forma y carpeta.   pnpm --filter @puzel/catalog bases [--solo a/b,c/d]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import pLimit from 'p-limit'
import { ghRest } from './github'

export type Forma = 'next-app' | 'next-pages' | 'vite-react'
export interface Base { forma: Forma; carpeta: string; comparte?: true }
const LIBRE = /^(MIT|Apache-2\.0|BSD-[23]-Clause|ISC|0BSD|Unlicense|CC0-1\.0)$/i
/** Carpetas que traen una app, pero no la que la persona vio: ejemplos, documentación y pruebas. */
const APARTE = /(^|\/)(examples?|demos?|docs?|documentation|e2e|tests?|fixtures?|__\w+__|templates?|playgrounds?|storybook|node_modules|\.[\w-]+|landing|marketing|email\w*|mobile|native|extension|desktop|electron|src-tauri)(\/|$)/i
const PREFIERE = [/(^|\/)(web|webapp|app|frontend|client|www|site|dashboard|ui)$/i]

export function elegir(archivos: string[], pkgs: Record<string, { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }>): Base | null {
  const hay = new Set(archivos)
  const xs: (Base & { paginas: number })[] = []
  for (const [f, p] of Object.entries(pkgs)) {
    const carpeta = f === 'package.json' ? '' : f.slice(0, -'/package.json'.length)
    if (carpeta && APARTE.test(carpeta)) continue
    const d = { ...p.devDependencies, ...p.dependencies }
    // con React de ayudante pero hecha en Vue, Svelte, Solid o Preact: no es una app de React
    if (!d.react || d.expo || d['react-native'] || d.vue || d.svelte || d['solid-js'] || d.preact || d['@angular/core']) continue
    const de = (re: string) => archivos.filter((a) => a.startsWith(carpeta ? `${carpeta}/` : '') && new RegExp(re).test(carpeta ? a.slice(carpeta.length + 1) : a)).length
    const comparte = Object.values(d).some((v) => /^workspace:|^\*$/.test(v)) ? { comparte: true as const } : {}
    const app = d.next ? de('^(src/)?app/(.*/)?page\\.[jt]sx?$') : 0
    const pages = d.next ? de('^(src/)?pages/(?!api/|_)(.*)\\.[jt]sx?$') : 0
    const en = (x: string) => hay.has(carpeta ? `${carpeta}/${x}` : x)
    if (app) xs.push({ forma: 'next-app', carpeta, ...comparte, paginas: app })
    else if (pages) xs.push({ forma: 'next-pages', carpeta, ...comparte, paginas: pages })
    else if (d.vite && en('index.html') && !d.electron && !Object.keys(d).some((k) => k.startsWith('@tauri-apps/'))) xs.push({ forma: 'vite-react', carpeta, ...comparte, paginas: de('\\.[jt]sx$') / 10 })
  }
  const peso = (b: Base) => (b.carpeta === '' ? 3 : PREFIERE.some((r) => r.test(b.carpeta)) ? 2 : 1)
  const [b] = xs.sort((a, c) => peso(c) - peso(a) || c.paginas - a.paginas)
  if (!b) return null
  const { paginas: _, ...r } = b
  return r
}

if (process.argv[1]?.endsWith('bases.ts')) {
  const dir = join(import.meta.dirname, '..', '..', '..', 'data', 'apps')
  const solo = process.argv[process.argv.indexOf('--solo') + 1]?.split(',')
  const filas = (JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as { rows: { r: string; l: string | null; k: string; p: string[]; s: string[]; sc: number }[] }).rows
  const van = process.argv.includes('--solo') ? solo! : filas.filter((a) => a.l && LIBRE.test(a.l) && a.k !== 'example' && (!a.p.length || a.p.includes('web')) && a.sc >= 35 && (a.s.includes('nextjs') || a.s.includes('react'))).map((a) => a.r)
  const limite = pLimit(12)
  const out: Record<string, Base> = {}
  const mirados = new Set<string>()
  let van2 = 0
  let sin = 0
  await Promise.all(van.map((r) => limite(async () => {
    try {
      const j = (await ghRest<{ tree?: { path: string; type: string }[] }>(`/repos/${r}/git/trees/HEAD?recursive=1`, { retries: 3 }))?.data ?? {}
      const fs = (j.tree ?? []).filter((x) => x.type === 'blob').map((x) => x.path)
      const ps = fs.filter((f) => /(^|\/)package\.json$/.test(f) && f.split('/').length <= 4 && !APARTE.test(f.replace(/\/?package\.json$/, ''))).slice(0, 25)
      const pkgs: Parameters<typeof elegir>[1] = {}
      for (const f of ps) pkgs[f] = await fetch(`https://raw.githubusercontent.com/${r}/HEAD/${f}`).then((x) => (x.ok ? (x.json() as Promise<object>) : {})).catch(() => ({}))
      const b = elegir(fs, pkgs)
      if (j.tree) mirados.add(r)
      if (b) out[r] = b
    } catch {
      sin++
    }
    if (++van2 % 200 === 0) console.log(`${van2} de ${van.length}`)
  })))
  const orden = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
  // --solo: esas se vuelven a mirar y se actualizan (o salen) en bases.json; las demás quedan como estaban
  const antes = process.argv.includes('--solo') ? (JSON.parse(readFileSync(join(dir, 'bases.json'), 'utf8')) as Record<string, Base>) : {}
  // solo salen las que sí se pudieron mirar
  if (process.argv.includes('--solo')) for (const r of solo!) if (mirados.has(r)) delete antes[r]
  const todo = Object.fromEntries(Object.entries({ ...antes, ...orden }).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(join(dir, 'bases.json'), `${JSON.stringify(todo).replace(/\},/g, '},\n')}\n`)
  const cuenta: Record<string, number> = {}
  for (const b of Object.values(out)) cuenta[`${b.forma}${b.carpeta ? ' subcarpeta' : ''}${b.comparte ? ' comparte' : ''}`] = (cuenta[`${b.forma}${b.carpeta ? ' subcarpeta' : ''}${b.comparte ? ' comparte' : ''}`] ?? 0) + 1
  console.log(`miradas ${van.length}, sirven ${Object.keys(out).length}, sin poder mirar ${sin}`, cuenta)
}
