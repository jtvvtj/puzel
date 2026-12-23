/**
 * Puzel comprueba las reglas de la persona: cada una con su prueba aprobada, contra la app con una base de datos nueva y
 * encerrada (sin internet y sin escribir en su carpeta). La app publicada y sus datos no se tocan.
 *
 * Lo que manda: «cumple» solo si de verdad se vio. Una página caída, en blanco o que no existe, una sesión que no abrió o
 * una respuesta vacía no dicen nada de la regla: la revisa una persona.
 */
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { dirname, extname, join, normalize, sep } from 'node:path'
import type { Page } from '@playwright/test'
import { conGit } from '../git-encierro'
import { type App, Cliente, comando, correrSonda, type Ctx, entornoLimpio, esperar, exige, previo, puedeEncerrar, type Respuesta } from '../comprobar/arnes'
import { sinEnlaces } from '../comprobar/codigo'
import { conNavegador } from '../comprobar/generales'
import { t as tr } from '../idioma'
import { leer, listar, version } from './codigo'
import { anotarResultado, NoSeGuarda, quienEs, reglasDe, resultadosDe, unaRegla } from './datos'
import { huellaPrueba, leerForma, rutaValida } from './forma'
import type { FormaPrueba, MiRegla, MisReglas, ResultadoMiRegla } from './tipos'

type Dio = Pick<ResultadoMiRegla, 'estado' | 'detalle' | 'lugares'>
type De<F extends FormaPrueba['forma']> = Extract<FormaPrueba, { forma: F }>
const d = (k: string, v?: Record<string, string | number>) => tr(`mis-reglas.detalle.${k}`, v)
const persona = (detalle: string): Dio => ({ estado: 'persona', detalle })
const sinMayusculas = (s: string) => s.normalize('NFC').toLowerCase()
const junto = (s: string) => sinMayusculas(s).replace(/\s+/g, ' ')

// ---------- texto: buscar en el código ----------

export function probarTexto(dir: string, q: De<'texto'>): Dio {
  // «no aparece» se busca sin mirar mayúsculas (más difícil de cumplir); «aparece», tal cual
  const no = q.debe === 'no_aparecer'
  const ver = no ? sinMayusculas : (s: string) => s.normalize('NFC')
  const busca = ver(q.busca)
  const donde: string[] = []
  const r = leer(dir, listar(dir), (ruta, crudo) => {
    const texto = ver(crudo)
    const i = texto.indexOf(busca)
    if (i < 0) return false
    donde.push(`${ruta}:${texto.slice(0, i).split('\n').length}`)
    return !no || donde.length >= 5
  })
  if (donde.length) return no ? { estado: 'falla', detalle: d('texto_esta', { busca: q.busca, donde: donde.join(', ') }), lugares: donde } : { estado: 'cumple', detalle: d('texto_hallado', { busca: q.busca, donde: donde[0]! }) }
  if (!r.leidos) return persona(d('sin_archivos'))
  if (!r.completa) return persona(d('sin_leer_todo', { busca: q.busca }))
  return no ? { estado: 'cumple', detalle: d('texto_no_esta', { busca: q.busca, n: r.leidos }) } : { estado: 'falla', detalle: d('texto_falta', { busca: q.busca, n: r.leidos }) }
}

// ---------- la app encendida ----------

const bien = (r: Respuesta) => r.s >= 200 && r.s < 300
/** La sesión tiene que estar abierta de verdad: si no, «no puede entrar» se cumpliría solo. */
async function sesion(a: App, cual: 'persona' | 'admin'): Promise<Cliente> {
  const c = cual === 'admin' ? await a.admin() : await a.cuenta('Ana')
  previo(c.cookies.size && bien(await c.get('/api/cuentas/yo')), d('sin_sesion'))
  // las direcciones de la prueba van tal cual, sin las equivalencias que la app declara para sus cuentas
  const limpio = new Cliente(a.url)
  limpio.cookies = c.cookies
  return limpio
}
const esPagina = (r: Respuesta) => /html/i.test(r.h.get('content-type') ?? '') || /^\s*<(!doctype|html)/i.test(r.t)
/** ¿Trae algún dato? «[]» no contiene nada, así que «no contiene X» no diría nada. */
const traeAlgo = (x: unknown): boolean => (Array.isArray(x) ? x.some(traeAlgo) : x && typeof x === 'object' ? Object.values(x).some(traeAlgo) : typeof x === 'string' ? !!x.trim() : typeof x === 'number' ? x !== 0 : false)

