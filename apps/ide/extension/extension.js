/**
 * Integración de Puzel en el IDE (fork liviano de VS Code). Sin dependencias ni paso de build: JavaScript plano que
 * usa el mismo Studio y el mismo CLI de Puzel de este repo.
 *
 * - Libro / canvas / recursos: el Studio local en un panel (iframe con CSP que solo permite su dirección).
 * - «Pedir a Puzel»: el Studio avisa al panel con postMessage; aquí se valida el id y se corre `puzel add` en la
 *   carpeta abierta, sin shell (el id nunca pasa por una línea de comandos interpretada).
 * - Agente: terminal con `puzel open` (Claude Code / OpenCode / Codex ya conectados al MCP de Puzel).
 * - Crear app: `puzel plan "<pedido>" --add` en la carpeta abierta (crea el proyecto, encaja, instala y compila).
 */
const vscode = require('vscode')
const { spawn } = require('node:child_process')
const { existsSync, readFileSync } = require('node:fs')
const { join } = require('node:path')
const { randomBytes } = require('node:crypto')

/** @type {import('node:child_process').ChildProcess | null} */
let studio = null
/** @type {vscode.OutputChannel} */
let out
const ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9._-]*$/

/**
 * Ajuste solo del usuario (nunca del proyecto abierto): una carpeta descargada no puede cambiar qué programa corre
 * Puzel ni a qué dirección habla el panel del Studio.
 */
function userSetting(key) {
  const i = vscode.workspace.getConfiguration('puzel').inspect(key)
  return i?.globalValue ?? i?.defaultValue
}

function puzelRoot() {
  // «puzel.tghRoot» y TGH_ROOT son los nombres de antes: siguen valiendo para quien ya los tenía puestos
  for (const cfg of [userSetting('root'), userSetting('tghRoot')]) if (typeof cfg === 'string' && cfg) return cfg
  const env = process.env.PUZEL_ROOT || process.env.TGH_ROOT
  if (env) return env
  // el script de compilación del IDE deja aquí la carpeta del repo con el que se armó
  const baked = join(__dirname, 'puzel-root.json')
  if (existsSync(baked)) return JSON.parse(readFileSync(baked, 'utf8')).root
  return ''
}

function puzelBin() {
  const root = puzelRoot()
  const bin = root && join(root, 'packages', 'puzel', 'bin', 'puzel.mjs')
  if (!bin || !existsSync(bin)) {
    vscode.window.showErrorMessage('No encuentro Puzel. Indica la carpeta del repo de Puzel en el ajuste «puzel.root».', 'Abrir ajuste').then((a) => {
      if (a) vscode.commands.executeCommand('workbench.action.openSettings', 'puzel.root')
    })
    return null
  }
  return bin
}

function folder() {
  const f = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath
  if (!f) vscode.window.showWarningMessage('Abre primero la carpeta de tu proyecto (Archivo → Abrir carpeta).')
  return f ?? null
}

/** Corre el CLI de Puzel sin shell; devuelve su salida. */
function runPuzel(args, cwd) {
  const bin = puzelBin()
  if (!bin) return Promise.resolve(null)
  return new Promise((res) => {
    const p = spawn('node', [bin, ...args], { cwd, env: { ...process.env, PWD: cwd }, shell: false })
    let text = ''
    p.stdout.on('data', (d) => (text += d))
    p.stderr.on('data', (d) => (text += d))
    p.on('error', (e) => res(`✖ ${e.message}`))
    p.on('close', () => res(text.trim()))
  })
}

const DEFAULT_STUDIO = 'http://127.0.0.1:5173'
/** Solo direcciones de esta máquina: el panel del Studio puede pedir que se encajen piezas. */
function studioUrl() {
  const v = String(userSetting('studioUrl') || DEFAULT_STUDIO)
  try {
    const u = new URL(v)
    if (u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname)) return u.origin
  } catch {}
  return DEFAULT_STUDIO
}

/** ids de la biblioteca (índice de Puzel), para no encajar nada que no exista. */
let knownIds = null
function isKnownId(id) {
  if (!knownIds) {
    const p = join(puzelRoot(), 'packages', 'puzel', 'dist', 'index.json')
    try {
      knownIds = new Set(JSON.parse(readFileSync(p, 'utf8')).pieces.map((x) => x.id))
    } catch {
      return false
    }
  }
  return knownIds.has(id)
}

async function isUp(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(1500) })
    return r.ok
  } catch {
    return false
  }
}

