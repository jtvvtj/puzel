/**
 * Qué tipo de software es una carpeta, mirando solo sus archivos (sin correr nada): en qué lenguajes está, qué
 * archivos de paquetes tiene y si es un programa de terminal o una app web.
 */
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs'
import { join } from 'node:path'
import type { Perfil } from './tipos'

/** Carpetas que no son código propio (paquetes bajados, compilados, cachés). */
export const SALTAR = new Set(['node_modules', '.git', 'target', 'vendor', 'dist', 'build', '.venv', 'venv', '__pycache__', '.puzel', '.next', '.tox', '.mypy_cache', '.pytest_cache', '.ruff_cache', '.puzel-venv', '.puzel-cache', '.puzel-bin', '.gradle', '.idea', 'coverage'])

/** Los archivos de la carpeta (rutas con «/»), sin entrar a enlaces ni a las carpetas de SALTAR. */
export function listar(dir: string, tope = 20_000): string[] {
  const fuera: string[] = []
  const ver = (d: string, rel: string) => {
    let hay: import('node:fs').Dirent[]
    try {
      hay = readdirSync(d, { withFileTypes: true })
    } catch {
      return
    }
    hay.sort((a, b) => (a.name < b.name ? -1 : 1))
    for (const e of hay) {
      if (fuera.length >= tope) return
      const r = rel ? `${rel}/${e.name}` : e.name
      if (e.isSymbolicLink()) continue
      if (e.isDirectory()) {
        if (!SALTAR.has(e.name)) ver(join(d, e.name), r)
      } else if (e.isFile()) fuera.push(r)
    }
  }
  ver(dir, '')
  return fuera
}

/** Lee un archivo de la app como texto, sin seguir enlaces y con tope de tamaño. null si no existe o no se puede. */
export function leer(dir: string, rel: string, tope = 1024 * 1024): string | null {
  try {
    const p = join(dir, rel)
    const st = lstatSync(p)
    if (!st.isFile()) return null
    const fd = openSync(p, 'r')
    try {
      const b = Buffer.alloc(Math.min(st.size, tope))
      readSync(fd, b, 0, b.length, 0)
      return b.toString('utf8')
    } finally {
      closeSync(fd)
    }
  } catch {
    return null
  }
}