const pedido = (q: De<'pedido'>) => async ({ app }: Ctx) => {
  const a = await app()
  const c = q.sesion === 'sin' ? new Cliente(a.url) : await sesion(a, q.sesion)
  const r = await c.pedir(q.metodo, q.ruta, q.cuerpo)
  previo(r.s, d('sin_respuesta', { ruta: q.ruta }))
  const { estados, contiene, noContiene } = q.espera
  previo(r.s < 500, d('app_con_error', { ruta: q.ruta, s: r.s }))
  previo(r.s !== 404 || estados.includes(404), d('no_existe', { ruta: q.ruta }))
  // una app de una sola página contesta su portada a cualquier dirección
  previo(!esPagina(r) || !/^\/api(\/|\?|$)/.test(q.ruta), d('no_existe', { ruta: q.ruta }))
  exige(estados.includes(r.s), d('otro_estado', { ruta: q.ruta, s: r.s, espera: estados.join(', ') }))
  if (r.s === 401 || r.s === 403 || r.s === 404) {
    // «no deja entrar» también lo contesta una dirección que no existe: tiene que existir para alguien que sí puede
    previo(q.sesion !== 'admin', d('no_distingo', { ruta: q.ruta }))
    const otro = await sesion(a, 'admin').catch((e: unknown) => {
      if (q.sesion === 'persona') throw e
      return sesion(a, 'persona')
    })
    const x = await otro.pedir(q.metodo, q.ruta, q.cuerpo)
    previo(x.s && x.s < 500 && ![401, 403, 404].includes(x.s) && !(esPagina(x) && /^\/api(\/|\?|$)/.test(q.ruta)), d('no_distingo', { ruta: q.ruta }))
  }
  if (r.s < 400 && (esPagina(r) || r.s >= 300) && new URL(q.ruta, a.url).pathname !== '/') {
    // muchas apps contestan su portada, o mandan a entrar, también en direcciones que no existen
    const nada = await c.pedir(q.metodo, `${/^\/api\//.test(q.ruta) ? '/api' : ''}/puzel-${randomBytes(6).toString('hex')}`, q.cuerpo)
    previo(nada.s && nada.s !== r.s, d('no_existe', { ruta: q.ruta }))
  }
  if (contiene === undefined && noContiene === undefined) return
  previo(!esPagina(r), d('es_pagina', { ruta: q.ruta }))
  const texto = (r.j === null ? r.t : `${r.t}\n${JSON.stringify(r.j)}`).normalize('NFC')
  if (contiene !== undefined) exige(texto.includes(contiene.normalize('NFC')) || (r.j !== null && texto.includes(JSON.stringify(contiene.normalize('NFC')).slice(1, -1))), d('no_trae', { ruta: q.ruta, x: contiene }))
  if (noContiene !== undefined) {
    exige(!sinMayusculas(texto).includes(sinMayusculas(noContiene)) && !sinMayusculas(texto).includes(sinMayusculas(JSON.stringify(noContiene).slice(1, -1))), d('trae', { ruta: q.ruta, x: noContiene }))
    previo(r.j === null ? r.t.trim() : traeAlgo(r.j), d('respuesta_vacia', { ruta: q.ruta }))
  }
}

/** Una página sin servidor: se entrega lo compilado, como lo haría cualquier alojamiento. Un enlace hacia afuera no se sigue. */
async function servirDist(carpeta: string) {
  const raiz = realpathSync(carpeta)
  const suyo = (p: string): string | null => {
    try {
      const real = realpathSync(p)
      return real.startsWith(raiz + sep) && statSync(real).isFile() ? real : null
    } catch {
      return null
    }
  }
  previo(suyo(join(raiz, 'index.html')), d('sin_compilar'))
  const TIPOS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' }
  const s = createServer((req, res) => {
    try {
      const f = suyo(normalize(join(raiz, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)))) ?? suyo(join(raiz, 'index.html'))
      if (!f) return void res.writeHead(404).end()
      res.writeHead(200, { 'content-type': TIPOS[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f))
    } catch {
      res.writeHead(400).end()
    }
  })
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok))
  return { url: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, cerrar: () => (s.closeAllConnections(), s.close()) }
}