/** Levanta el Studio (pnpm dev en el repo de Puzel) si no está corriendo. */
async function ensureStudio() {
  const url = studioUrl()
  if (await isUp(url)) return true
  const root = puzelRoot()
  if (!root || !existsSync(join(root, 'package.json'))) {
    puzelBin()
    return false
  }
  if (!studio) {
    out.appendLine(`Levantando el Studio en ${root} (pnpm dev)…`)
    // grupo propio: al cerrar se detiene pnpm y el vite que lanza (no quedan procesos huérfanos)
    studio = spawn('pnpm', ['dev'], { cwd: root, env: { ...process.env, PWD: root }, shell: false, detached: true })
    studio.stdout?.on('data', (d) => out.append(String(d)))
    studio.stderr?.on('data', (d) => out.append(String(d)))
    studio.on('close', () => (studio = null))
    studio.on('error', (e) => {
      out.appendLine(`✖ ${e.message}`)
      studio = null
    })
  }
  return vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Puzel: abriendo el Studio…' }, async () => {
    for (let i = 0; i < 120; i++) {
      if (await isUp(url)) return true
      await new Promise((r) => setTimeout(r, 1000))
    }
    vscode.window.showErrorMessage('El Studio no respondió. Revisa la salida «Puzel».')
    out.show()
    return false
  })
}

/** @type {Map<string, vscode.WebviewPanel>} */
const panels = new Map()

