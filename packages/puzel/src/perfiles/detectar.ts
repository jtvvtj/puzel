/**
 * Qué tipo de software es una carpeta, mirando solo sus archivos (sin correr nada): en qué lenguajes está, qué
 * archivos de paquetes tiene y si es un programa de terminal o una app web.
 */
import { sistemaDe } from './empresa/sistema'
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs'
import { join } from 'node:path'
import type { Perfil, TipoSoftware } from './tipos'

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
  const motivos = tiposDe(dir, lista, { pkg, py: `${py}\n${reqs}`, cargo, web: web && !terminal, terminal, lenguajes })
  return { lenguajes, manifiestos, terminal, motivo, web: web && !terminal, tipos: Object.keys(motivos) as TipoSoftware[], motivos }
}

// ---------------------------------------------------------------- tipos de software

/** Paquetes de marcos de agentes (Python y JavaScript). */
const AGENTES_PY = /(?:^|["'\s,\[])(langgraph|crewai|openai-agents|pydantic-ai(?:-slim)?|pyautogen|autogen-agentchat|ag2|llama-index-agent[\w-]*|smolagents|claude-agent-sdk|google-adk|agno|letta|haystack-ai|semantic-kernel|camel-ai|langchain-agents?)\b/im
const AGENTES_JS = /"(@langchain\/langgraph|@openai\/agents|@mastra\/core|@anthropic-ai\/claude-agent-sdk|@voltagent\/core|llamaindex|@llamaindex\/workflow|@inngest\/agent-kit|@ai-sdk\/agent|beeai-framework)"\s*:/
/** Lo mismo, visto en el código (por si las dependencias no lo dicen). */
const AGENTES_COD = /^\s*(?:from\s+(?:langgraph|crewai|pydantic_ai|smolagents|autogen_agentchat|autogen|llama_index\.core\.agent|claude_agent_sdk|google\.adk|agno\.agent|haystack\.components\.agents)\b|from\s+agents\s+import\s+[^\n]*\b(?:Agent|Runner)\b)|from\s+["'](?:@openai\/agents|@langchain\/langgraph[\w/-]*|@mastra\/core[\w/-]*)["']/m
/** Un bucle propio con el SDK de la IA y herramientas (sin marco). */
const SDK_IA = /^\s*(?:from\s+(?:openai|anthropic|ollama|litellm)\s+import|import\s+(?:openai|anthropic|ollama|litellm)\b)|from\s+["'](?:openai|@anthropic-ai\/sdk|ollama)["']/m
const BUCLE_HERRAMIENTAS = /["']tool_use["']|\.tool_calls\b|["']tool_result["']|function_call_output/
const N8N_AGENTE = /"type"\s*:\s*"@n8n\/n8n-nodes-langchain\.(agent|agentTool|toolWorkflow)"/
const JUEGOS_PY = /(?:^|["'\s,\[])(pygame(?:-ce)?|arcade|pyglet|ursina|panda3d)\b/im
const JUEGOS_JS = /"(phaser|pixi\.js|three|babylonjs|@babylonjs\/core|kaboom|kaplay|excalibur|melonjs|playcanvas)"\s*:/
const FACTURACION = /factur|invoice|billing|contab|accounting|inventar|inventory|nomina|payroll|erp/i

interface Leido { pkg: string; py: string; cargo: string; web: boolean; terminal: boolean; lenguajes: string[] }
/**
 * Qué tipos de software parece la carpeta, con el motivo (en simple). Se mira solo lo que dicen sus archivos; puede ser
 * de más de un tipo (un juego en Python que además es biblioteca, por ejemplo).
 */
export function tiposDe(dir: string, lista: string[], x: Leido): Partial<Record<TipoSoftware, string>> {
  const fuera: Partial<Record<TipoSoftware, string>> = {}
  const hay = (f: string) => lista.includes(f)
  const nombre = (f: string) => f.slice(f.lastIndexOf('/') + 1)
  const poco = (f: string) => f.split('/').length <= 3

  // ---- agentes de IA
  const dep = AGENTES_PY.exec(x.py)?.[1] ?? AGENTES_JS.exec(x.pkg)?.[1]
  if (dep) fuera.agentes = `usa ${dep}, un marco para hacer agentes de IA`
  else {
    const codigo = lista.filter((f) => /\.(py|[cm]?[jt]sx?)$/.test(f) && poco(f)).slice(0, 400)
    const visto = codigo.find((f) => AGENTES_COD.test(leer(dir, f, 128 * 1024) ?? ''))
    const bucle = visto ? undefined : codigo.find((f) => { const t = leer(dir, f, 128 * 1024) ?? ''; return SDK_IA.test(t) && BUCLE_HERRAMIENTAS.test(t) })
    if (visto) fuera.agentes = `${visto} usa un marco para hacer agentes de IA`
    else if (bucle) fuera.agentes = `${bucle} le da herramientas a la IA y las corre`
    else {
      const flujo = lista.filter((f) => f.endsWith('.json') && poco(f)).slice(0, 200).find((f) => N8N_AGENTE.test(leer(dir, f, 2 * 1024 * 1024) ?? ''))
      if (flujo) fuera.agentes = `${flujo} es un flujo de n8n con un agente de IA`
    }
  }

  // ---- sistemas de empresa (ERP, facturación)
  const manifiestoOdoo = lista.find((f) => nombre(f) === '__manifest__.py' && poco(f))
  if (manifiestoOdoo) fuera.empresa = `${manifiestoOdoo} es un módulo de Odoo`
  else if (lista.some((f) => nombre(f) === 'hooks.py' && poco(f) && /app_name|app_title/.test(leer(dir, f, 64 * 1024) ?? '')) && lista.some((f) => nombre(f) === 'modules.txt')) fuera.empresa = 'es una app de Frappe o ERPNext'
  else if (lista.some((f) => /(^|\/)core\/modules\/mod\w+\.class\.php$/.test(f)) || /dolibarr/i.test(leer(dir, 'composer.json') ?? '')) fuera.empresa = 'es un módulo de Dolibarr'
  else if (hay('artisan') && /laravel\/framework/.test(leer(dir, 'composer.json') ?? '') && lista.some((f) => /^(app|modules?|Modules)\//.test(f) && FACTURACION.test(f))) fuera.empresa = 'es una app de Laravel con módulos de facturación o inventario'
  else {
    // los sistemas de empresa conocidos (Dolibarr, Odoo, InvenTree, Twenty, ERPNext), enteros
    const s = sistemaDe(dir, lista)
    if (s) fuera.empresa = s.motivo
  }

  // ---- electrónica
  const ino = lista.find((f) => /\.(ino|kicad_pcb|kicad_sch)$/.test(f))
  if (hay('platformio.ini')) fuera.electronica = 'tiene platformio.ini (un programa para placas)'
  else if (ino) fuera.electronica = `${ino} es ${ino.endsWith('.ino') ? 'un programa de Arduino' : 'un circuito de KiCad'}`

  // ---- juegos
  const bevy = /^\s*(bevy|macroquad|ggez|fyrox)\s*=/m.exec(x.cargo)?.[1]
  const juegoPy = JUEGOS_PY.exec(x.py)?.[1]
  const juegoJs = JUEGOS_JS.exec(x.pkg)?.[1]
  if (hay('project.godot')) fuera.juegos = 'es un proyecto de Godot (project.godot)'
  else if (bevy) fuera.juegos = `usa ${bevy}, un motor de juegos de Rust`
  else if (juegoPy) fuera.juegos = `usa ${juegoPy}, para hacer juegos en Python`
  else if (hay('main.lua') && (hay('conf.lua') || /\blove\.(load|draw|update)\b/.test(leer(dir, 'main.lua', 256 * 1024) ?? ''))) fuera.juegos = 'es un juego de LÖVE (main.lua)'
  else if (juegoJs) fuera.juegos = `usa ${juegoJs}, para hacer juegos en la web`

  // ---- ingeniería inversa: una carpeta de muestras y la ficha del caso
  const caso = lista.find((f) => /^(caso|CASO)\.(ya?ml|md|json)$/.test(f))
  if (caso && lista.some((f) => f.startsWith('muestras/'))) fuera.inversa = `tiene muestras/ y la ficha del caso (${caso})`

  // ---- bibliotecas (código para que lo usen otros programas, no una app)
  if (!x.web && !x.terminal && !fuera.juegos && !fuera.empresa) {
    let pkg: { exports?: unknown; main?: unknown; module?: unknown; private?: unknown } = {}
    try {
      pkg = JSON.parse(x.pkg || '{}')
    } catch {}
    const libRs = x.cargo && (/^\[lib\]/m.test(x.cargo) || hay('src/lib.rs')) && !hay('src/main.rs')
    const libPy = (hay('pyproject.toml') || hay('setup.py')) && /^\s*name\s*=|name\s*=\s*['"]/m.test(x.py) && !hay('manage.py')
    if (pkg.exports || ((pkg.main || pkg.module) && pkg.private !== true && x.pkg)) fuera.bibliotecas = 'package.json dice qué ofrece a otros programas («exports» o «main») y no es una app'
    else if (libRs) fuera.bibliotecas = 'es una biblioteca de Rust (src/lib.rs)'
    else if (libPy && !fuera.agentes) fuera.bibliotecas = 'es un paquete de Python para instalar, sin app ni programa de terminal'
  }
  return fuera
}