interface Vista { estado: number; ruta: string; texto: string; escrito: string; error: string; /** lo que se lee en los marcos de adentro */ marcos: string; /** hay un marco que no se pudo leer */ ajeno: boolean }
async function mirar(p: Page, url: string, ruta: string, busca?: string): Promise<Vista> {
  let error = ''
  const alError = (e: Error) => void (error ||= e.message)
  p.on('pageerror', alError)
  try {
    const r = await p.goto(url + ruta, { waitUntil: 'load', timeout: 20_000 }).catch(() => null)
    if (!r) return { estado: 0, ruta, texto: '', escrito: '', error, marcos: '', ajeno: false }
    await p.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {})
    // lo que aparece al bajar también se ve
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    let texto = ''
    for (let i = 0; i < 8; i++) {
      await esperar(400)
      const ahora = junto(await p.evaluate(() => document.body.innerText))
      const quieta = ahora === texto && !!ahora.trim() && !/^\W*(cargando|loading)\W*$/.test(ahora)
      texto = ahora
      if ((busca && ahora.includes(busca)) || (quieta && i >= 2)) break
    }
    const escrito = junto(await p.evaluate(() => [document.title, ...[...document.querySelectorAll('input:not([type=hidden]),textarea')].map((e) => `${(e as HTMLInputElement).value} ${(e as HTMLInputElement).placeholder}`)].join('\n')))
    let marcos = ''
    let ajeno = false
    for (const m of p.frames().filter((x) => x !== p.mainFrame())) {
      const suyo = /^(about|data|blob):/.test(m.url()) || m.url().startsWith(`${url}/`)
      const t = suyo ? await m.evaluate(() => document.body?.innerText ?? '').catch(() => null) : null
      if (t === null) ajeno = true
      else marcos += `\n${junto(t)}`
    }
    return { estado: r.status(), ruta: new URL(p.url()).pathname, texto: texto.trim(), escrito, error, marcos, ajeno }
  } finally {
    p.off('pageerror', alError)
  }
}

const pantalla = (q: De<'pantalla'>) => async ({ app, dir }: Ctx) => {
  const quieta = existsSync(join(dir, 'servidor')) || !existsSync(join(dir, 'dist', 'index.html')) ? null : await servirDist(join(dir, 'dist'))
  try {
    previo(!quieta || q.sesion === 'sin', d('sin_cuentas'))
    const a = quieta ? ({ url: quieta.url } as App) : await app()
    const c = q.sesion === 'sin' ? null : await sesion(a, q.sesion)
    await conNavegador(a, async (nav) => {
      // el navegador sí tiene red: solo puede hablar con la app, ni con internet ni con otros programas de este computador
      const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', proxy: { server: 'http://127.0.0.1:9', bypass: new URL(a.url).host } })
      await ctx.route('**/*', (r) => (new URL(r.request().url()).origin === a.url || /^(data|blob):/.test(r.request().url()) ? r.fallback() : r.abort()))
      await ctx.routeWebSocket(/.*/, (w) => (new URL(w.url()).host === new URL(a.url).host ? void w.connectToServer() : void w.close()))
      if (c) await ctx.addCookies([...c.cookies].map(([name, value]) => ({ name, value, url: a.url })))
      const p = await ctx.newPage()
      const v = await mirar(p, a.url, q.ruta, q.seVe && junto(q.seVe))
      previo(v.estado, d('sin_respuesta', { ruta: q.ruta }))
      previo(v.estado < 500, d('app_con_error', { ruta: q.ruta, s: v.estado }))
      previo(v.estado < 400, d(v.estado === 404 ? 'no_existe' : 'no_deja_ver', { ruta: q.ruta, s: v.estado }))
      previo(v.texto.length > 1, d('en_blanco', { ruta: q.ruta }))
      previo(!v.error && !/esta parte no cargó/.test(v.texto), d('pagina_con_error', { ruta: q.ruta }))
      previo(!/^\W*(cargando|loading)\W*$/.test(v.texto), d('sigue_cargando', { ruta: q.ruta }))
      const pedida = new URL(a.url + q.ruta).pathname
      if (pedida !== '/') {
        // muchas apps muestran «no encontramos esa página» sin decir que es un error
        const nada = `/puzel-${randomBytes(6).toString('hex')}`
        const otra = await mirar(p, a.url, nada)
        const sinRuta = (s: string, r: string) => s.replaceAll(junto(decodeURIComponent(r)), '')
        previo(otra.texto !== v.texto && sinRuta(otra.texto, nada) !== sinRuta(v.texto, pedida), d('no_existe', { ruta: q.ruta }))
      }
      const llevada = v.ruta.replace(/\/$/, '') !== pedida.replace(/\/$/, '')
      if (q.noSeVe !== undefined) {
        const no = junto(q.noSeVe)
        const esta = v.texto.includes(no) || v.escrito.includes(no) || v.marcos.includes(no)
        previo(!llevada, d('lleva_a_otra', { ruta: q.ruta, otra: v.ruta }))
        exige(!esta, d('se_ve', { ruta: q.ruta, x: q.noSeVe }))
        previo(!v.ajeno, d('marco_ajeno', { ruta: q.ruta }))
      }
      if (q.seVe !== undefined && !v.texto.includes(junto(q.seVe)) && !v.marcos.includes(junto(q.seVe))) {
        previo(!v.ajeno, d('marco_ajeno', { ruta: q.ruta }))
        previo(!llevada, d('lleva_a_otra', { ruta: q.ruta, otra: v.ruta }))
        exige(false, d('no_se_ve', { ruta: q.ruta, x: q.seVe }))
      }
    })
  } finally {
    quieta?.cerrar()
  }
}

