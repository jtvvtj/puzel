/**
 * Galería de lo creado en el benchmark: cada tarea sin y con Puzel lado a lado, con filtros, zoom, votos y un botón
 * para abrir la app de verdad. No llama a ningún modelo ni modifica corridas.csv o los resumen.json.
 *
 *   pnpm --filter @puzel/bench exec tsx src/galeria.ts                     → genera ~/comparaciones/galeria.html
 *   pnpm --filter @puzel/bench exec tsx src/galeria.ts --servir [--port N] → la sirve en 127.0.0.1 (abrir apps y votar)
 *   pnpm --filter @puzel/bench exec tsx src/galeria.ts --capturar enlaces --etapa 4 → capturas que faltan de esa tarea
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, statfsSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { homedir, tmpdir } from 'node:os'
import { extname, join, relative, resolve, sep } from 'node:path'
import { salioDeCarpeta } from './metrics'
import { parseCsv } from './tablas'
import { App, puedeEncerrar, Servicios } from '../../puzel/src/comprobar/arnes'
import { TAREAS_REGLAS } from './tareas-reglas'
import { TASKS } from './tasks'

export interface Lado {
  /** identificador de la corrida (lo único que el navegador puede pedir que se abra) */
  id: string
  paso: boolean
  tokens: number
  segundos: number
  costo: number
  lineas: number
  piezas: string[]
  encajadas: number
  fallas: string
  /** apps completas: reglas de calidad que cumple y pruebas que Puzel no avisa */
  reglas?: { cumple: number; total: number; ocultas: number; deOcultas: number }
  /** capturas, relativas a la raíz de comparaciones */
  capturas: { nombre: string; src: string }[]
  final: string
  abrible: boolean
  fuera: boolean
}

export interface Par {
  id: string
  tarea: string
  titulo: string
  pedido: string
  modelo: string
  etapa: string
  sin?: Lado
  con?: Lado
}

const ENCIERRO = join(import.meta.dirname, '..', '..', 'puzel', 'comprobar', 'encierro.sh')
const TODAS = [...TAREAS_REGLAS, ...TASKS]
const TITULOS = new Map(TODAS.map((t) => [t.id, t]))
/** tareas sin pantalla propia que mirar: se muestra la respuesta final, sin botón de abrir */
const SIN_PANTALLA = new Set(['expo', 'credito', 'faltantes', 'publicar'])

const leerJson = (f: string): Record<string, any> => {
  try {
    return JSON.parse(readFileSync(f, 'utf8'))
  } catch {
    return {}
  }
}

const capturasDe = (dir: string, raiz: string) =>
  existsSync(dir) ? readdirSync(dir).filter((f) => /\.(jpe?g|png)$/.test(f)).sort().map((f) => ({ nombre: f.replace(/\.\w+$/, '').replace('cat-logo', 'catálogo').replace('validaci-n', 'validación'), src: relative(raiz, join(dir, f)) })) : []

const usaVite = (codigo: string) => {
  const p = leerJson(join(codigo, 'package.json'))
  return !!(p.dependencies?.vite || p.devDependencies?.vite)
}

