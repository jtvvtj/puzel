/** Puzel de escritorio: abre la ventana, une cada una con las terminales y cuida qué puede pedir cada página. */
import { createHash } from 'node:crypto'
import { mkdirSync, realpathSync } from 'node:fs'
import { isIP } from 'node:net'
import { homedir } from 'node:os'
import { join, posix } from 'node:path'
import { pathToFileURL } from 'node:url'
import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, MessageChannelMain, nativeImage, nativeTheme, net, powerSaveBlocker, protocol, screen, session, shell, utilityProcess, Notification, Tray, type IpcMainEvent, type IpcMainInvokeEvent, type UtilityProcess } from 'electron'
import { buscar, poner } from './actualizar'
import { rutaParaLinux } from './rutas'
import { abrirSalida, esPublica, type Salida } from '../../../packages/puzel/src/salida-red'
import { detenerCopia, distros, iasPuestas, instalarMotor, navegador, paqueteDe, ponerOpencode, prepararWsl, revisar, usarLima } from './inicio'
import { apagar, compartible, compartidas, compartir, encender, estado } from './maquina'
import { Encendido, faltaMotor, leerDonde, type Motor } from './motor'
import { PuenteIa } from './puente-ia'
import { enLinux, limaDe, sistema } from './sistema'
import { AVISO, avisoFijo, deAfuera, marcoPermitido, paginaAviso, sinAislamiento } from './aislamiento'
import { CorreoLeido } from './correo-leido'
import { direccion, esOficial } from './enlaces'
import { idiomaDe, texto, TEXTOS } from './textos'
import { Arranque, dondeCorre, separaError, type PasoId } from './arranque'
import { Reencendido } from './reencendido'
import { vigilarEspacio } from './espacio'
import { Despierto } from './despierto'