/** La app compila lo que dice su código de ahora: probar lo compilado antes aprobaría algo que ya cambió. */
async function compilar(dir: string): Promise<string> {
  let conBuild = false
  try {
    conBuild = typeof (JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { scripts?: { build?: unknown } }).scripts?.build === 'string'
  } catch {
    return d('sin_app')
  }
  if (!conBuild) return ''
  const [c, a] = comando(dir, ['npm', 'run', 'build', '--silent'], { red: false })
  const codigo = await conGit(dir, (env) => new Promise<number>((ok) => {
    const h = spawn(c, a, { cwd: dir, detached: true, stdio: 'ignore', env: entornoLimpio(env) })
    const reloj = setTimeout(() => {
      try {
        process.kill(-h.pid!, 'SIGKILL')
      } catch {}
    }, 5 * 60_000)
    h.once('error', () => (clearTimeout(reloj), ok(1)))
    h.once('close', (x) => (clearTimeout(reloj), ok(x ?? 1)))
  })).catch(() => 1)
  return codigo === 0 ? '' : d('no_compila')
}

function rutasDe(dir: string): Record<string, string> {
  try {
    const { rutas } = JSON.parse(readFileSync(join(dir, '.puzel', 'contrato.json'), 'utf8')) as { rutas?: Record<string, unknown> }
    // las escribe la IA: con otra cosa que una dirección de la app, el pedido podría salir a otro servidor
    return Object.fromEntries(Object.entries(rutas ?? {}).filter((x): x is [string, string] => rutaValida(x[0]) && rutaValida(x[1])))
  } catch {
    return {}
  }
}
async function probar(dir: string, q: FormaPrueba): Promise<Dio> {
  if (q.forma === 'texto') return probarTexto(dir, q)
  const r = await correrSonda(0, q.forma === 'pedido' ? pedido(q) : pantalla(q), dir, rutasDe(dir), { aislada: true })
  if (r.estado === 'cumple') return { estado: 'cumple', detalle: d('cumple') }
  return r.estado === 'falta' ? { estado: 'falla', detalle: r.detalle } : persona(d('no_pude', { por: r.detalle }))
}

/** Por qué todavía no la puede comprobar Puzel, o null si sí puede. */
function impedimento(r: MiRegla, abierta: boolean): string | null {
  if (!r.activa) return d('apagada')
  if (r.modo !== 'comprueba') return d('solo_ia')
  if (!r.prueba) return d('sin_prueba')
  // validada otra vez, justo antes de correr
  const que = leerForma(r.prueba.que)
  if (!que || r.prueba.huella !== huellaPrueba(que, r.texto)) return d('vencida')
  if (!r.prueba.aprobada) return d('sin_aprobar')
  if (abierta && que.forma !== 'texto') return d('carpeta_tuya')
  return null
}

// ---------- una comprobación a la vez por app, también entre el taller y la terminal ----------

