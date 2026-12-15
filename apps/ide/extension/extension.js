/**
 * Integración de Puzel en el IDE (fork liviano de VS Code). Sin dependencias ni paso de build: JavaScript plano que
 * usa el mismo Studio y el mismo CLI de Puzel del repo de tgh.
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

function tghRoot() {
  const cfg = vscode.workspace.getConfiguration('puzel').get('tghRoot')
  if (typeof cfg === 'string' && cfg) return cfg
  if (process.env.TGH_ROOT) return process.env.TGH_ROOT
  // el script de compilación del IDE deja aquí la carpeta del repo con el que se armó
  const baked = join(__dirname, 'tgh-root.json')
  if (existsSync(baked)) return JSON.parse(readFileSync(baked, 'utf8')).root
  return ''
}

function puzelBin() {
  const root = tghRoot()
  const bin = root && join(root, 'packages', 'puzel', 'bin', 'puzel.mjs')
  if (!bin || !existsSync(bin)) {
    vscode.window.showErrorMessage('No encuentro Puzel. Indica la carpeta del repo de tgh en el ajuste «puzel.tghRoot».', 'Abrir ajuste').then((a) => {
      if (a) vscode.commands.executeCommand('workbench.action.openSettings', 'puzel.tghRoot')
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

const studioUrl = () => String(vscode.workspace.getConfiguration('puzel').get('studioUrl') || 'http://127.0.0.1:5173')

async function isUp(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(1500) })
    return r.ok
  } catch {
    return false
  }
}

/** Levanta el Studio (pnpm dev en el repo de tgh) si no está corriendo. */
async function ensureStudio() {
  const url = studioUrl()
  if (await isUp(url)) return true
  const root = tghRoot()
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
    const dir = folder()
    if (!dir) return
    const res = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Puzel: encajando ${m.id}…` }, () => runPuzel(['add', m.id, '--dir', dir], dir))
    if (res == null) return
    out.appendLine(`\n$ puzel add ${m.id}\n${res}`)
    const first = res.split('\n')[0] ?? ''
    vscode.window.showInformationMessage(first.slice(0, 200), 'Ver detalle').then((a) => a && out.show())
  })
}

function openAgent() {
  const bin = puzelBin()
  const dir = folder()
  if (!bin || !dir) return
  // sin shell intermedia: el proceso de la terminal es directamente `node puzel.mjs open`
  const t = vscode.window.createTerminal({ name: 'Puzel · agente', cwd: dir, shellPath: 'node', shellArgs: [bin, 'open'], location: vscode.TerminalLocation.Panel })
  t.show()
}

async function newApp() {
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

function preview() {
  const dir = folder()
  if (!dir) return
  if (!existsSync(join(dir, 'package.json'))) return vscode.window.showWarningMessage('La carpeta no tiene package.json: crea la app primero («Crear app con Puzel»).')
  const port = Number(vscode.workspace.getConfiguration('puzel').get('previewPort') || 5180)
  const t = vscode.window.createTerminal({ name: 'Puzel · vista previa', cwd: dir, shellPath: 'npx', shellArgs: ['vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'] })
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
    vscode.commands.registerCommand('puzel.book', () => openStudio('/book', 'Libro')),
    vscode.commands.registerCommand('puzel.canvas', () => openStudio('/canvas', 'Canvas')),
    vscode.commands.registerCommand('puzel.resources', () => openStudio('/resources', 'Recursos')),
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