/** Un lector de TOML de lo justo: secciones y claves simples (`clave = "valor"`). Las listas quedan como texto. */
export function toml(texto: string): Map<string, Record<string, string>[]> {
  const fuera = new Map<string, Record<string, string>[]>()
  let actual: Record<string, string> = {}
  fuera.set('', [actual])
  let clave = ''
  let abierta = 0
  for (const crudo of texto.split('\n')) {
    const l = crudo.replace(/\s+#.*$/, '').trim()
    if (abierta > 0 && clave) {
      actual[clave] += `\n${l}`
      abierta += (l.match(/\[/g)?.length ?? 0) - (l.match(/\]/g)?.length ?? 0)
      continue
    }
    const sec = /^\[\[?\s*([^\]]+?)\s*\]\]?$/.exec(l)
    if (sec) {
      actual = {}
      const n = sec[1]!.replace(/["']/g, '')
      fuera.set(n, [...(fuera.get(n) ?? []), actual])
      continue
    }
    const kv = /^("?[\w.-]+"?)\s*=\s*(.*)$/.exec(l)
    if (!kv) continue
    clave = kv[1]!.replace(/"/g, '')
    const v = kv[2]!.trim()
    actual[clave] = /^"(.*)"$|^'(.*)'$/.test(v) ? v.slice(1, -1) : v
    abierta = v.startsWith('[') ? (v.match(/\[/g)?.length ?? 0) - (v.match(/\]/g)?.length ?? 0) : 0
  }
  return fuera
}
export const seccion = (t: Map<string, Record<string, string>[]>, n: string) => t.get(n)?.[0] ?? null

const EXT: Record<string, string> = { go: 'go', rs: 'rust', py: 'python', js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript', mts: 'typescript', php: 'php', rb: 'ruby', java: 'java', kt: 'kotlin', c: 'c', h: 'c', cc: 'c++', cpp: 'c++', hpp: 'c++', cs: 'csharp', swift: 'swift', lua: 'lua', sh: 'shell' }
export const MANIFIESTOS = ['package.json', 'go.mod', 'Cargo.toml', 'pyproject.toml', 'setup.py', 'setup.cfg', 'requirements.txt', 'Pipfile', 'composer.json', 'Gemfile', 'pom.xml', 'build.gradle', 'build.gradle.kts', 'CMakeLists.txt', 'platformio.ini']

const WEB_JS = /"(react|react-dom|next|vue|svelte|@sveltejs\/kit|nuxt|astro|vite|express|fastify|koa|hono|@nestjs\/core|@remix-run\/[\w-]+|solid-js|@angular\/core)"\s*:/
const WEB_PY = /\b(django|flask|fastapi|starlette|tornado|aiohttp|sanic|streamlit|gradio|frappe)\b/i
const WEB_GO = /\b(github\.com\/gin-gonic\/gin|github\.com\/labstack\/echo|github\.com\/gofiber\/fiber|github\.com\/go-chi\/chi|github\.com\/gorilla\/mux|github\.com\/beego)/
const WEB_RS = /^\s*(actix-web|axum|rocket|warp|tauri|leptos|yew|dioxus|poem|salvo|bevy|iced|eframe|egui|slint)\s*=/m
const CLI_GO = /\b(github\.com\/spf13\/cobra|github\.com\/urfave\/cli|github\.com\/alecthomas\/kong|github\.com\/jessevdk\/go-flags)/

/** Archivos Go de un paquete «main» (el programa), buscando en la raíz y en cmd/<algo>/. */
export function mainsDeGo(dir: string, lista: string[]): string[] {
  const carpetas = [...new Set(lista.filter((f) => /^(cmd\/[^/]+\/)?[^/]+\.go$/.test(f) && !f.endsWith('_test.go')).map((f) => f.split('/').slice(0, -1).join('/')))]
  return carpetas.filter((c) => lista.some((f) => f.split('/').slice(0, -1).join('/') === c && f.endsWith('.go') && /^\s*package\s+main\b/m.test(leer(dir, f, 64 * 1024) ?? '')))
}

/** Qué es la carpeta. Puro respecto de los archivos: no corre nada. */
export function detectar(dir: string, lista = listar(dir)): Perfil {
  const cuenta = new Map<string, number>()
  for (const f of lista) {
    const l = EXT[f.split('.').pop()?.toLowerCase() ?? '']
    if (l) cuenta.set(l, (cuenta.get(l) ?? 0) + 1)
  }
  const lenguajes = [...cuenta].sort((a, b) => b[1] - a[1]).map(([l]) => l)
  const manifiestos = lista.filter((f) => f.split('/').length <= 2 && MANIFIESTOS.includes(f.split('/').pop()!))
  const hay = (f: string) => lista.includes(f)
  const pkg = leer(dir, 'package.json') ?? ''
  const py = `${leer(dir, 'pyproject.toml') ?? ''}\n${leer(dir, 'setup.py') ?? ''}\n${leer(dir, 'setup.cfg') ?? ''}`
  const reqs = lista.filter((f) => /^requirements[\w.-]*\.txt$/.test(f)).map((f) => leer(dir, f) ?? '').join('\n')
  const gomod = leer(dir, 'go.mod') ?? ''
  const cargo = leer(dir, 'Cargo.toml') ?? ''
  let pkgJson: { bin?: unknown } = {}
  try {
    pkgJson = JSON.parse(pkg) as { bin?: unknown }
  } catch {}

  const web =
    WEB_JS.test(pkg) || WEB_PY.test(`${py}\n${reqs}`) || WEB_GO.test(gomod) || WEB_RS.test(cargo) || hay('manage.py') || hay('artisan') || hay('docker-compose.yml') || hay('compose.yaml') || hay('docker-compose.yaml') || hay('compose.yml')
  let terminal = false
  let motivo = ''
  if (pkgJson.bin) [terminal, motivo] = [true, 'package.json declara un programa («bin»)']
  else if (/^\[(project|tool\.poetry)\.scripts\]/m.test(py) || /console_scripts/.test(py)) [terminal, motivo] = [true, 'declara un programa para la terminal (scripts / console_scripts)']
  else if (cargo && (/^\[\[bin\]\]/m.test(cargo) || hay('src/main.rs')) && !WEB_RS.test(cargo)) [terminal, motivo] = [true, 'es un programa de Rust (src/main.rs) sin partes web ni de ventanas']
  else if (gomod && !WEB_GO.test(gomod) && (CLI_GO.test(gomod) || mainsDeGo(dir, lista).length > 0)) [terminal, motivo] = [true, 'es un programa de Go (package main) sin partes web']
  else if (!web && lenguajes[0] === 'python' && lista.some((f) => /(^|\/)__main__\.py$/.test(f))) [terminal, motivo] = [true, 'es un programa de Python que se corre con «python -m»']
  if (!motivo) motivo = web ? 'parece una app web o un servidor' : 'no encontré un programa para la terminal'
  return { lenguajes, manifiestos, terminal, motivo, web: web && !terminal }
}