/** Corridas del índice, agrupadas de a pares (misma tarea, modelo, etapa y repetición). */
export function pares(raiz: string): { pares: Par[]; carpetas: Map<string, { codigo: string; ruta: string }> } {
  const indices = [join(raiz, 'benchmarks', 'corridas.csv'), join(raiz, 'prueba-reglas', 'corridas.csv')]
  const out = new Map<string, Par>()
  const carpetas = new Map<string, { codigo: string; ruta: string }>()
  for (const r of indices.flatMap((csv) => (existsSync(csv) ? parseCsv(readFileSync(csv, 'utf8')) : []))) {
    if (!(Number(r.tokens) > 0)) continue // el modelo no respondió
    const t = TITULOS.get(r.tarea!)
    const modelo = r.modelo!.split('/').pop()!
    const rep = r.corrida === '1' ? '' : ` · repetición ${r.corrida}`
    const id = `${r.tarea}|${modelo}|${r.etapa}|${r.corrida}`
    const dir = r.carpeta!
    const codigo = join(dir, 'codigo')
    const resumen = leerJson(join(dir, 'resumen.json'))
    const ladoId = `${id}|${r.modo}`
    const abrible = !SIN_PANTALLA.has(r.tarea!) && usaVite(codigo)
    const pagina = t?.checks.find((c) => c.kind === 'page')
    if (abrible) carpetas.set(ladoId, { codigo, ruta: pagina?.kind === 'page' ? pagina.path : '/' })
    const par = out.get(id) ?? { id, tarea: r.tarea!, titulo: (t?.title ?? r.tarea!) + rep, pedido: String(resumen.pedido ?? t?.prompt ?? ''), modelo, etapa: r.etapa || (r.tarea!.startsWith('r-') ? 'reglas' : '') }
    const j = resumen.juicio as { cumple: number; total: number; ocultas: { estado: string }[] } | undefined
    par[r.modo === 'puzel' ? 'con' : 'sin'] = {
      id: ladoId,
      paso: r.paso === 'si',
      tokens: Number(r.tokens),
      segundos: Number(r.segundos),
      costo: Number(r.costo_usd) || 0,
      lineas: Number(r.lineas_escritas) || 0,
      piezas: resumen.piezas?.usadas ?? [],
      encajadas: resumen.piezas?.encajadas?.length ?? 0,
      fallas: r.fallas ?? '',
      ...(j ? { reglas: { cumple: j.cumple, total: j.total, ocultas: j.ocultas.filter((o) => o.estado === 'cumple').length, deOcultas: j.ocultas.length } } : {}),
      capturas: capturasDe(join(dir, 'capturas'), raiz),
      final: String(resumen.stats?.final ?? '').slice(0, 6000),
      abrible,
      fuera: salioDeCarpeta(resumen.stats?.steps),
    }
    out.set(id, par)
  }
  // las primeras versiones, hechas con Claude antes del benchmark: carpetas sueltas y capturas/ compartida
  const sueltas: [string, string, string, string][] = [
    ['saas', 'finly', 'Finly: landing y panel', 'saas'],
    ['blog', 'blog', 'Notas de diseño: blog', 'blog'],
  ]
  for (const [tarea, pre, titulo, carpeta] of sueltas) {
    const lado = (id: string, dir: string, prefijo: string): Lado | undefined => {
      const codigo = join(raiz, dir)
      if (!existsSync(codigo)) return undefined
      const abrible = usaVite(codigo)
      if (abrible) carpetas.set(id, { codigo, ruta: '/' })
      const capturas = capturasDe(join(raiz, 'capturas'), raiz).filter((c) => c.nombre.startsWith(`${prefijo}-`)).map((c) => ({ ...c, nombre: c.nombre.slice(prefijo.length + 1) }))
      return { id, paso: true, tokens: 0, segundos: 0, costo: 0, lineas: 0, piezas: [], encajadas: 0, fallas: '', capturas, final: '', abrible, fuera: false }
    }
    for (const v of ['v1', 'v2', 'v3']) {
      const id = `${tarea}|claude-sonnet|${v}|1`
      const con = lado(`${id}|puzel`, `${carpeta}-con-puzel${v === 'v1' ? '' : `-${v}`}`, `${pre}-puzel-${v}`)
      if (con) out.set(id, { id, tarea, titulo, pedido: TITULOS.get(tarea)?.prompt ?? '', modelo: 'claude-sonnet', etapa: v, sin: lado(`${id}|base`, `${carpeta}-sin-puzel`, `${pre}-sin-puzel`), con })
    }
  }
  const orden = new Map(TODAS.map((t, i) => [t.id, i]))
  return { pares: [...out.values()].sort((a, b) => (orden.get(a.tarea) ?? 99) - (orden.get(b.tarea) ?? 99) || a.modelo.localeCompare(b.modelo) || b.etapa.localeCompare(a.etapa)), carpetas }
}

/** Los textos vienen de modelos: van como JSON sin `<` (no pueden cerrar el script) y la página los pinta como texto. */
export const html = (datos: Par[]) =>
  readFileSync(join(import.meta.dirname, 'galeria.html'), 'utf8').replace('"__DATOS__"', () => JSON.stringify(datos).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' '))

/* ───────── abrir una app ───────── */

interface Abierta {
  dir: string
  url: string
  detener: () => void | Promise<void>
  at: number
}

const RAM = existsSync('/dev/shm') ? '/dev/shm' : tmpdir()
const CACHE = join(RAM, 'npm-cache')
const NODO = resolve(process.execPath, '..', '..')
/**
 * Sin dependencias de git: al clonarlas, npm podría ejecutar lo que diga la configuración del repo clonado.
 * El código lo escribió un modelo: corre sin las variables de la sesión (claves, tokens) y encerrado, sin ver la carpeta
 * personal ni el resto del disco del usuario (encierro.sh).
 */