async function openStudio(route, title) {
  const existing = panels.get(route)
  if (existing) return existing.reveal()
  if (!(await ensureStudio())) return
  const base = (await vscode.env.asExternalUri(vscode.Uri.parse(studioUrl()))).toString(true).replace(/\/$/, '')
  const origin = new URL(base).origin
  const panel = vscode.window.createWebviewPanel('puzel.studio', title, { viewColumn: vscode.ViewColumn.Beside, preserveFocus: false }, { enableScripts: true, retainContextWhenHidden: true })
  panel.iconPath = vscode.Uri.joinPath(vscode.Uri.file(__dirname), 'media', 'puzel-mono.svg')
  panels.set(route, panel)
  panel.onDidDispose(() => panels.delete(route))
  const nonce = randomBytes(16).toString('base64')
  const src = `${base}${route}${route.includes('?') ? '&' : '?'}host=ide`
  panel.webview.html = `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; frame-src ${origin}; script-src 'nonce-${nonce}'; style-src 'unsafe-inline';">
<style>html,body,iframe{margin:0;padding:0;border:0;width:100%;height:100%;overflow:hidden;background:transparent}</style></head>
<body><iframe src="${src.replace(/"/g, '&quot;')}" allow="clipboard-read; clipboard-write; fullscreen"></iframe>
<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
window.addEventListener('message', (e) => {
  if (e.origin !== ${JSON.stringify(origin)}) return;
  const d = e.data;
  if (d && d.type === 'puzel:add' && typeof d.id === 'string' && d.id.length < 200) vscode.postMessage({ type: 'add', id: d.id });
});
</script></body></html>`
  panel.webview.onDidReceiveMessage(async (m) => {
    if (!m || m.type !== 'add' || typeof m.id !== 'string' || !ID.test(m.id)) return
    if (!vscode.workspace.isTrusted) return vscode.window.showWarningMessage('Puzel no escribe en carpetas no confiables. Confía en la carpeta para encajar piezas.')
    if (!isKnownId(m.id)) return vscode.window.showWarningMessage(`«${m.id}» no está en la biblioteca de Puzel.`)
    const dir = folder()
    if (!dir) return
    // siempre lo confirma la persona: el panel solo propone
    const ok = await vscode.window.showInformationMessage(`¿Encajar ${m.id} en ${dir}?`, { modal: true, detail: 'Puzel copia sus archivos (sin pisar nada), instala lo que falte y comprueba que compile.' }, 'Encajar')
    if (ok !== 'Encajar') return
    const res = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Puzel: encajando ${m.id}…` }, () => runPuzel(['add', m.id, '--dir', dir], dir))
    if (res == null) return
    out.appendLine(`\n$ puzel add ${m.id}\n${res}`)
    const first = res.split('\n')[0] ?? ''
    vscode.window.showInformationMessage(first.slice(0, 200), 'Ver detalle').then((a) => a && out.show())
  })
}

function trusted() {
  if (vscode.workspace.isTrusted) return true
  vscode.window.showWarningMessage('Puzel no ejecuta nada en carpetas no confiables. Confía en la carpeta primero.')
  return false
}

function openAgent() {
  if (!trusted()) return
  const bin = puzelBin()
  const dir = folder()
  if (!bin || !dir) return
  // sin shell intermedia: el proceso de la terminal es directamente `node puzel.mjs open`
  const t = vscode.window.createTerminal({ name: 'Puzel · agente', cwd: dir, shellPath: 'node', shellArgs: [bin, 'open'], location: vscode.TerminalLocation.Panel })
  t.show()
}

async function newApp() {
  if (!trusted()) return
  const dir = folder()
  if (!dir) return
  const request = await vscode.window.showInputBox({ title: 'Crear app con Puzel', prompt: '¿Qué quieres armar? Puzel crea el proyecto, encaja las piezas, instala y compila.', placeHolder: 'landing con precios y dashboard con gráfico' })
  if (!request?.trim()) return
  const res = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Puzel: armando el proyecto…' }, () => runPuzel(['plan', request.trim(), '--add', '--dir', dir], dir))
  if (res == null) return
  out.appendLine(`\n$ puzel plan --add\n${res}`)
  out.show(true)
  const page = join(dir, 'src', 'page.tsx')
  if (existsSync(page)) vscode.window.showTextDocument(vscode.Uri.file(page), { preview: false })
}

/** @type {vscode.Terminal | null} */
let vistaPagina = null
/** @type {vscode.Terminal | null} */
let vistaServidor = null
function preview() {
  if (!trusted()) return
  const dir = folder()
  if (!dir) return
  if (!existsSync(join(dir, 'package.json'))) return vscode.window.showWarningMessage('La carpeta no tiene package.json: crea la app primero («Crear app con Puzel»).')
  if (!existsSync(join(dir, 'node_modules'))) return vscode.window.showWarningMessage('Faltan las partes que usa la app. Ábrela una vez desde «Mi app», o corre npm install en la terminal.')
  const raw = Number(vscode.workspace.getConfiguration('puzel').get('previewPort'))
  const port = Number.isInteger(raw) && raw >= 1024 && raw <= 65535 ? raw : 5180
  // una app con cuentas o datos tiene dos partes: la que los guarda va primero, y la página le habla a ella
  if (existsSync(join(dir, 'servidor', 'index.ts'))) {
    vistaServidor?.dispose()
    vistaServidor = vscode.window.createTerminal({ name: 'Puzel · datos de la app', cwd: dir, shellPath: 'npm', shellArgs: ['run', 'servidor'], env: { HOST: '127.0.0.1' } })
  }
  vistaPagina?.dispose()
  const t = (vistaPagina = vscode.window.createTerminal({ name: 'Puzel · vista previa', cwd: dir, shellPath: 'npx', shellArgs: ['vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'] }))
  t.show(true)
  const url = `http://127.0.0.1:${port}/`
  ;(async () => {
    for (let i = 0; i < 60; i++) {
      if (await isUp(url)) return vscode.commands.executeCommand('simpleBrowser.show', url)
      await new Promise((r) => setTimeout(r, 1000))
    }
    vscode.window.showWarningMessage('La vista previa no arrancó: revisa la terminal «Puzel · vista previa».')
  })()
}

/** @param {vscode.ExtensionContext} context */
function activate(context) {
  out = vscode.window.createOutputChannel('Puzel')
  const empty = { getChildren: () => [], getTreeItem: (/** @type {any} */ x) => x }
  context.subscriptions.push(
    out,
    vscode.window.registerTreeDataProvider('puzel.home', empty),
    vscode.commands.registerCommand('puzel.book', () => openStudio('/book', 'Piezas')),
    vscode.commands.registerCommand('puzel.canvas', () => openStudio('/canvas', 'Diseñar a mano')),
    vscode.commands.registerCommand('puzel.resources', () => openStudio('/letras', 'Íconos y letras')),
    vscode.commands.registerCommand('puzel.inicio', () => openStudio('/', 'Puzel')),
    vscode.commands.registerCommand('puzel.miApp', () => openStudio('/mi', 'Mi app')),
    vscode.commands.registerCommand('puzel.hechas', () => openStudio('/hechas', 'Apps ya hechas')),
    vscode.commands.registerCommand('puzel.agent', openAgent),
    vscode.commands.registerCommand('puzel.newApp', newApp),
    vscode.commands.registerCommand('puzel.preview', preview),
    vscode.commands.registerCommand('puzel.stopStudio', stopStudio),
  )
  // primera vez: mostrar el panel de Puzel
  if (!context.globalState.get('puzel.welcomed')) {
    context.globalState.update('puzel.welcomed', true)
    vscode.commands.executeCommand('workbench.view.extension.puzel')
  }
}

/** Solo el Studio que levantó el IDE (su grupo de procesos). */
function stopStudio() {
  if (studio?.pid) {
    try {
      process.kill(-studio.pid, 'SIGTERM')
    } catch {
      studio.kill()
    }
  }
  studio = null
}

function deactivate() {
  stopStudio()
}

module.exports = { activate, deactivate }