const candado = (raiz: string, id: string) => join(raiz, '.puzel', `mis-reglas-${id}.lock`)
const VENCE = 60 * 60_000
/** Cambia en cada encendido: tras una caída, el número de proceso de antes puede ser hoy de otro programa. */
const encendido = (() => {
  try {
    return readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim()
  } catch {
    return ''
  }
})()
export function comprobando(raiz: string, id: string): boolean {
  const f = candado(raiz, id)
  try {
    const [pid, vez = ''] = readFileSync(f, 'utf8').split(' ').map((x, i) => (i ? x : Number(x))) as [number, string?]
    if (!(pid > 0) || vez !== encendido || Date.now() - statSync(f).mtimeMs > VENCE) return false
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
function tomar(raiz: string, id: string): () => void {
  const f = candado(raiz, id)
  if (comprobando(raiz, id)) throw new NoSeGuarda(tr('mis-reglas.aviso.ya_compruebo'))
  mkdirSync(dirname(f), { recursive: true })
  rmSync(f, { force: true })
  try {
    writeFileSync(f, `${process.pid} ${encendido}`, { flag: 'wx' })
  } catch {
    throw new NoSeGuarda(tr('mis-reglas.aviso.ya_compruebo'))
  }
  return () => rmSync(f, { force: true })
}

/** Lo que muestra la pantalla: las reglas que valen para la app, con lo último que dio cada una en ella. */
export function verMias(raiz: string, id: string, dir: string, abierta: boolean): MisReglas {
  const q = quienEs(raiz, id)
  const dados = resultadosDe(raiz, id) ?? {}
  let ahora: string | undefined
  const resumen = { cumple: 0, falla: 0, persona: 0, apagadas: 0 }
  const reglas = reglasDe(raiz, q).map((r) => {
    const no = impedimento(r, abierta)
    const g = no ? undefined : dados[r.id]
    // de otra prueba (se cambió y se aprobó de nuevo): lo que dio la anterior no cuenta
    const sirve = g && g.huella === r.prueba!.huella && ['cumple', 'falla', 'persona'].includes(g.estado)
    const vieja = !!sirve && g.version !== (ahora ??= version(dir))
    const resultado: ResultadoMiRegla = no ? { ...persona(no), cuando: null } : sirve ? { estado: g.estado, detalle: String(g.detalle), cuando: String(g.cuando), ...(Array.isArray(g.lugares) ? { lugares: g.lugares.map(String) } : {}), ...(vieja ? { vieja } : {}) } : { ...persona(d('sin_comprobar')), cuando: null }
    // un «cumple» de antes de un cambio no se cuenta como cumplido
    resumen[!r.activa ? 'apagadas' : vieja && resultado.estado === 'cumple' ? 'persona' : resultado.estado]++
    return { ...r, resultado }
  })
  return { app: id, tipo: q.tipo, reglas, resumen, comprobando: comprobando(raiz, id) }
}

/** Comprueba una (`regla`) o todas las que se pueden. */
export async function comprobarMias(raiz: string, id: string, dir: string, abierta: boolean, regla?: unknown): Promise<MisReglas> {
  const q = quienEs(raiz, id)
  const pedidas = regla === undefined ? reglasDe(raiz, q) : [unaRegla(raiz, q, regla)]
  const soltar = tomar(raiz, id)
  try {
    const lista = pedidas.filter((r) => !impedimento(r, abierta))
    let problema = ''
    let armada = ''
    if (lista.some((r) => r.prueba!.que.forma !== 'texto')) {
      try {
        sinEnlaces(dir)
        // sin encierro no se arma ni se enciende nada por una prueba que propuso una IA
        problema = puedeEncerrar() ? await compilar(dir) : d('sin_encierro')
        // las que usan la app encendida prueban esto, aunque alguien cambie el código mientras tanto
        armada = version(dir)
        // lo que se acaba de compilar también puede traer enlaces
        sinEnlaces(dir)
      } catch (e) {
        problema = e instanceof Error ? e.message : String(e)
      }
    }
    for (const r of lista) {
      const que = leerForma(r.prueba!.que)!
      const antes = que.forma === 'texto' || !armada ? version(dir) : armada
      const dio = problema && que.forma !== 'texto' ? persona(d('no_pude', { por: problema })) : await probar(dir, que).catch((e: unknown) => persona(d('no_pude', { por: e instanceof Error ? e.message : String(e) })))
      anotarResultado(raiz, id, r.id, { ...dio, detalle: dio.detalle.slice(0, 900), cuando: new Date().toISOString(), huella: r.prueba!.huella, version: antes })
    }
  } finally {
    soltar()
  }
  return verMias(raiz, id, dir, abierta)
}