export const entorno = () => ({ PATH: `${join(NODO, 'bin')}:/usr/local/bin:/usr/bin:/bin`, HOME: '/tmp/casa', LANG: 'C.UTF-8', CI: '1', npm_config_cache: CACHE, npm_config_ignore_scripts: 'true', npm_config_git: '/bin/false', npm_config_allow_git: 'none' }) as NodeJS.ProcessEnv
export function encerrado(dir: string, cmd: string, args: string[], o: { red?: boolean } = {}): [string, string[]] {
  // con red solo instala (sin scripts: no corre código de la app) y ahí sí usa la caché; compilar va sin red ni caché
  if (o.red) mkdirSync(CACHE, { recursive: true })
  return ['unshare', ['-Urmpi', ...(o.red ? [] : ['-n']), '--fork', '--kill-child', '--mount-proc', ENCIERRO, dir, NODO, o.red ? CACHE : '-', String(process.getuid!()), String(process.getgid!()), cmd, ...args]]
}

/** solo pedidos a este computador por su nombre (otro dominio que apunte a 127.0.0.1 no entra) */
const LOCAL = /^(127\.0\.0\.1|localhost)(:\d+)?$/
const TIPOS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.json': 'application/json', '.woff': 'font/woff', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8' }
/**
 * Sirve lo compilado (rutas sin extensión → index.html, como `vite preview`): no queda ningún proceso de la app. Un enlace
 * simbólico que la compilación haya dejado hacia afuera no se sigue.
 */