const AQUI = __dirname
/** El idioma que ve la persona en los avisos y diálogos del programa. */
const idioma = idiomaDe(app.getLocale())
const ORIGEN = 'puzel://app'
const PIEZAS = 'puzel://piezas'
const PRUEBA = !!process.env.PUZEL_PRUEBA
const S = sistema()
/** En Mac, Lima (que viene dentro del programa) maneja la máquina Linux donde corre el motor. */
const LIMA = S === 'mac' ? limaDe(join(AQUI, '..'), homedir()) : undefined
if (LIMA) (process.env.LIMA_HOME = LIMA.home), usarLima(LIMA)
// en Linux el motor corre aquí mismo y parte en tu carpeta personal, como en WSL
if (S === 'linux') process.chdir(homedir())
const ICONO = join(AQUI, S === 'windows' ? 'puzel.ico' : 'puzel.png')
/** Abierto sin el aislamiento de Chromium (ver AppRun del AppImage): dentro de Puzel solo se muestra lo que es de Puzel. */
const SIN = sinAislamiento(process.argv, process.env, app.commandLine.hasSwitch('no-sandbox'))
protocol.registerSchemesAsPrivileged([{ scheme: 'puzel', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])
// a internet se llega solo por el proxy de Puzel, que busca los nombres él mismo: la ventana no pregunta por ninguno. Si no,
// «dns-prefetch» sacaría datos en el nombre de un servidor, sin pasar por ningún filtro
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost')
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
  p.postMessage({ t: 'config', rc: join(AQUI, 'puzel.bashrc'), lima: LIMA?.limactl ?? '' })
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
  // las llamadas entre computadores (WebRTC) nunca van por fuera del proxy; con una app marcada, el proxy tampoco las deja
  w.webContents.setWebRTCIPHandlingPolicy('disable_non_proxied_udp')
  // nada de afuera se abre dentro de Puzel
  w.webContents.setWindowOpenHandler(({ url }) => (void enlaceAjeno(w, url), { action: 'deny' }))
  w.webContents.on('will-navigate', (e, url) => !suya(url) && (e.preventDefault(), void enlaceAjeno(w, url)))
  w.webContents.on('will-frame-navigate', (e) => {
    if (e.isMainFrame || marcoPermitido(e.url, SIN)) return
    e.preventDefault()
    // sin aislamiento, una app o página de afuera no se carga aquí: en su lugar, un aviso con el botón para verla en el navegador
    if (SIN && /^https?:\/\//.test(e.url) && e.frame?.parent) void e.frame.parent.executeJavaScript(`for (const f of document.querySelectorAll('iframe')) if (f.src === ${JSON.stringify(e.url)}) f.src = ${JSON.stringify(`${ORIGEN}${AVISO}?u=${encodeURIComponent(e.url)}`)}`).catch(() => {})
  })
  w.webContents.on('will-attach-webview', (e) => e.preventDefault())
  w.webContents.on('did-finish-load', () => zoom !== 1 && w.webContents.setZoomFactor(zoom))
  if (pagina) void w.loadURL(`${ORIGEN}/${pagina}`)
  return w
}
/** Las páginas para entrar a un servicio, que acaba de dar el motor: se abren una vez, sin preguntar. */
const entradas = new Set<string>()
/**
 * Todo enlace se abre por aquí: los de las páginas, los de la terminal y lo que escribió la IA. Si alguna app leyó el
 * correo, puede llevar datos en la dirección (y una app lo puede abrir sola): se muestra entero, con su servidor aparte,
 * y se abre exactamente eso. Uno a la vez. Las páginas oficiales, de una lista fija, no preguntan.
 */
let preguntando = false
async function enlaceAjeno(w: BrowserWindow, u: unknown) {
  if (typeof u !== 'string') return
  if (esOficial(u) || entradas.delete(u)) return void shell.openExternal(new URL(u).href)
  const x = direccion(u)
  if (!cuidadas.hay) {
    // sin nada que cuidar, una dirección larga se abre igual
    if ('href' in x || x.mal === 'larga') void shell.openExternal(new URL(u).href)
    return
  }
  if (preguntando || ('mal' in x && x.mal === 'rara')) return
  preguntando = true
  try {
    if ('mal' in x) return void (await dialog.showMessageBox(w, { type: 'warning', message: texto(idioma, 'enlace.larga'), buttons: [texto(idioma, 'enlace.no')], noLink: true }))
    const r = await dialog.showMessageBox(w, { type: 'question', message: texto(idioma, 'enlace.titulo'), detail: `${texto(idioma, 'enlace.servidor')}\n${x.servidor}\n\n${x.href}\n\n${texto(idioma, 'enlace.detalle')}`, buttons: [texto(idioma, 'enlace.no'), texto(idioma, 'enlace.si')], defaultId: 0, cancelId: 0, noLink: true })
    if (r.response === 1) void shell.openExternal(x.href)
  } finally {
    preguntando = false
  }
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
let actualizando = false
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
  bandeja ??= new Tray(S === 'windows' ? ICONO : nativeImage.createFromPath(ICONO).resize({ height: S === 'mac' ? 18 : 22 }))
  bandeja.setToolTip(texto(idioma, 'bandeja.tooltip'))
  bandeja.setContextMenu(Menu.buildFromTemplate([{ label: texto(idioma, 'menu.abrir'), click: muestra }, { label: texto(idioma, 'menu.detener'), click: () => ((saliendo = true), principal?.close()) }]))
  bandeja.on('click', muestra)
  principal?.hide()
}
const vela = new Despierto(powerSaveBlocker)
ipcMain.on('despierto', (e, si) => esPuzel(e) && de(e) === principal && vela.poner(si === true))
const frase = (t: unknown) => String(t ?? '').replace(/[\x00-\x1f\x7f]/g, ' ').slice(0, 140)
ipcMain.on('ocupado', (e, x) => esPuzel(e) && de(e) === principal && ((ocupado = Array.isArray(x) ? x.slice(0, 20).map(frase) : []), void devuelveTerminales()))
ipcMain.on('avisar', (e, t) => {
  if (!esPuzel(e) || principal?.isFocused() || PRUEBA) return
  const n = new Notification({ title: 'Puzel', body: frase(t), icon: ICONO })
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
  // en Mac las apps viven dentro de la máquina Linux: no hay carpeta que mostrar en el Finder
  if (!esPuzel(e) || !sabe || S === 'mac') return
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
  if (que !== 'poner') return buscar(app.getVersion(), distro, idioma)
  // mientras se actualiza, un motor que se corta no se vuelve a encender solo
  actualizando = true
  await poner(app.getVersion(), distro, idioma).finally(() => (actualizando = false))
  saliendo = true
  principal?.close()
  return null
})
ipcMain.handle('pegar', (e) => (esPuzel(e) ? clipboard.readText() : ''))
// «Abrir una carpeta»: el selector de Windows; la página recibe la ruta como la ve Linux
ipcMain.handle('elegir-carpeta', async (e): Promise<string | null> => {
  if (!esPuzel(e)) return null
  const v = BrowserWindow.fromWebContents(e.sender)
  const titulo = texto(idioma, 'dialogo.carpeta.titulo')
  const r = await (v ? dialog.showOpenDialog(v, { title: titulo, properties: ['openDirectory'] }) : dialog.showOpenDialog({ title: titulo, properties: ['openDirectory'] }))
  const p = r.canceled ? null : r.filePaths[0]
  if (!p) return null
  return LIMA ? abrirEnMac(v, p) : rutaParaLinux(S, p, homedir())
})
ipcMain.on('enlace', (e, u) => esPuzel(e) && void enlaceAjeno(de(e)!, u))
ipcMain.on('compartir', (e, p) => esPuzel(e) && typeof p === 'string' && void abrirEnMac(de(e), p))
/**
 * En Mac la máquina Linux solo ve las carpetas que abres en Puzel. Una nueva se comparte (con escritura, solo esa) y
 * la máquina se reinicia para verla. Tu carpeta personal entera y las carpetas escondidas no se comparten nunca.
 */
async function abrirEnMac(v: BrowserWindow | null, p: string): Promise<string | null> {
  if (!LIMA) return null
  const pregunta = (o: Electron.MessageBoxOptions) => (v ? dialog.showMessageBox(v, o) : dialog.showMessageBox(o))
  let r = ''
  try {
    r = realpathSync(p)
  } catch {}
  if (!compartible(r, homedir())) {
    await pregunta({ type: 'info', message: texto(idioma, 'comun.carpeta_no_abierta'), detail: texto(idioma, 'mac.carpeta.detalle') })
    return null
  }
  if (compartidas(CARPETAS).includes(r)) return r
  const { response } = await pregunta({ type: 'question', buttons: [texto(idioma, 'boton.abrir'), texto(idioma, 'boton.cancelar')], defaultId: 0, cancelId: 1, message: texto(idioma, 'mac.reiniciar.mensaje'), detail: texto(idioma, 'mac.reiniciar.detalle') })
  if (response !== 0) return null
  // se corta a propósito: no se enciende solo mientras la máquina se reinicia
  reencendido.cancela()
  turno++
  const salio = apagaMotor()
  nuevoArranque().empieza('revisar')
  partida({})
  try {
    await salio
    // se cerró Puzel mientras tanto: la máquina no se vuelve a encender
    if (!principal) return null
    await compartir(LIMA, YAML, r, homedir(), undefined, idioma)
    void parte()
  } catch (e) {
    falla(e, 'linux')
    partida({ error: e instanceof Error ? e.message.slice(0, 400) : texto(idioma, 'error.abrir_carpeta') })
  }
  return null
}

/** Lo que puede hacer la página de Puzel: nada de programas de afuera, salvo mostrarlos en un marco aparte. */
function politica(html: string): string {
  const deAdentro = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`).join(' ')
  const a = deAfuera(SIN)
  return `default-src 'self'; script-src 'self' 'wasm-unsafe-eval' ${deAdentro}; style-src 'self' 'unsafe-inline'; img-src ${a.img}; font-src 'self' data:; connect-src ${a.connect}; media-src ${a.media}; worker-src 'self' blob:; frame-src ${a.frame}; object-src 'none'; base-uri 'none'; form-action 'none'`
}
/** El idioma de la pantalla pasa al motor (solo es, en o zh). */
const cabeceraIdioma = (x: string | null): Record<string, string> => (x === 'es' || x === 'en' || x === 'zh' ? { 'x-puzel-idioma': x } : {})
const no = (s: number, t: string) => new Response(t, { status: s, headers: { 'content-type': 'text/plain; charset=utf-8' } })
async function sirve(q: Request): Promise<Response> {
  const u = new URL(q.url)
  if (u.host === 'app' && u.pathname === AVISO) return new Response(paginaAviso(u.searchParams.get('u') ?? '', idioma), { headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'", 'cache-control': 'no-store' } })
  // una página nunca enciende el motor: con uno cortado, encendería otro además del que ya viene
  const m = await motor?.motor
  if (!m) return no(502, texto(idioma, 'error.motor_no_responde'))
  if (u.host === 'piezas') {
    // las piezas solo alcanzan su propia vista y sus archivos: ni las páginas de Puzel ni el taller
    if (!/^\/(preview\.html$|assets\/|thumbs\/|[\w-]+\.(svg|png|webp|jpg|mp4|lottie|json)$)/.test(u.pathname)) return no(404, texto(idioma, 'error.no_existe'))
    return net.fetch(m.studio.url + u.pathname + u.search, { headers: { 'x-puzel-llave': m.studio.llave } })
  }
  if (u.host !== 'app') return no(404, texto(idioma, 'error.no_existe'))
  if (u.pathname.startsWith('/__puzel/taller/')) {
    // la llave del puente la entrega el programa: la página no la pone
    if (u.pathname.startsWith('/__puzel/taller/ia-local/puente')) return no(404, texto(idioma, 'error.no_existe'))
    if (q.headers.get('x-puzel-action') !== 'taller') return no(403, texto(idioma, 'error.solo_puzel'))
    const cuerpo = q.method === 'POST' ? await q.arrayBuffer() : undefined
    const r = await net.fetch(m.taller.url + u.pathname.slice('/__puzel/taller'.length) + u.search, { method: q.method, headers: { 'x-puzel-llave': m.taller.llave, 'content-type': 'application/json', ...cabeceraIdioma(q.headers.get('x-puzel-idioma')) }, ...(cuerpo ? { body: cuerpo } : {}) })
    if (!r.headers.get('content-type')?.startsWith('application/json')) return r
    // qué apps encendió el motor: solo a esas se les permite verse dentro de Puzel (lo que escribe la app va entre comillas escapadas)
    const t = await r.text()
    for (const x of t.matchAll(/"vista":\{"url":"(http:\/\/127\.0\.0\.1:\d{2,5})"/g)) abiertas.add(x[1]!)
    if (r.ok && u.pathname.startsWith('/__puzel/taller/ia-local')) cuidaPuente(t)
    if (cuidadas.aprende(t)) aprieta()
    if (/^\/__puzel\/taller\/servicios\/(google\/)?conectar$/.test(u.pathname)) entradaNueva(t)
    return new Response(t, { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
  }
  if (u.pathname.startsWith('/__puzel/')) return no(404, texto(idioma, 'error.no_existe'))
  const r = await net.fetch(m.studio.url + u.pathname + u.search, { headers: { 'x-puzel-llave': m.studio.llave } })
  if (!r.headers.get('content-type')?.startsWith('text/html')) return r
  // las primeras tarjetas de «Piezas» van pintadas para el navegador; aquí se verían un instante al abrir cualquier página
  const t = (await r.text()).replace(/<div id="puzel-book-head"[\s\S]*?(?=<noscript>)/, '').replace(/<div id="root">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/, `<div id="root"><div class="grid h-full place-items-center bg-fondo text-muted-foreground" role="status"><div class="text-center"><img src="/favicon.svg" alt="" class="mx-auto mb-4 size-16">${texto(idioma, 'cargando')}</div></div></div>`)
  // sin aislamiento, un aviso fijo en cada página, con la guía para activarlo
  return new Response(SIN ? t.replace(/<\/body>/, `${avisoFijo(idioma)}</body>`) : t, { status: r.status, headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': politica(t), 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })
}
/** La app de la persona se ve en un marco dentro de Puzel. Ella misma lo prohíbe (para que no la copien): aquí se permite solo para Puzel. */
const abiertas = new Set<string>()
/** De esas, en cuáles leyó la IA el correo de la persona. */
const cuidadas = new CorreoLeido()
let salida: Salida | null = null
/** Al partir se le pregunta al motor qué apps están marcadas. Si no contesta, se sigue cuidando todo. */
const preguntaMarcas = (m: Motor) =>
  fetch(`${m.taller.url}/servicios/pendientes`, { headers: { 'x-puzel-llave': m.taller.llave }, signal: AbortSignal.timeout(3000) })
    .then((r) => r.text())
    .then((t) => void (sabe === m && cuidadas.aprende(t) && aprieta()), () => {})
/** Recién se marcó una app: se corta lo que tenía abierto y su vista se carga de nuevo, ya con el freno puesto. */
function aprieta() {
  // todo, no solo lo de esa app: el proxy no sabe de quién es cada conexión, y Puzel vuelve a pedir lo suyo
  salida?.cortarTodo()
  for (const w of BrowserWindow.getAllWindows()) for (const f of w.webContents.mainFrame.frames) if (/^http:/.test(f.url) && cuidadas.frena(f)) f.reload()
}
function entradaNueva(json: string) {
  try {
    const { url } = JSON.parse(json) as { url?: unknown }
    if (entradas.size > 20) entradas.clear()
    if (typeof url === 'string' && /^https:\/\//.test(url)) entradas.add(url)
  } catch {}
}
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
    // sin aislamiento, ningún marco carga una app ni una página de afuera (además de lo que ya frena la ventana)
    if (SIN && d.resourceType === 'subFrame' && d.webContentsId !== undefined) return ok({ cancel: true })
    if (!esLocal(d.url)) {
      const corta = d.webContentsId === undefined || cuidadas.frena(d.frame)
      if (!corta) cuidadas.permite(d.url)
      return ok({ cancel: corta })
    }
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
    // en una app marcada, tampoco se buscan nombres por adelantado
    if (cuidadas.frena(d.frame) || cuidadas.frena({ url: d.url })) h['x-dns-prefetch-control'] = ['off']
    ok({ responseHeaders: h })
  })
}
const DATOS = process.env.PUZEL_DATOS ?? app.getPath('userData')
let motor: Encendido | null = null
let sabe: Motor | null = null
let apagado: Promise<unknown> = Promise.resolve()
const alMotor = (m: Motor, ruta: string, cuerpo?: object) => fetch(m.taller.url + ruta, { method: cuerpo ? 'POST' : 'GET', headers: { 'x-puzel-llave': m.taller.llave, 'content-type': 'application/json' }, ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}), signal: AbortSignal.timeout(20_000) })
/** El puente a la IA de este computador (ver puente-ia.ts). En Linux no hace falta: el motor llega directo. */
const puenteIa = S === 'linux' ? null : new PuenteIa({
  comando: () => enLinux(S, [sabe!.nodo, posix.join(posix.dirname(sabe!.bin), '..', 'comprobar', 'puente-ia.mjs')], { distro: sabe!.distro, ...(LIMA ? { lima: LIMA } : {}) }),
  carpeta: () => sabe?.carpeta ?? '',
  avisa: async (llave) => {
    if (sabe && !(await alMotor(sabe, '/ia-local/puente', { llave })).ok) throw new Error('el motor no tomó el puente')
  },
})
/** Con lo que contesta el motor: el puente existe solo mientras la persona tiene activada la IA de su computador. */
function cuidaPuente(estado: string) {
  try {
    if ((JSON.parse(estado) as { activa?: boolean }).activa === true && sabe) puenteIa?.enciende()
    else puenteIa?.apaga()
  } catch {}
}
/** Olvida el motor y todo lo suyo (direcciones, llaves, apps que encendió) y lo apaga. Termina cuando salió de verdad. */
function apagaMotor(): Promise<unknown> {
  const viejo = motor
  puenteIa?.apaga()
  motor = sabe = null
  abiertas.clear()
  vela.poner(false)
  cuidadas.olvida()
  return (apagado = Promise.all([apagado, viejo?.apaga()]))
}
/** En Mac: cómo se arma la máquina Linux (la escribe el programa la primera vez). */
const YAML = join(DATOS, 'maquina.yaml')
const CARPETAS = join(DATOS, 'carpetas.json')
const partida = (q: Record<string, string>) => void principal?.loadFile(join(AQUI, 'partida.html'), { query: q })
/** Los pasos que se ven al abrir (ver arranque.ts): cada cambio va a la página de arranque, si es la que se está viendo. */
let arr: Arranque | null = null
const enPartida = () => !!principal && !principal.isDestroyed() && principal.webContents.getURL().split('?')[0] === PARTIDA
const nuevoArranque = (copiar = false, aviso = '') => (arr = new Arranque({ linux: !!LIMA, copiar, version: app.getVersion(), sistema: dondeCorre(S), aviso, desde: arr?.foto().vez }, (f) => enPartida() && principal!.webContents.send('arranque', f)))
/** Los errores que el programa ya dice en simple; lo demás va a «Ver detalles». */
const SIMPLES = Object.entries(TEXTOS[idioma]).filter(([k]) => /^(motor|error|comun|inicio|maquina)\./.test(k)).map(([, v]) => v)
const falla = (e: unknown, id?: PasoId) => arr?.falla(separaError(e instanceof Error ? e.message : String(e ?? ''), SIMPLES), id)
/** Solo en las pruebas: frena un paso (PUZEL_PRUEBA_PAUSA=abrir:20000) o hace fallar el encendido una vez (PUZEL_PRUEBA_FALLA=1), para sacar fotos. */
const PAUSA = PRUEBA ? (process.env.PUZEL_PRUEBA_PAUSA ?? '') : ''
let fallaDePrueba = PRUEBA && !!process.env.PUZEL_PRUEBA_FALLA
const frena = (id: PasoId) => {
  const [p, ms] = PAUSA.split(':')
  return p === id ? new Promise((x) => setTimeout(x, Math.min(Number(ms) || 0, 300_000))) : Promise.resolve()
}
/** La pantalla en la que estaba la persona cuando se cortó el motor, y las terminales que tenía a la vista. */
let volver = ''
let porDevolver: string[] = []
let ultimoError: unknown = null
/** Ya se instaló de nuevo un motor que faltaba, desde que se abrió Puzel. */
let reinstalado = false
/** Con la ventana escondida o minimizada, lo que pase con el motor se cuenta con un aviso del sistema. */
function avisaAfuera(que: string) {
  if (!principal || (principal.isVisible() && !principal.isMinimized()) || PRUEBA) return
  const n = new Notification({ title: 'Puzel', body: que, icon: ICONO })
  n.on('click', muestra)
  n.show()
}
/** Al cortarse solo: se guarda dónde estaba, se le cuenta y se enciende de nuevo (ver reencendido.ts). El trabajo de la IA no se retoma: gasta. */
const reencendido = new Reencendido({
  avisa: (n, de) => {
    nuevoArranque(false, texto(idioma, 'motor.se_corto', { n, de })).empieza('revisar')
    partida({})
  },
  enciende: async () => {
    const bien = await parte('', true)
    if (bien && sabe) avisaAfuera(texto(idioma, 'motor.volvio'))
    return bien
  },
  agotado: () => motorCerrado(),
})
/** El motor se cerró y no se enciende solo: el aviso, con «Intentar de nuevo». */
function motorCerrado() {
  nuevoArranque().falla({ simple: texto(idioma, 'error.motor_cerrado'), ...(ultimoError instanceof Error ? { detalle: ultimoError.message.slice(0, 1500) } : {}) }, 'encender')
  partida({ error: texto(idioma, 'error.motor_cerrado') })
  avisaAfuera(texto(idioma, 'error.motor_cerrado'))
}
async function seCorto() {
  void apagaMotor()
  ultimoError = null
  ocupado = []
  const w = principal
  if (!w || saliendo) return
  const yo = ++turno
  if (suya(w.webContents.getURL())) {
    volver = w.webContents.getURL()
    // las terminales no dependen del motor y siguen vivas, pero la página que las muestra se va
    const lee = w.webContents.executeJavaScript('[...(window.__vistas?.keys() ?? [])]').catch(() => [])
    porDevolver = ids(await Promise.race([lee, new Promise((x) => setTimeout(x, 500))]))
    if (yo !== turno || !principal || saliendo) return
  }
  if (actualizando) motorCerrado()
  else reencendido.corte()
}
/** Las terminales que siguen vivas. */
const vivas = () => new Promise<string[]>((ok) => {
  const { port1, port2 } = new MessageChannelMain()
  const fin = (l: string[]) => (clearTimeout(reloj), port2.close(), ok(l))
  const reloj = setTimeout(() => fin([]), 2000)
  port2.on('message', (e) => e.data?.t === 'estados' && fin(e.data.lista.map((x: { id: string }) => x.id)))
  port2.start()
  terminales().postMessage({ t: 'ventana' }, [port1])
  port2.postMessage({ t: 'lista' })
})
/** La página nueva ya está escuchando (dijo qué tiene ocupado): recupera las terminales que mostraba la anterior. */
async function devuelveTerminales() {
  if (!porDevolver.length || !sabe) return
  const antes = porDevolver.splice(0)
  const hay = await vivas()
  const l = antes.filter((id) => hay.includes(id))
  if (l.length && principal) principal.webContents.send('devueltas', l)
}
/** Cambia con cada encendido: uno que quedó atrás (se cortó, o partió otro) no toca la pantalla ni el motor. */
let turno = 0
/** Enciende el motor y abre la pantalla. solo: lo pidió el reencendido; si falla devuelve false y él decide, sin mostrar el error. */
async function parte(ia = '', solo = false): Promise<boolean> {
  const w = principal
  if (!w) return true
  const yo = ++turno
  if (!arr?.sigue()) nuevoArranque()
  const a = arr!
  a.empieza('revisar')
  const donde = leerDonde(join(DATOS, 'motor.json'))
  const paquete = paqueteDe(AQUI)
  a.motor = donde?.version ?? paquete?.version ?? ''
  // la primera vez, o después de actualizar: se deja el motor nuevo
  if (!donde || (paquete && donde.version && donde.version !== paquete.version)) {
    a.conCopia()
    a.motor = paquete?.version ?? a.motor
    a.termina('revisar')
    partida(donde ? { actualiza: '1' } : { primera: '1' })
    return true
  }
  await frena('revisar')
  // nunca dos a la vez: el anterior tiene que haber salido
  await apagaMotor()
  if (yo !== turno || !principal) return true
  a.termina('revisar')
  const mio: Encendido = (motor = new Encendido(
    donde,
    () => void (motor === mio && seCorto()),
    LIMA,
    LIMA
      ? async () => {
          a.empieza('linux')
          await encender(LIMA, YAML, undefined, homedir(), idioma)
          a.termina('linux')
        }
      : undefined,
  ))
  try {
    if (fallaDePrueba) {
      fallaDePrueba = false
      a.empieza('encender')
      await new Promise((x) => setTimeout(x, 900))
      throw new Error('connect ECONNREFUSED 127.0.0.1:4317 (prueba)')
    }
    const m = await mio.enciende(idioma, (q) => a.empieza(q))
    if (yo !== turno) return true
    sabe = m
    await preguntaMarcas(m)
    if (yo !== turno) return true
    if (puenteIa) void alMotor(m, '/ia-local').then((r) => r.text()).then((t) => yo === turno && cuidaPuente(t)).catch(() => {})
    a.termina('esperar')
    a.empieza('abrir')
    await frena('abrir')
    terminales().postMessage({ t: 'config', distro: donde.distro ?? '', raiz: m.carpeta, nodo: m.nodo, bin: m.bin })
    if (yo !== turno) return true
    if (!w.isDestroyed()) await w.loadURL(ia ? `${ORIGEN}/?ia=${ia}` : volver || `${ORIGEN}/`)
    if (yo !== turno) return true
    a.termina('abrir')
    volver = ''
    return true
  } catch (e) {
    // se cortó o se apagó a mitad de camino: ya se está encargando otro
    if (yo !== turno || w.isDestroyed()) return true
    // si el motor anotado ya no está (se borró a mano o quedó a medias), se instala de nuevo en vez de mostrar el error
    // (una sola vez: si vuelve a faltar, otra copia no lo arregla)
    const falta = !reinstalado && !!donde && e instanceof Error && faltaMotor(e.message, donde)
    if (falta) {
      reinstalado = true
      nuevoArranque(true).motor = paquete?.version ?? ''
      arr!.termina('revisar')
    } else if (solo) return (ultimoError = e), false
    else falla(e)
    partida(falta ? { actualiza: '1' } : { error: e instanceof Error ? e.message.slice(0, 400) : texto(idioma, 'error.no_pude_partir') })
    return true
  }
}
/** Solo la página de partida, que viene con el programa, puede pedir estas cosas. */
const PARTIDA = pathToFileURL(join(AQUI, 'partida.html')).href
ipcMain.handle('inicio', async (e, que: string, x: unknown) => {
  if (!principal || e.sender !== principal.webContents || e.senderFrame !== e.sender.mainFrame || e.senderFrame.url.split('?')[0] !== PARTIDA) return null
  const donde = () => leerDonde(join(DATOS, 'motor.json'))!
  // la ventana se puede cerrar a media instalación: avisarle a una que ya no está mostraría un error y no dejaría salir
  const manda = (canal: string, x: unknown) => void (e.sender.isDestroyed() || e.sender.send(canal, x))
  const aviso = (t: string) => manda('aviso', t)
  if (que === 'estado') return arr?.foto() ?? null
  if (que === 'hayWsl') return LIMA ? (await estado(LIMA)) !== 'falta' : (await distros()).length > 0
  if (que === 'prepararWsl') return LIMA ? encender(LIMA, YAML, aviso, homedir(), idioma) : prepararWsl(idioma)
  if (que === 'motor') {
    const p = paqueteDe(AQUI)
    if (!p) throw new Error(texto(idioma, 'error.sin_motor'))
    mkdirSync(DATOS, { recursive: true })
    if (arr?.fallo) arr.reintenta()
    if (!arr?.sigue()) nuevoArranque(true)
    const a = arr!
    a.conCopia()
    a.motor = p.version
    try {
      if (LIMA) {
        a.empieza('linux')
        await encender(LIMA, YAML, aviso, homedir(), idioma)
        a.termina('linux')
      }
      a.empieza('copiar')
      await instalarMotor(p, DATOS, (n) => (manda('avance', n), a.avance('copiar', n)), idioma)
      a.termina('copiar')
    } catch (x) {
      falla(x)
      throw x
    }
    return true
  }
  if (que === 'navegador') return navegador(donde()).then(() => true)
  if (que === 'revisar') return revisar(donde())
  if (que === 'ias') return iasPuestas(donde())
  if (que === 'opencode') return ponerOpencode(donde()).then(() => true)
  if (que === 'empezar') return reencendido.cancela(), void parte(['claude', 'opencode', 'codex'].includes(String(x)) ? String(x) : '')
  return null
})
void app.whenReady().then(async () => {
  // en Mac copiar, pegar y salir con el teclado vienen del menú: se deja solo eso
  Menu.setApplicationMenu(S === 'mac' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }]) : null)
  session.defaultSession.setPermissionRequestHandler((_w, _p, ok) => ok(false))
  protocol.handle('puzel', (q) => sirve(q).catch((e: unknown) => (PRUEBA && console.error('ERROR', q.url, e), no(502, texto(idioma, 'error.motor_no_responde')))))
  dejaVer()
  // el mismo filtro de la IA encerrada: solo https, a direcciones públicas, y a la que se revisó (no a otra que responda después)
  // con una app marcada, además, solo a donde ya iba un pedido permitido: lo demás se niega antes de buscar su nombre
  const s = (salida = await abrirSalida({ enPuerto: true, vigila: async (x) => cuidadas.salida(x) }))
  await session.defaultSession.setProxy({ proxyRules: `http=127.0.0.1:${s.puerto};https=127.0.0.1:${s.puerto}`, proxyBypassRules: '127.0.0.1;localhost' })
  app.on('quit', s.cerrar)
  terminales()
  // el fondo de la página de arranque, para que no se vea otro color antes de que se pinte
  principal = ventana(null, { width: 1440, height: 900, backgroundColor: nativeTheme.shouldUseDarkColors ? '#1e1f22' : '#f7f8fa' })
  // una página que se va o se cae ya no puede soltarlo: la nueva lo pide de nuevo si hace falta
  principal.webContents.on('did-start-navigation', (e) => e.isMainFrame && !e.isSameDocument && vela.poner(false))
  principal.webContents.on('render-process-gone', () => vela.poner(false))
  partida({})
  void parte()
  // poco espacio en el disco del sistema: se avisa, sin detener ni borrar nada
  if (!PRUEBA)
    app.on('will-quit', vigilarEspacio((queda) => {
      const n = new Notification({ title: texto(idioma, 'espacio.titulo'), body: texto(idioma, 'espacio.texto', { queda }), icon: ICONO })
      n.on('click', muestra)
      n.show()
    }, idioma))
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
    reencendido.cierra()
    turno++
    void apagaMotor()
    if (LIMA && !PRUEBA) apagar(LIMA)
    setTimeout(() => app.quit(), 250)
  })
})
app.on('second-instance', muestra)
app.on('window-all-closed', () => {})
// si se cierra mientras copia el motor (la primera vez), la copia no sigue sola
app.on('will-quit', detenerCopia)
