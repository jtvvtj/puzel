/**
 * Revisión de pantalla: abre la app como visita, como persona con cuenta y como administración, en celular, tablet y
 * computador, y mira lo que las reglas no ven: palabras partidas, textos encimados, fotos que no cargan, botones que no
 * hacen nada y páginas que se caen. Va aparte de las reglas, para no mezclar los números.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join, normalize, sep } from 'node:path'
import type { BrowserContextOptions, Page } from '@playwright/test'
import type { ClaseFalta, Falta } from '../partir/inventario'
import { nombreDePagina } from '../diagnostico'
import { t } from '../idioma'
import { App, type Cliente, esperar, Servicios } from './arnes'
import { conNavegador } from './generales'
import { sinEnlaces } from './codigo'

const ANCHOS = [['el celular', 375, 780], ['la tablet', 820, 1100], ['el computador', 1280, 800]] as const
const MAX_PAGINAS = 28
/** Un «dónde» guardado con el formato viejo («/ en la tablet», «/precios, /blog en el celular») dicho en simple. */
export function dondeEnSimple(donde: string): string {
  const m = /^(\/[^\s,]*(?:, \/[^\s,]*)*)(?: en (.+))?$/.exec(donde.trim())
  if (!m) return donde
  const nombres = m[1]!.split(', ').map(nombreDePagina)
  const texto = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} ${t('comprobar-generales.pantalla.y')} ${nombres.at(-1)}` : nombres[0]!
  return (m[2] ? `${texto}, ${t('comprobar-generales.pantalla.en_lugar', { lugar: m[2] })}` : texto).replace(/^./, (c) => c.toUpperCase())
}
const LUGAR = (lugar: string) => (lugar === 'el celular' ? t('comprobar-generales.pantalla.lugar_celular') : lugar === 'la tablet' ? t('comprobar-generales.pantalla.lugar_tablet') : t('comprobar-generales.pantalla.lugar_computador'))

/** Lo que se vio mal: la clave de la frase (motor-barrido.mirar.<que>) y sus datos. */
type Visto = { que: string; datos?: Record<string, string | number> }
const CLASE_VISTO: Record<string, ClaseFalta> = { sin_imagen: 'no_se_ve', en_ingles_uno: 'idioma', en_ingles_varios: 'idioma' }
const decir = (vs: Visto[]) => [...new Map(vs.map((v) => [t(`motor-barrido.mirar.${v.que}`, v.datos?.texto === '' ? { texto: `«${t('motor-barrido.mirar.sin_nombre')}»` } : v.datos), CLASE_VISTO[v.que]] as const))]
/** Corre dentro de la página: no puede usar t(), así que devuelve qué vio y `decir` lo escribe para la persona. */
function mirar(): Visto[] {
  const out: Visto[] = []
  const corto = (t: string) => `«${t.replace(/\s+/g, ' ').trim().slice(0, 40)}»`
  const visible = (e: Element) => {
    // lo que está dentro de un <details> cerrado mide, pero no se ve
    if (!e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })) return false
    for (let x: Element | null = e; x; x = x.parentElement) {
      const s = getComputedStyle(x)
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.15 || x.getAttribute('aria-hidden') === 'true' || (s.clip !== 'auto' && s.position === 'absolute') || /inset\(50%/.test(s.clipPath)) return false
    }
    const r = e.getBoundingClientRect()
    return r.width > 1 && r.height > 1
  }
  const fijo = (e: Element) => {
    for (let x: Element | null = e; x; x = x.parentElement) if (/fixed|sticky/.test(getComputedStyle(x).position)) return true
    return false
  }
  const ancho = document.documentElement.scrollWidth
  if (ancho > innerWidth + 4) out.push({ que: 'se_sale', datos: { ancho, cabe: innerWidth } })
  const cajas: { t: string; r: DOMRect; e: Element }[] = []
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
    const e = n.parentElement
    if (!e || !n.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|OPTION|CODE|PRE)$/.test(e.tagName) || !visible(e)) continue
    const todo = document.createRange()
    todo.selectNodeContents(n)
    const r = todo.getBoundingClientRect()
    if (r.width > 1) cajas.push({ t: n.data, r, e })
    for (const m of n.data.matchAll(/\p{L}{4,}/gu)) {
      const g = document.createRange()
      g.setStart(n, m.index)
      g.setEnd(n, m.index + m[0].length)
      const rs = [...g.getClientRects()].filter((x) => x.width > 0.5)
      // dos alturas distintas = la palabra quedó en dos líneas
      if (rs.length > 1 && Math.max(...rs.map((x) => x.top)) - Math.min(...rs.map((x) => x.top)) > rs[0]!.height * 0.5 && !/auto/.test(getComputedStyle(e).hyphens)) out.push({ que: 'palabra_partida', datos: { texto: corto(m[0]) } })
    }
  }
  // una app en español con pedazos en inglés: pasa al traducir una que venía de afuera
  if (/^es/i.test(document.documentElement.lang)) {
    const solas = /^(?:any|piece|pieces|products?|items?|search|standard|confirmed|processing|shipped|delivered|pending|cancell?ed|paid|loading|submit|save|delete|edit|close|back|next|previous|sign (?:in|up|out)|log ?(?:in|out)|cart|bag|checkout|size|quantity|price|orders?|settings|home|about|contact|new|sold out|in stock|out of stock|add to (?:cart|bag)|read more|view all|free|yes|apply|reset|clear)$/i
    const raro = new Set<string>()
    // un título puede ir letra por letra (para moverlas): se lee entero
    for (const h of document.querySelectorAll('h1,h2,h3,p,[role=heading]')) {
      const junto = (h.textContent ?? '').replace(/[^\p{L}]+/gu, '').toLowerCase()
      if (/^(thankyou|thankyouforyour(order|purchase)|welcome(back)?|yourbag|yourcart|checkout|orderconfirmed|newarrivals|comingsoon|notfound|signin|signup|sale|shopnow)$/.test(junto) && visible(h)) raro.add(corto(h.textContent ?? ''))
    }
    for (const { t } of cajas) {
      const x = t.replace(/[\d·•:,.()–—/-]+/g, ' ').replace(/\s+/g, ' ').trim()
      const en = x.match(/\b(?:the|and|your|with|for|you|to|of|is|are|from|this|just|we|our|it|will|not|when|here|by|an|on|already|have|account|sign|save|keep|later|back|next|item|items|page|order|please|enter|choose|select|take|usual|size|ships|shipping|free|estimate|calculated|at)\b/gi)?.length ?? 0
      if (solas.test(x) || (en >= 2 && !/\b(?:el|la|los|las|de|que|y|tu|con|para|una|en|es|por|del)\b|[áéíóúñ¿¡]/i.test(x))) raro.add(corto(t))
    }
    if (raro.size) out.push({ que: raro.size === 1 ? 'en_ingles_uno' : 'en_ingles_varios', datos: { lista: [...raro].slice(0, 8).join(', ') } })
  }
  // textos uno encima de otro
  for (let i = 0; i < cajas.length && cajas.length < 900; i++)
    for (let j = i + 1; j < cajas.length; j++) {
      const [a, b] = [cajas[i]!, cajas[j]!]
      if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue
      const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
      const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
      if (x < 6 || y < 6 || x * y < 0.35 * Math.min(a.r.width * a.r.height, b.r.width * b.r.height)) continue
      if (fijo(a.e) || fijo(b.e)) continue
      const [cx, cy] = [Math.max(a.r.left, b.r.left) + x / 2, Math.max(a.r.top, b.r.top) + y / 2]
      const pila = document.elementsFromPoint(cx, cy)
      if (cy > 0 && cy < innerHeight && !(pila.includes(a.e) && pila.includes(b.e))) continue
      out.push({ que: 'encimados', datos: { a: corto(a.t), b: corto(b.t) } })
    }
  for (const e of document.querySelectorAll('h1,h2,h3,button,[role=button]')) if (visible(e) && e.scrollWidth > e.clientWidth + 4 && e.clientWidth > 0 && /hidden|clip/.test(getComputedStyle(e).overflowX) && getComputedStyle(e).textOverflow !== 'ellipsis' && (e.textContent ?? '').trim() && e.scrollWidth < e.clientWidth * 3) out.push({ que: 'cortado', datos: { texto: corto(e.textContent ?? '') } })
  for (const im of document.images) if (visible(im) && im.complete && !im.naturalWidth && im.src.startsWith(location.origin)) out.push({ que: 'sin_imagen', datos: { texto: im.alt || im.src.split('/').pop() ? corto(im.alt || im.src.split('/').pop()!) : '' } })
  // en React, lo que hace un botón está anotado en el propio elemento
  const props = (e: Element) => Object.entries(e).find(([k]) => k.startsWith('__reactProps$'))?.[1] as Record<string, unknown> | undefined
  for (const b of document.querySelectorAll('button,[role=button]')) {
    const p = props(b)
    if (!p || !visible(b) || (b as HTMLButtonElement).disabled || b.getAttribute('aria-disabled') === 'true') continue
    if (b.tagName === 'BUTTON' && (b as HTMLButtonElement).type === 'submit' && b.closest('form')) continue
    let hace = false
    for (let x: Element | null = b, k = 0; x && k < 5 && !hace; x = x.parentElement, k++) hace = Object.keys(props(x) ?? {}).some((q) => /^on(Click|Pointer|Mouse|Key|Touch|Submit|Change)/.test(q))
    if (!hace) out.push({ que: 'boton_nada', datos: { texto: b.getAttribute('aria-label') || b.textContent ? corto(b.getAttribute('aria-label') || b.textContent!) : '' } })
  }
  return out
}

export interface Revision { faltas: Falta[]; paginas: string[]; sinEjemplo: string[]; capturas: string[] }

/** `/:categoria/:id` calza con /poleras/3 */
const calza = (patron: string, ruta: string) => {
  const a = patron.split('/')
  const b = ruta.replace(/[?#].*$/, '').split('/')
  return (a.at(-1) === '*' ? b.length >= a.length : a.length === b.length) && a.every((s, i) => s === '*' || (s.startsWith(':') ? !!b[i] : s === b[i]))
}
/** La página a la que de verdad lleva: /help/tallas es «ayuda», aunque también calce con /:categoria/:id */
const cual = (ps: string[], r: string) => ps.filter((p) => calza(p, r)).sort((a, b) => (a.match(/[:*]/g)?.length ?? 0) - (b.match(/[:*]/g)?.length ?? 0) || b.length - a.length)[0]

/** Una página sin servidor: se entrega lo compilado, tal como lo haría cualquier alojamiento. */
async function servirCarpeta(raiz: string) {
  const tipos: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', woff2: 'font/woff2', json: 'application/json', ico: 'image/x-icon', mp4: 'video/mp4' }
  const s = createServer((req, res) => {
    try {
      const p = normalize(join(raiz, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)))
      const f = p.startsWith(raiz + sep) && existsSync(p) && statSync(p).isFile() ? p : join(raiz, 'index.html')
      res.writeHead(200, { 'content-type': tipos[f.split('.').pop()!] ?? 'application/octet-stream' }).end(readFileSync(f))
    } catch {
      res.writeHead(400).end()
    }
  })
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok))
  return { url: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, cerrar: () => (s.closeAllConnections(), s.close()) }
}

/** `fotos`: carpeta donde dejar una captura de la portada (para comparar versiones). */
export async function revisarPantalla(dir: string, o: { fotos?: string; paginas?: string[] } = {}): Promise<Revision> {
  sinEnlaces(dir)
  const serv = await new Servicios().abrir()
  const conServidor = existsSync(join(dir, 'servidor'))
  const app = new App(dir, serv, {})
  // lo escribió un asistente o viene de otra persona: siempre sin red
  app.aislada = true
  const quieta = conServidor ? null : await servirCarpeta(join(dir, 'dist'))
  if (quieta) app.url = quieta.url
  const faltas: Falta[] = []
  const capturas: string[] = []
  const vistas = new Map<string, string>()
  const patrones = o.paginas ?? []
  // «dónde» en simple («la portada (la página de inicio), en la tablet»), nunca la dirección técnica («/ en la tablet»)
  const rutasDe = new Map<Falta, { rutas: string[]; lugar: string }>()
  const dondeDe = (rutas: string[], lugar: string) => {
    const nombres = rutas.map(nombreDePagina)
    const texto = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} ${t('comprobar-generales.pantalla.y')} ${nombres.at(-1)}` : nombres[0]!
    return (lugar ? `${texto}, ${t('comprobar-generales.pantalla.en_lugar', { lugar })}` : texto).replace(/^./, (c) => c.toUpperCase())
  }
  const anota = (ruta: string, que: string, lugar = '', clase?: ClaseFalta) => {
    const ya = faltas.find((f) => f.que === que)
    if (!ya) {
      const f: Falta = { donde: dondeDe([ruta], lugar), que, ...(clase ? { clase } : {}) }
      rutasDe.set(f, { rutas: [ruta], lugar })
      return void faltas.push(f)
    }
    // el mismo problema en otra página: se nombra también, para que se arregle en todas de una vez
    const r = rutasDe.get(ya)
    if (r && !r.rutas.includes(ruta) && r.rutas.length < 4) {
      r.rutas.push(ruta)
      ya.donde = dondeDe(r.rutas, r.lugar)
    }
  }
  try {
    if (conServidor) await app.iniciar()
    const persona = conServidor ? await app.cuenta('Ana').catch(() => null) : null
    const admin = conServidor ? await app.admin().catch(() => null) : null
    // un nombre largo de verdad: ahí se parten los títulos
    await admin?.post('/api/admin/productos', { nombre: 'Chaqueta impermeabilizante universitaria', precio: 129990, stock: 4, categoria: 'Prueba' }).catch(() => null)
    // con una compra hecha se pueden mirar las páginas de pedidos
    const prod = await persona?.get('/api/productos').then((r) => r.j?.productos?.[0]?.id as number | undefined).catch(() => undefined)
    const pagos: [ruta: string, pagado: boolean][] = []
    if (persona && prod) {
      // uno queda sin pagar, uno pagado y uno rechazado: cada uno llega a una página distinta
      for (const estado of ['', 'aprobado', 'rechazado']) {
        await persona.post('/api/carrito/items', { productoId: prod, cantidad: 1 }).catch(() => null)
        await persona.post('/api/pedidos', { direccion: { nombre: 'Ana Soto', calle: 'Los Aromos 123', comuna: 'Ñuñoa', region: 'Metropolitana' } }).catch(() => null)
        const c = serv.cobros.at(-1)
        if (!estado || !c || c.estado !== 'pendiente') continue
        c.estado = estado as typeof c.estado
        const crudo = JSON.stringify({ id: `ev_${c.id}`, tipo: `pago.${estado}`, cobroId: c.id, pedidoId: c.pedidoId, monto: c.monto, creado: new Date().toISOString() })
        const r = await app.cliente().pedir('POST', '/api/pagos/aviso', undefined, { crudo, h: { 'x-firma': serv.firmar(crudo) } }).catch(() => null)
        if (r && r.s < 300) pagos.push([`/pago?pedido=${encodeURIComponent(c.pedidoId)}&estado=${estado === 'aprobado' ? 'pagado' : estado}`, estado === 'aprobado'])
      }
    }
    await conNavegador(app, async (nav) => {
      const galletas = (c: Cliente | null) => [...(c?.cookies ?? [])].map(([name, value]) => ({ name, value, url: app.url }))
      const comoDe = (como: string) => (como === 'administración' ? t('comprobar-generales.pantalla.como_administracion') : como === 'persona' ? t('comprobar-generales.pantalla.como_persona') : t('comprobar-generales.pantalla.como_visita'))
      const quien: [string, Cliente | null][] = [['visita', null], ...(persona ? [['persona', persona] as [string, Cliente]] : []), ...(admin ? [['administración', admin] as [string, Cliente]] : [])]
      // el navegador sí tiene red: solo puede hablar con la app, ni con internet ni con otros programas de este computador
      const contexto = async (o: BrowserContextOptions, c: Cliente | null) => {
        const ctx = await nav.newContext({ ...o, serviceWorkers: 'block', proxy: { server: 'http://127.0.0.1:9', bypass: new URL(app.url).host } })
        await ctx.route('**/*', (r) => (new URL(r.request().url()).origin === app.url || /^(data|blob):/.test(r.request().url()) ? r.fallback() : r.abort()))
        await ctx.routeWebSocket(/.*/, (w) => (new URL(w.url()).host === new URL(app.url).host ? void w.connectToServer() : void w.close()))
        await ctx.addCookies(galletas(c))
        return ctx
      }
      const abrir = async (p: Page, ruta: string, como: string, mira: boolean, lugar: string) => {
        const errores: string[] = []
        const alError = (e: Error) => errores.push(e.message)
        const alDecir = (m: { type: () => string; text: () => string }) => {
          if (m.type() === 'error' && !/Failed to load resource|favicon|net::|Content.Security.Policy/i.test(m.text())) errores.push(m.text())
        }
        p.on('pageerror', alError).on('console', alDecir)
        try {
          const u = new URL(app.url + ruta)
          if (u.origin !== app.url) return []
          await p.goto(u.href, { waitUntil: 'load', timeout: 20_000 })
          await p.waitForLoadState('networkidle', { timeout: 2500 }).catch(() => {})
          await p.evaluate(() => document.fonts.ready.then(() => {}))
          await esperar(250)
          const texto = await p.evaluate(() => document.body.innerText)
          // una página de administración que no deja entrar a otra persona está bien
          if (como !== 'administración' && /\/(admin|dashboard|backoffice|panel)\b/.test(ruta)) errores.length = 0
          const falta = errores.map((e) => /Falta conectar ([\w.]+)/.exec(e)?.[1]).find(Boolean)
          if (falta) anota(ruta, t('comprobar-generales.pantalla.se_cae_falta_conectar', { que: falta }), '', 'conectar')
          else if (errores.length) anota(ruta, t('comprobar-generales.pantalla.da_un_error', { como: comoDe(como), error: errores[0]!.replace(/\s+/g, ' ').slice(0, 260) }))
          if (/Esta parte no cargó/.test(texto)) anota(ruta, t('comprobar-generales.pantalla.una_parte_no_carga', { como: comoDe(como) }), '', 'no_se_ve')
          if (texto.trim().length < 2) anota(ruta, t('comprobar-generales.pantalla.queda_en_blanco', { como: comoDe(como) }), '', 'no_se_ve')
          const enlaces = await p.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => (a as HTMLAnchorElement).href).filter((h) => h.startsWith(location.origin)).map((h) => h.slice(location.origin.length)))
          if (mira) {
            let v = await p.evaluate(mirar).then(decir)
            if (v.length) {
              // algo que se estaba moviendo no es un problema: tiene que seguir así un momento después
              await esperar(900)
              const otra = decir(await p.evaluate(mirar))
              v = v.filter(([q]) => otra.some(([o]) => o === q))
            }
            for (const [q, clase] of v) anota(ruta, q, lugar ? LUGAR(lugar) : '', clase)
          }
          return enlaces
        } catch (e) {
          anota(ruta, t('comprobar-generales.pantalla.no_abre', { como: comoDe(como), error: (e as Error).message.split('\n')[0]!.slice(0, 160) }), '', 'no_se_ve')
          return []
        } finally {
          p.off('pageerror', alError).off('console', alDecir)
        }
      }
      // 1. recorrer: cada página de la original, con un ejemplo real sacado de sus propios enlaces
      const cola = ['/', ...patrones.filter((p) => !/[:*]/.test(p) && p !== '/')]
      const hechas = new Set<string>()
      for (const [como, c] of quien) {
        const ctx = await contexto({ viewport: { width: 1280, height: 800 } }, c)
        const p = await ctx.newPage()
        for (let i = 0; i < cola.length && i < MAX_PAGINAS * 2; i++) {
          const ruta = cola[i]!
          if (hechas.has(`${como} ${ruta}`)) continue
          hechas.add(`${como} ${ruta}`)
          const es = await abrir(p, ruta, como, false, '')
          if (!vistas.has(ruta)) vistas.set(ruta, como)
          for (const h of es) {
            const limpio = h.replace(/#.*$/, '')
            if (cola.includes(limpio) || /^\/api\//.test(limpio)) continue
            const patron = cual(patrones, limpio)
            // de cada página con parámetros bastan dos ejemplos
            if (patron ? cola.filter((r) => cual(patrones, r) === patron).length < 2 : !patrones.length && cola.length < MAX_PAGINAS) cola.push(limpio)
          }
        }
        await ctx.close()
      }
      // después de pagar: la página tiene que decir lo que pasó, no dejar a la persona esperando
      if (persona && pagos.length) {
        const ctx = await contexto({ viewport: { width: 1280, height: 800 } }, persona)
        const p = await ctx.newPage()
        for (const [ruta, pagado] of pagos) {
          await abrir(p, ruta, 'persona', false, '')
          await esperar(1500)
          const texto = await p.evaluate(() => `${document.body.innerText} ${document.body.textContent}`)
          if (pagado ? !/gracias|recibimos|pago (realizado|aprobado|confirmado)|compra (lista|realizada)/i.test(texto) : !/no se hizo|rechazad|no pudimos|no se pudo|intent(a|ar) de nuevo|no te cobramos/i.test(texto)) anota(ruta.split('?')[0]!, pagado ? t('comprobar-generales.pantalla.pago_no_confirmado') : t('comprobar-generales.pantalla.pago_rechazado_sin_aviso'))
          vistas.set(ruta, 'persona')
        }
        await ctx.close()
      }
      // 2. mirar cada una en tres tamaños
      const porVer = [...vistas].sort(([a], [b]) => Number(b.startsWith('/pago?')) - Number(a.startsWith('/pago?'))).slice(0, MAX_PAGINAS)
      await Promise.all(ANCHOS.map(async ([lugar, width, height]) => {
        for (const [como, c] of quien) {
          const suyas = porVer.filter(([, q]) => q === como).map(([r]) => r)
          if (!suyas.length) continue
          const ctx = await contexto({ viewport: { width, height }, ...(width < 500 ? { isMobile: true, hasTouch: true } : {}) }, c)
          const p = await ctx.newPage()
          for (const r of suyas) {
            await abrir(p, r, como, true, lugar)
            if (o.fotos && r === '/' && lugar !== 'la tablet') {
              const f = join(o.fotos, lugar === 'el celular' ? 'celular.png' : 'computador.png')
              await p.screenshot({ path: f })
              capturas.push(f)
            }
          }
          await ctx.close()
        }
      }))
    })
  } finally {
    quieta?.cerrar()
    await app.cerrar().catch(() => {})
    serv.cerrar()
  }
  const sinEjemplo = patrones.filter((p) => ![...vistas.keys()].some((r) => cual(patrones, r) === p))
  return { faltas, paginas: [...vistas.keys()], sinEjemplo, capturas: capturas.filter((f) => existsSync(f)) }
}