export function estatico(app: string): Server {
  // la carpeta la creó la compilación: si `dist` es un enlace, la raíz servida quedaría fuera de la app
  const base = join(realpathSync(app), 'dist')
  if (!lstatSync(base).isDirectory()) throw new Error('la compilación no dejó una carpeta dist')
  const archivo = (ruta: string): string | null => {
    try {
      const f = realpathSync(join(base, ruta))
      return f.startsWith(base + sep) && statSync(f).isFile() ? f : null
    } catch {
      return null
    }
  }
  return createServer((req, res) => {
    try {
      if (!LOCAL.test(req.headers.host ?? '')) return void res.writeHead(403).end()
      const ruta = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
      const f = archivo(ruta) ?? (extname(ruta) ? null : archivo('index.html'))
      if (!f) return void res.writeHead(404).end()
      res.writeHead(200, { 'content-type': TIPOS[extname(f).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(readFileSync(f))
    } catch {
      res.writeHead(400).end()
    }
  })
}

/** Levanta una app completa para mirarla: su servidor corre encerrado y sin red (ver comprobar/puente.mjs). */
async function levantar(dir: string): Promise<{ url: string; detener: () => Promise<void> }> {
  if (!puedeEncerrar()) throw new Error('en este sistema no se puede encerrar la app: no la abro')
  const serv = await new Servicios().abrir()
  serv.extra['POST /ia'] = () => ({ texto: 'Respuesta de prueba.', tokens: 20 })
  serv.extra['POST /convertidor'] = () => ({ estado: 'listo', duracion: 60 })
  serv.extra['POST /push'] = serv.extra['POST /sms'] = () => ({ ok: true })
  const app = new App(dir, serv, {})
  app.aislada = true
  serv.alPagar = async (_c, crudo, firma) => {
    await fetch(`${app.url}/api/pagos/aviso`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-firma': firma }, body: crudo, signal: AbortSignal.timeout(10_000) }).catch(() => {})
    return app.url
  }
  const detener = async () => {
    await app.detener()
    serv.cerrar()
  }
  try {
    await app.iniciar()
  } catch (e) {
    await detener()
    throw e
  }
  return { url: app.url, detener }
}

const matar = (p: ChildProcess) => {
  try {
    process.kill(-p.pid!, 'SIGKILL')
  } catch {
    /* ya terminó */
  }
}

export class Apps {
  readonly abiertas = new Map<string, Abierta>()
  private readonly enCurso = new Map<string, Promise<string>>()
  private readonly procesos = new Set<ChildProcess>()
  private readonly dirs = new Set<string>()
  private fila: Promise<unknown> = Promise.resolve()
  constructor(private readonly max = 2) {}

  private correr(cmd: string, args: string[], cwd: string, ms: number, red = false): Promise<{ ok: boolean; out: string }> {
    return new Promise((ok) => {
      const p = spawn(...encerrado(cwd, cmd, args, { red }), { cwd, env: entorno(), detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
      this.procesos.add(p)
      let out = ''
      const junta = (d: Buffer) => (out = (out + String(d)).slice(-4000))
      p.stdout!.on('data', junta)
      p.stderr!.on('data', junta)
      const t = setTimeout(() => matar(p), ms)
      const fin = (bien: boolean) => (clearTimeout(t), this.procesos.delete(p), ok({ ok: bien, out }))
      p.on('error', () => fin(false))
      p.on('close', (c) => fin(c === 0))
    })
  }

  /** Copia a RAM, instala, compila y sirve. Las instalaciones van de a una (memoria). Devuelve la dirección. */
  abrir(id: string, codigo: string, ruta: string): Promise<string> {
    const ya = this.abiertas.get(id)
    if (ya) return Promise.resolve(ya.url)
    const previa = this.enCurso.get(id)
    if (previa) return previa
    const trabajo = this.fila.then(() => this.montar(id, codigo, ruta))
    this.fila = trabajo.catch(() => {})
    this.enCurso.set(id, trabajo)
    const listo = () => void this.enCurso.delete(id)
    trabajo.then(listo, listo)
    return trabajo
  }

  private async montar(id: string, codigo: string, ruta: string): Promise<string> {
    // una más que el máximo: se cierra la más antigua
    while (this.abiertas.size >= this.max) this.cerrar([...this.abiertas.entries()].sort((a, b) => a[1].at - b[1].at)[0]![0])
    const s = statfsSync(RAM)
    if (Number(s.bavail) * Number(s.bsize) < 1.2 * 1024 ** 3) throw new Error(`queda poco espacio en ${RAM}: cierra alguna app`)
    const dir = mkdtempSync(join(RAM, 'galeria-'))
    this.dirs.add(dir)
    try {
      cpSync(codigo, dir, { recursive: true })
      rmSync(join(dir, '.npmrc'), { force: true }) // podría cambiar qué ejecuta npm
      let r = await this.correr('npm', ['install', '--no-audit', '--no-fund'], dir, 5 * 60_000, true)
      if (!r.ok && /ERESOLVE/.test(r.out)) r = await this.correr('npm', ['install', '--no-audit', '--no-fund', '--legacy-peer-deps'], dir, 5 * 60_000, true)
      if (!r.ok) throw new Error(`no se pudo instalar: ${r.out.slice(-500)}`)
      // una app con servidor se levanta completa, sin red y con correos, pagos e IA de mentira
      const completa = /servidor|server/.test(String(leerJson(join(dir, 'package.json')).scripts?.start ?? ''))
      r = completa ? await this.correr('npm', ['run', 'build'], dir, 4 * 60_000) : await this.correr('npx', ['vite', 'build', '--outDir', 'dist'], dir, 4 * 60_000)
      if (!r.ok) throw new Error(`no compila: ${r.out.slice(-500)}`)
      if (completa) {
        const { url, detener } = await levantar(dir)
        this.abiertas.set(id, { dir, url: url + ruta, detener, at: Date.now() })
        return url + ruta
      }
      const srv = estatico(dir)
      await new Promise<void>((ok, mal) => srv.once('error', mal).listen(0, '127.0.0.1', ok))
      const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}${ruta}`
      this.abiertas.set(id, { dir, url, detener: () => (srv.close(), srv.closeAllConnections()), at: Date.now() })
      return url
    } catch (e) {
      this.borrar(dir)
      throw e
    }
  }

  private borrar(dir: string) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
    this.dirs.delete(dir)
  }

  cerrar(id: string) {
    const a = this.abiertas.get(id)
    if (!a) return
    this.abiertas.delete(id)
    void Promise.resolve(a.detener()).finally(() => this.borrar(a.dir))
  }

  cerrarTodo() {
    for (const p of this.procesos) matar(p)
    for (const id of [...this.abiertas.keys()]) this.cerrar(id)
    for (const d of [...this.dirs]) this.borrar(d)
  }
}

/* ───────── servidor ───────── */

const VOTOS = ['sin', 'con', 'igual']

export function servidor(raiz: string, apps: Apps): Server {
  let datos = pares(raiz)
  const archivoVotos = join(raiz, 'votos.json')
  const json = (res: ServerResponse, code: number, v: unknown) => res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(v))
  const cuerpo = (req: IncomingMessage) =>
    new Promise<Record<string, unknown>>((ok, mal) => {
      let s = ''
      req.on('data', (d) => {
        s += String(d)
        if (s.length > 10_000) mal(new Error('demasiado largo')), req.destroy()
      })
      req.on('end', () => {
        try {
          const v: unknown = JSON.parse(s || '{}')
          ok(v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
        } catch (e) {
          mal(e)
        }
      })
    })
  return createServer(async (req, res) => {
    try {
      // solo desde este computador, y las acciones solo desde la galería: otra página no puede mandar la cabecera
      if (!LOCAL.test(req.headers.host ?? '')) return json(res, 403, { error: 'host' })
      const ruta = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
      if (req.method === 'GET') {
        if (ruta === '/') {
          datos = pares(raiz)
          return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(html(datos.pares))
        }
        if (ruta === '/estado') return json(res, 200, { votos: leerJson(archivoVotos), abiertas: Object.fromEntries([...apps.abiertas].map(([k, a]) => [k, a.url])) })
        const src = ruta.slice(1)
        if (datos.pares.some((p) => [p.sin, p.con].some((l) => l?.capturas.some((c) => c.src === src)))) {
          return res.writeHead(200, { 'content-type': src.endsWith('.png') ? 'image/png' : 'image/jpeg', 'cache-control': 'max-age=3600' }).end(readFileSync(join(raiz, src)))
        }
        return json(res, 404, { error: 'no existe' })
      }
      if (req.method !== 'POST' || req.headers['x-galeria'] !== '1') return json(res, 403, { error: 'no permitido' })
      const b = await cuerpo(req)
      const id = String(b.id ?? '')
      if (ruta === '/voto') {
        if (!datos.pares.some((p) => p.id === id) || !(b.voto === null || VOTOS.includes(String(b.voto)))) return json(res, 400, { error: 'voto inválido' })
        const votos = leerJson(archivoVotos)
        if (b.voto === null) delete votos[id]
        else votos[id] = { voto: b.voto, ciego: b.ciego === true, at: new Date().toISOString() }
        writeFileSync(`${archivoVotos}.tmp`, JSON.stringify(votos, null, 2))
        renameSync(`${archivoVotos}.tmp`, archivoVotos)
        return json(res, 200, { ok: true })
      }
      const c = datos.carpetas.get(id)
      if (!c) return json(res, 404, { error: 'esa app no está en el índice' })
      if (ruta === '/abrir') return json(res, 200, { url: await apps.abrir(id, c.codigo, c.ruta) })
      if (ruta === '/cerrar') return apps.cerrar(id), json(res, 200, { ok: true })
      return json(res, 404, { error: 'no existe' })
    } catch (e) {
      if (!res.headersSent) json(res, 500, { error: (e as Error).message })
    }
  })
}

/* ───────── línea de comandos ───────── */

async function main() {
  const argv = process.argv.slice(2)
  const one = (k: string) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : undefined)
  const raiz = resolve(one('raiz') ?? join(homedir(), 'comparaciones'))
  const apps = new Apps()
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(s, () => (apps.cerrarTodo(), process.exit(0)))

  if (argv.includes('--capturar')) {
    const { chromium } = await import('@playwright/test')
    const d = pares(raiz)
    const browser = await chromium.launch()
    try {
      for (const p of d.pares.filter((x) => x.tarea === one('capturar') && (!one('etapa') || x.etapa === one('etapa'))))
        for (const l of [p.sin, p.con]) {
          const c = l && d.carpetas.get(l.id)
          if (!l || !c || l.capturas.length) continue
          try {
            const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
            await page.goto(await apps.abrir(l.id, c.codigo, c.ruta), { waitUntil: 'networkidle', timeout: 25_000 })
            const dir = join(c.codigo, '..', 'capturas')
            mkdirSync(dir, { recursive: true })
            await page.screenshot({ path: join(dir, 'inicio.jpg'), fullPage: true, type: 'jpeg', quality: 70 })
            await page.close()
            console.log(`✔ ${l.id}`)
          } catch (e) {
            console.log(`✖ ${l.id}: ${(e as Error).message.slice(0, 300)}`)
          }
          apps.cerrar(l.id)
        }
    } finally {
      await browser.close()
      apps.cerrarTodo()
    }
  }

  const salida = join(raiz, 'galeria.html')
  const d = pares(raiz)
  writeFileSync(salida, html(d.pares))
  console.log(`✔ ${salida}: ${d.pares.length} comparaciones, ${d.carpetas.size} apps que se pueden abrir`)
  if (argv.includes('--servir')) {
    const port = Number(one('port') ?? 4780)
    servidor(raiz, apps)
      .on('error', (e) => (console.error(`✖ ${e.message}`), process.exit(1)))
      .listen(port, '127.0.0.1', () => console.log(`▶ http://localhost:${port}`))
  }
}

if (process.argv[1] && resolve(process.argv[1]).endsWith('galeria.ts')) await main()
