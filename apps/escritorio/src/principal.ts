/** Puzel de escritorio: abre la ventana, une cada una con las terminales y cuida qué puede pedir cada página. */
import { createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { isIP } from 'node:net'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, MessageChannelMain, net, protocol, screen, session, shell, utilityProcess, Notification, Tray, type IpcMainEvent, type IpcMainInvokeEvent, type UtilityProcess } from 'electron'
import { buscar, poner } from './actualizar'
import { deWsl, enWsl } from './rutas'
import { abrirSalida, esPublica } from '../../../packages/puzel/src/salida-red'
import { distros, iasPuestas, instalarMotor, navegador, paqueteDe, ponerOpencode, prepararWsl, revisar } from './inicio'
import { Encendido, leerDonde, type Motor } from './motor'

const AQUI = __dirname
const ORIGEN = 'puzel://app'
const PIEZAS = 'puzel://piezas'
const PRUEBA = !!process.env.PUZEL_PRUEBA
protocol.registerSchemesAsPrivileged([{ scheme: 'puzel', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])
if (!PRUEBA && !app.requestSingleInstanceLock()) app.quit()

let principal: BrowserWindow | null = null
let casa: UtilityProcess | null = null
const sueltas = new Map<BrowserWindow, string[]>()

/** Solo la página de Puzel, en su ventana y no dentro de un marco, puede hablar con el programa. */
const suya = (u: string) => u.startsWith(`${ORIGEN}/`)
const esPuzel = (e: IpcMainEvent | IpcMainInvokeEvent) => !!e.senderFrame && e.senderFrame === e.sender.mainFrame && suya(e.senderFrame.url)
const de = (e: IpcMainEvent) => BrowserWindow.fromWebContents(e.sender)

function terminales(): UtilityProcess {
  if (casa) return casa
  const p = utilityProcess.fork(join(AQUI, 'terminales.cjs'), [], { serviceName: 'Puzel: terminales', stdio: PRUEBA ? 'inherit' : 'ignore' })
  p.on('exit', () => (casa = null))
  p.postMessage({ t: 'config', rc: join(AQUI, 'puzel.bashrc') })
  return (casa = p)
}
function conecta(w: BrowserWindow) {
  const { port1, port2 } = new MessageChannelMain()
  terminales().postMessage({ t: 'ventana' }, [port1])
  w.webContents.postMessage('terminales', null, [port2])
}
function ventana(pagina: string | null, o: Electron.BrowserWindowConstructorOptions): BrowserWindow {
  const w = new BrowserWindow({
    frame: false, show: false, backgroundColor: '#121314', minWidth: 380, minHeight: 240, title: 'Puzel',
    ...o,
    webPreferences: { preload: join(AQUI, 'puente.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: false },
  })
  w.once('ready-to-show', () => (PRUEBA ? w.showInactive() : w.show()))
  // nada de afuera se abre dentro de Puzel
  w.webContents.setWindowOpenHandler(({ url }) => (enlace(url), { action: 'deny' }))
  w.webContents.on('will-navigate', (e, url) => !suya(url) && (e.preventDefault(), enlace(url)))
  w.webContents.on('will-frame-navigate', (e) => !e.isMainFrame && !/^(puzel:\/\/piezas\/|http:\/\/127\.0\.0\.1:|https:|about:|data:|blob:)/.test(e.url) && e.preventDefault())
  w.webContents.on('will-attach-webview', (e) => e.preventDefault())
  w.webContents.on('did-finish-load', () => zoom !== 1 && w.webContents.setZoomFactor(zoom))
  if (pagina) void w.loadURL(`${ORIGEN}/${pagina}`)
  return w
}
const enlace = (u: unknown) => {
  try {
    const x = new URL(String(u))
    if (x.protocol === 'https:' || x.protocol === 'http:') void shell.openExternal(x.href)
  } catch {}
}

ipcMain.on('lista', (e) => esPuzel(e) && conecta(de(e)!))
ipcMain.on('ventana', (e, que) => {
  const w = esPuzel(e) || e.senderFrame?.url.split('?')[0] === PARTIDA ? de(e) : null
  if (que === 'minimizar') w?.minimize()
  else if (que === 'agrandar') w?.isMaximized() ? w.unmaximize() : w?.maximize()
  else if (que === 'cerrar') w?.close()
  else if (w && w === principal && que === 'esconder') esconde()
  else if (w && w === principal && que === 'salir') ((saliendo = true), w.close())
})
let ocupado: string[] = []
let saliendo = false
let bandeja: Tray | null = null
const muestra = () => {
  bandeja?.destroy()
  bandeja = null
  if (principal?.isMinimized()) principal.restore()
  principal?.show()
  principal?.focus()
}
/** Cierra la ventana y sigue trabajando: queda el ícono junto al reloj, para volver. */
function esconde() {
  bandeja ??= new Tray(join(AQUI, 'puzel.ico'))
  bandeja.setToolTip('Puzel sigue trabajando')
  bandeja.setContextMenu(Menu.buildFromTemplate([{ label: 'Abrir Puzel', click: muestra }, { label: 'Detener todo y cerrar', click: () => ((saliendo = true), principal?.close()) }]))
  bandeja.on('click', muestra)
  principal?.hide()
}
const frase = (t: unknown) => String(t ?? '').replace(/[\x00-\x1f\x7f]/g, ' ').slice(0, 140)
ipcMain.on('ocupado', (e, x) => esPuzel(e) && de(e) === principal && (ocupado = Array.isArray(x) ? x.slice(0, 20).map(frase) : []))
ipcMain.on('avisar', (e, t) => {
  if (!esPuzel(e) || principal?.isFocused() || PRUEBA) return
  const n = new Notification({ title: 'Puzel', body: frase(t), icon: join(AQUI, 'puzel.ico') })
  n.on('click', muestra)
  n.show()
})
ipcMain.on('zoom', (e, k) => {
  if (![1, 1.15, 1.3].includes(k) || !esPuzel(e)) return
  zoom = k
  for (const w of BrowserWindow.getAllWindows()) w.webContents.setZoomFactor(k)
})
let zoom = 1
ipcMain.on('carpeta', (e) => {
  if (!esPuzel(e) || !sabe) return
  void shell.openPath(process.platform === 'win32' && sabe.carpeta.startsWith('/') ? `\\\\wsl.localhost\\${sabe.distro}${sabe.carpeta.replace(/\//g, '\\')}` : sabe.carpeta)
})
/** Muestra una letra o un ícono en la app que se está viendo. Es solo pintura: se va al recargar. */
const pintura = (x: { letra: { nombre: string; datos: string } | null; icono: string | null }) => {
  const d = document
  d.getElementById('puzel-pintura')?.remove()
  d.querySelectorAll('[data-puzel-icono]').forEach((n) => n.remove())
  if (x.letra) {
    const s = d.createElement('style')
    s.id = 'puzel-pintura'
    s.textContent = `@font-face{font-family:"${x.letra.nombre}";src:url(data:font/woff2;base64,${x.letra.datos}) format("woff2");font-weight:100 900}h1,h2,h3,h1 *,h2 *,h3 *{font-family:"${x.letra.nombre}",sans-serif !important}`
    d.head.append(s)
  }
  // los botones que más se repiten son los que más importan: «Agregar al carrito»
  const cuantos = new Map<string, HTMLElement[]>()
  for (const b of d.querySelectorAll<HTMLElement>('main button, main a[class*="rounded"], button')) {
    const t = b.innerText?.trim().replace(/[\s·.,:;–-]+$/, '')
    if (t && t.length < 40 && b.offsetWidth > 60) cuantos.set(t, [...(cuantos.get(t) ?? []).filter((y) => y !== b), b])
  }
  const [texto, botones] = [...cuantos].sort((a, b) => b[1].length - a[1].length)[0] ?? ['', []]
  if (x.icono)
    for (const b of botones) {
      const n = d.createElement('span')
      n.dataset.puzelIcono = ''
      n.setAttribute('style', 'display:inline-flex;vertical-align:-0.15em;margin-right:.5em')
      n.innerHTML = x.icono
      n.querySelector('svg')?.setAttribute('style', 'width:1.15em;height:1.15em')
      b.prepend(n)
    }
  return texto
}
ipcMain.handle('pintar', async (e, x): Promise<string> => {
  if (!esPuzel(e)) return ''
  const letra = x?.letra && /^[\w ]{1,40}$/.test(x.letra.nombre) && /^[A-Za-z0-9+/=]{1,900000}$/.test(x.letra.datos) ? { nombre: x.letra.nombre, datos: x.letra.datos } : null
  const icono = typeof x?.icono === 'string' && /^<svg [^<>]*>(<(path|circle|rect|line|polyline|polygon|ellipse) [^<>]*>(<\/\w+>)?)+<\/svg>$/.test(x.icono) ? x.icono : null
  let dice = ''
  for (const f of e.sender.mainFrame.frames) if (/^http:\/\/127\.0\.0\.1:/.test(f.url)) dice = String(await f.executeJavaScript(`(${pintura})(${JSON.stringify({ letra, icono })})`).catch(() => '')).slice(0, 40) || dice
  return dice
})
const ids = (x: unknown): string[] => (Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string' && /^[0-9a-f]{12}$/.test(i)).slice(0, 30) : [])
ipcMain.on('sacar', (e, lista, donde) => {
  if (!esPuzel(e)) return
  const l = ids(lista)
  const base = de(e)!.getContentBounds()
  const n = (v: unknown, d: number) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : d)
  const caja = { x: base.x + n(donde?.x, 80), y: base.y + n(donde?.y, 80), width: Math.max(380, n(donde?.w, 800)), height: Math.max(240, n(donde?.h, 500)) }
  const a = screen.getDisplayMatching(caja).workArea
  const w = ventana(`suelta?ids=${l.join(',')}`, { ...caja, x: Math.max(a.x, Math.min(caja.x, a.x + a.width - 200)), y: Math.max(a.y, Math.min(caja.y, a.y + a.height - 120)) })
  sueltas.set(w, l)
  w.on('closed', () => sueltas.delete(w))
})
ipcMain.on('devolver', (e, lista) => {
  const w = esPuzel(e) ? de(e) : null
  if (!w || !principal) return
  principal.webContents.send('devueltas', ids(lista))
  muestra()
  w.destroy()
})
ipcMain.on('copiar', (e, t) => esPuzel(e) && typeof t === 'string' && clipboard.writeText(t.slice(0, 5_000_000)))
ipcMain.handle('actualizar', async (e, que) => {
  if (!esPuzel(e) || de(e as unknown as IpcMainEvent) !== principal) return null
  const distro = sabe?.distro ?? ''
  if (que !== 'poner') return buscar(app.getVersion(), distro)
  await poner(app.getVersion(), distro)
  saliendo = true
  principal?.close()
  return null
})
ipcMain.handle('pegar', (e) => (esPuzel(e) ? clipboard.readText() : ''))
// «Abrir una carpeta»: el selector de Windows; la página recibe la ruta como la ve Linux
ipcMain.handle('elegir-carpeta', async (e): Promise<string | null> => {
  if (!esPuzel(e)) return null
  const v = BrowserWindow.fromWebContents(e.sender)
  const r = await (v ? dialog.showOpenDialog(v, { title: 'Abrir una carpeta', properties: ['openDirectory'] }) : dialog.showOpenDialog({ title: 'Abrir una carpeta', properties: ['openDirectory'] }))
  const p = r.canceled ? null : r.filePaths[0]
  if (!p) return null
  return deWsl(p) ?? (/^[A-Za-z]:[\\/]/.test(p) ? enWsl(p) : null)
})
ipcMain.on('enlace', (e, u) => esPuzel(e) && enlace(u))

/** Lo que puede hacer la página de Puzel: nada de programas de afuera, salvo mostrarlos en un marco aparte. */
function politica(html: string): string {
  const deAdentro = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`).join(' ')
  return `default-src 'self'; script-src 'self' 'wasm-unsafe-eval' ${deAdentro}; style-src 'self' 'unsafe-inline'; img-src 'self' ${PIEZAS} data: blob: https:; font-src 'self' data:; connect-src 'self' https:; media-src 'self' blob: https:; worker-src 'self' blob:; frame-src ${PIEZAS} http://127.0.0.1:* https:; object-src 'none'; base-uri 'none'; form-action 'none'`
}
const no = (s: number, t: string) => new Response(t, { status: s, headers: { 'content-type': 'text/plain; charset=utf-8' } })
async function sirve(q: Request): Promise<Response> {
  const u = new URL(q.url)
  const m = await motor!.enciende()
  if (u.host === 'piezas') {
    // las piezas solo alcanzan su propia vista y sus archivos: ni las páginas de Puzel ni el taller
    if (!/^\/(preview\.html$|assets\/|thumbs\/|[\w-]+\.(svg|png|webp|jpg|mp4|lottie|json)$)/.test(u.pathname)) return no(404, 'No existe.')
    return net.fetch(m.studio.url + u.pathname + u.search, { headers: { 'x-puzel-llave': m.studio.llave } })
  }
  if (u.host !== 'app') return no(404, 'No existe.')
  if (u.pathname.startsWith('/__tgh/taller/')) {
    if (q.headers.get('x-tgh-action') !== 'taller') return no(403, 'Solo desde Puzel.')
    const cuerpo = q.method === 'POST' ? await q.arrayBuffer() : undefined
    const r = await net.fetch(m.taller.url + u.pathname.slice('/__tgh/taller'.length) + u.search, { method: q.method, headers: { 'x-puzel-llave': m.taller.llave, 'content-type': 'application/json' }, ...(cuerpo ? { body: cuerpo } : {}) })
    if (!r.headers.get('content-type')?.startsWith('application/json')) return r
    // qué apps encendió el motor: solo a esas se les permite verse dentro de Puzel (lo que escribe la app va entre comillas escapadas)
    const t = await r.text()
    for (const x of t.matchAll(/"vista":\{"url":"(http:\/\/127\.0\.0\.1:\d{2,5})"/g)) abiertas.add(x[1]!)
    return new Response(t, { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
  }
  if (u.pathname.startsWith('/__tgh/')) return no(404, 'No existe.')
  const r = await net.fetch(m.studio.url + u.pathname + u.search, { headers: { 'x-puzel-llave': m.studio.llave } })
  if (!r.headers.get('content-type')?.startsWith('text/html')) return r
  // las primeras tarjetas de «Piezas» van pintadas para el navegador; aquí se verían un instante al abrir cualquier página
  const t = (await r.text()).replace(/<div id="tgh-book-head"[\s\S]*?(?=<noscript>)/, '').replace(/<div id="root">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/, `<div id="root"><div class="grid h-full place-items-center bg-fondo text-muted-foreground" role="status"><div class="text-center"><img src="/favicon.svg" alt="" class="mx-auto mb-4 size-16">Abriendo Puzel…</div></div></div>`)
  return new Response(t, { status: r.status, headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': politica(t), 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })
}
/** La app de la persona se ve en un marco dentro de Puzel. Ella misma lo prohíbe (para que no la copien): aquí se permite solo para Puzel. */
const abiertas = new Set<string>()
const origen = (u: string) => {
  try {
    return new URL(u).origin
  } catch {
    return ''
  }
}
/** Este computador o la red de la casa, escrito de cualquier forma (URL ya ordena 127.1, 0x7f… y las demás). */
const esLocal = (u: string) => {
  try {
    const h = new URL(u).hostname.replace(/\.$/, '')
    return !h.includes('.') || /\.(localhost|local|internal|lan|home|arpa)$/.test(h) || h.startsWith('[') || (isIP(h) !== 0 && !esPublica(h))
  } catch {
    return true
  }
}
function dejaVer() {
  const red = session.defaultSession.webRequest
  const urls = ['http://127.0.0.1/*']
  // a este computador y a la red de la casa solo se llega por aquí: a una app abierta le hablan Puzel (mostrándola) y ella misma
  red.onBeforeRequest((d, ok) => {
    const a = origen(d.url.replace(/^ws/, 'http'))
    if (!/^(https?|wss?):/.test(d.url)) return ok({})
    // a internet salen todos por el filtro de abajo, que mira la dirección a la que se conecta de verdad
    if (!esLocal(d.url)) return ok({ cancel: d.webContentsId === undefined })
    // el propio programa, y solo hacia su motor, que además pide llave
    if (d.webContentsId === undefined) return ok({ cancel: !sabe || ![origen(sabe.studio.url), origen(sabe.taller.url)].includes(a) })
    const bien = abiertas.has(a) && (d.resourceType === 'subFrame' ? !!d.frame?.parent && d.frame.parent === d.webContents?.mainFrame && suya(d.frame.parent.url) : !!d.frame && origen(d.frame.url) === a)
    ok({ cancel: !bien })
  })
  red.onHeadersReceived({ urls }, (d, ok) => {
    if (!d.responseHeaders || d.webContentsId === undefined || !abiertas.has(origen(d.url))) return ok({})
    const h: Record<string, string[]> = {}
    for (const [k, v] of Object.entries(d.responseHeaders)) {
      const n = k.toLowerCase()
      if (n === 'x-frame-options') continue
      h[k] = n === 'content-security-policy' ? v.map((x) => x.replace(/frame-ancestors [^;]+/, `frame-ancestors ${ORIGEN}`)) : n === 'set-cookie' ? v.map((x) => `${x.replace(/;\s*SameSite=\w+/i, '').replace(/;\s*Secure/i, '')}; SameSite=None; Secure`) : v
    }
    if (d.resourceType === 'subFrame' && !Object.entries(h).some(([k, v]) => k.toLowerCase() === 'content-security-policy' && v.some((x) => x.includes('frame-ancestors')))) h['Content-Security-Policy'] = [...(h['Content-Security-Policy'] ?? []), `frame-ancestors ${ORIGEN}`]
    ok({ responseHeaders: h })
  })
}
const DATOS = process.env.PUZEL_DATOS ?? app.getPath('userData')
let motor: Encendido | null = null
let sabe: Motor | null = null
const partida = (q: Record<string, string>) => void principal?.loadFile(join(AQUI, 'partida.html'), { query: q })
async function parte(ia = '') {
  const w = principal!
  const donde = leerDonde(join(DATOS, 'motor.json'))
  const paquete = paqueteDe(AQUI)
  // la primera vez, o después de actualizar: se deja el motor nuevo
  if (!donde || (paquete && donde.version && donde.version !== paquete.version)) return partida(donde ? { actualiza: '1' } : { primera: '1' })
  motor = new Encendido(donde, () => principal && partida({ error: 'El motor de Puzel se cerró.' }))
  try {
    const m = (sabe = await motor.enciende())
    terminales().postMessage({ t: 'config', distro: donde.distro ?? '', raiz: m.carpeta, nodo: m.nodo, bin: m.bin })
    if (!w.isDestroyed()) await w.loadURL(`${ORIGEN}/${ia ? `?ia=${ia}` : ''}`)
  } catch (e) {
    // si el motor anotado ya no está (se borró a mano o quedó a medias), se instala de nuevo en vez de mostrar el error
    const falta = e instanceof Error && /No such file or directory|ENOENT/.test(e.message)
    if (!w.isDestroyed()) partida(falta ? { actualiza: '1' } : { error: e instanceof Error ? e.message.slice(0, 400) : 'No pude partir.' })
  }
}
/** Solo la página de partida, que viene con el programa, puede pedir estas cosas. */
const PARTIDA = pathToFileURL(join(AQUI, 'partida.html')).href
ipcMain.handle('inicio', async (e, que: string, x: unknown) => {
  if (!principal || e.sender !== principal.webContents || e.senderFrame !== e.sender.mainFrame || e.senderFrame.url.split('?')[0] !== PARTIDA) return null
  const donde = () => leerDonde(join(DATOS, 'motor.json'))!
  if (que === 'hayWsl') return (await distros()).length > 0
  if (que === 'prepararWsl') return prepararWsl()
  if (que === 'motor') {
    const p = paqueteDe(AQUI)
    if (!p) throw new Error('A este Puzel le falta su motor. Vuelve a bajar el instalador.')
    mkdirSync(DATOS, { recursive: true })
    await instalarMotor(p, DATOS, (n) => e.sender.send('avance', n))
    return true
  }
  if (que === 'navegador') return navegador(donde()).then(() => true)
  if (que === 'revisar') return revisar(donde())
  if (que === 'ias') return iasPuestas(donde())
  if (que === 'opencode') return ponerOpencode(donde()).then(() => true)
  if (que === 'empezar') return void parte(['claude', 'opencode', 'codex'].includes(String(x)) ? String(x) : '')
  return null
})
void app.whenReady().then(async () => {
  Menu.setApplicationMenu(null)
  session.defaultSession.setPermissionRequestHandler((_w, _p, ok) => ok(false))
  protocol.handle('puzel', (q) => sirve(q).catch((e: unknown) => (PRUEBA && console.error('ERROR', q.url, e), no(502, 'El motor de Puzel no responde.'))))
  dejaVer()
  // el mismo filtro de la IA encerrada: solo https, a direcciones públicas, y a la que se revisó (no a otra que responda después)
  const salida = await abrirSalida({ enPuerto: true })
  await session.defaultSession.setProxy({ proxyRules: `http=127.0.0.1:${salida.puerto};https=127.0.0.1:${salida.puerto}`, proxyBypassRules: '127.0.0.1;localhost' })
  app.on('quit', salida.cerrar)
  terminales()
  principal = ventana(null, { width: 1440, height: 900 })
  partida({})
  void parte()
  principal.on('close', (e) => {
    if (saliendo || !ocupado.length || !principal || !suya(principal.webContents.getURL())) return
    e.preventDefault()
    muestra()
    principal.webContents.send('por-cerrar', ocupado)
  })
  principal.on('closed', () => {
    bandeja?.destroy()
    principal = null
    for (const w of sueltas.keys()) w.destroy()
    casa?.postMessage({ t: 'fin' })
    motor?.apaga()
    setTimeout(() => app.quit(), 250)
  })
})
app.on('second-instance', muestra)
app.on('window-all-closed', () => {})
