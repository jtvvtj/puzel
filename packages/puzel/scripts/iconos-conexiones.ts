/**
 * Íconos de la Tienda y de «Conectar»: para cada conexión activa y cada servicio de «Conectar» (data/infra/mcp.yml; si
 * está en los dos, comparten id e ícono) baja el ícono que la propia empresa publica en su sitio
 * (el de la pestaña del navegador: <link rel="icon">, apple-touch-icon, el del manifest o /favicon.ico), elige el más
 * grande y lo guarda como PNG cuadrado de 64×64 en data/conexiones/iconos/<id>.png. Anota de dónde salió cada uno en
 * data/conexiones/iconos/fuentes.json. Los sitios oficiales están en data/conexiones/iconos/sitios.yml.
 *
 * No corre en el CI (usa la red). Uso, desde packages/puzel:
 *   npx tsx scripts/iconos-conexiones.ts            solo las que todavía no tienen ícono
 *   npx tsx scripts/iconos-conexiones.ts --rehacer  todas de nuevo
 *   npx tsx scripts/iconos-conexiones.ts --solo stripe,flow
 *
 * Reglas: solo https; las redirecciones de la página solo pueden quedarse en los dominios de su línea en sitios.yml;
 * tope de tamaño y de tiempo; los SVG nunca se guardan crudos (se dibujan a PNG sin <script> ni <image>). Las que tienen
 * logo oficial con permiso (data/infra/logos) no se bajan: la pantalla usa ese. Si un sitio bloquea pedidos simples, se
 * abre con el Chromium de Playwright ya instalado.
 */
import { createHash } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { existsSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp, { type SharpOptions } from 'sharp'
import { parse } from 'yaml'
import { cargarConexiones } from '../src/conexiones'
import { loadInfraData } from '../src/infra'
import { PUZEL_ROOT } from '../src/paths'

const DIR = join(PUZEL_ROOT, 'data', 'conexiones', 'iconos')
const LOGOS = join(PUZEL_ROOT, 'data', 'infra', 'logos')
const FUENTES = join(DIR, 'fuentes.json')
const LADO = 64
const MAX_HTML = 3 * 1024 * 1024
const MAX_ICONO = 1024 * 1024
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'

export interface Fuente { sitio: string; icono: string; fecha: string; via: 'pedido' | 'navegador'; tono: Tono; lado: number; dudoso?: string }
export type Tono = 'oscuro' | 'claro' | null
interface Registro { revisado: string; nota: string; iconos: Record<string, Fuente>; oficiales: Record<string, string>; sin_icono: Record<string, string> }

/** Dominio «de la empresa» (sin subdominios): stripe.com, mercadopago.com.ar, gov.br. */
export function base(host: string): string {
  const p = host.toLowerCase().replace(/\.$/, '').split('.')
  if (p.length <= 2) return p.join('.')
  const sl = p[p.length - 2] ?? ''
  const corto = (p[p.length - 1] ?? '').length === 2 && /^(com|co|gob|gov|org|net|ac|go|or|ne|gub|edu|mil|biz|nic)$/.test(sl)
  return p.slice(corto ? -3 : -2).join('.')
}

/** Lo que el HTML declara como ícono (no «mask-icon»: es una silueta de un color para Safari). */
export function iconosDelHtml(html: string, url: string): { url: string; lado: number; manifest?: boolean }[] {
  const raiz = /<base\s[^>]*href\s*=\s*["']([^"']+)["']/i.exec(html)?.[1]
  const desde = raiz ? new URL(raiz, url).href : url
  const out: { url: string; lado: number; manifest?: boolean }[] = []
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0]
    const at = (n: string) => new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(1).find((x) => x !== undefined)
    const rel = (at('rel') ?? '').toLowerCase().split(/\s+/)
    const href = at('href')
    if (!href || href.startsWith('data:')) continue
    let abs: string
    try { abs = new URL(href.replace(/&amp;/g, '&'), desde).href } catch { continue }
    if (rel.includes('manifest')) { out.push({ url: abs, lado: 0, manifest: true }); continue }
    if (rel.includes('mask-icon') || !rel.some((r) => r === 'icon' || r.startsWith('apple-touch-icon'))) continue
    const s = (at('sizes') ?? '').toLowerCase()
    const lado = s === 'any' || /\.svg(\?|$)/i.test(abs) || /svg/i.test(at('type') ?? '') ? 512 : Math.max(0, ...[...s.matchAll(/(\d+)x\d+/g)].map((x) => Number(x[1]))) || (rel.some((r) => r.startsWith('apple-touch-icon')) ? 180 : 32)
    out.push({ url: abs, lado })
  }
  return out
}

/** Íconos genéricos de plataformas (no son de la empresa). */
const GENERICO = /wp-includes\/images\/w-logo|\/cdn-cgi\/|static\.parastorage\.com.*favicon|wix\.com\/favicon|squarespace\.com\/universal\/default-favicon|gitbook\.(io|com).*favicon|readme\.(io|com).*favicon|webflow\.com\/img\/favicon|document360\.io|shopify\.com\/s\/files\/applications\/default/i

/** Huellas (sha1 del PNG de 64×64 ya normalizado) de íconos por defecto que no son de la empresa: el documento de IIS, la
 *  «W» de WordPress, el libro de un centro de ayuda y el de una plataforma de documentación. */
const HUELLAS_GENERICAS = new Set(['e73e5bdf3fe284399110b88ebab7a4ab6bc576a6', 'd55d122ddec0521eb5ec9246ee2fb6baead632a1', '4c1bf6f2f0ac301c401feec30d162778ccaeb4d7', 'f3934fc7587a628f6675df5a80dcca66cae79f3b', '372e4c7ce1f0a9385636b9f37d671e9cad13eb36'])
const huella = (b: Buffer) => createHash('sha1').update(b).digest('hex')

const ES_IMAGEN = /\.(ico|png|svg|webp)(\?.*)?$/i

const tipoDe = (b: Buffer): string => {
  if (b.length < 8) return '?'
  if (b[0] === 0x89 && b[1] === 0x50) return 'png'
  if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return 'ico'
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg'
  if (b.subarray(0, 3).toString() === 'GIF') return 'gif'
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'webp'
  if (b.subarray(0, 2).toString() === 'BM') return 'bmp'
  if (b.subarray(4, 12).toString().includes('ftyp')) return 'avif'
  const txt = b.subarray(0, 2048).toString('utf8').trimStart().toLowerCase()
  if (txt.startsWith('<svg') || (txt.startsWith('<?xml') && txt.includes('<svg')) || (txt.startsWith('<!--') && txt.includes('<svg'))) return 'svg'
  return '?'
}

/** SVG sin lo que podría correr o leer cosas: scripts, <image>, <foreignObject>, manejadores on*, enlaces externos. */
export function svgSeguro(b: Buffer): Buffer {
  const s = b.toString('utf8')
    .replace(/<script[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<(image|foreignObject|use)\b[\s\S]*?(\/>|<\/\1\s*>)/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/<!ENTITY[^>]*>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<style[\s\S]*?<\/style\s*>/gi, '')
    .replace(/<xi:include\b[\s\S]*?(\/>|<\/xi:include\s*>)/gi, '')
    .replace(/\s(xlink:)?href\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/url\(\s*['"]?(?!#)[^)]*\)/gi, 'none')
  return Buffer.from(s)
}

/** El cuadro más grande de un .ico cuando viene en PNG (los BMP los dibuja el navegador). */
function pngDeIco(b: Buffer): { png: Buffer | null; lado: number } {
  const n = b.readUInt16LE(4)
  let mejor: { png: Buffer | null; lado: number } = { png: null, lado: 0 }
  for (let i = 0; i < n && 6 + i * 16 + 16 <= b.length; i++) {
    const e = 6 + i * 16
    const lado = b[e] || 256
    const tam = b.readUInt32LE(e + 8)
    const off = b.readUInt32LE(e + 12)
    const datos = b.subarray(off, off + tam)
    if (lado > mejor.lado) mejor = { png: tipoDe(datos) === 'png' ? datos : null, lado }
  }
  return mejor
}

type Navegador = { dibujar: (b: Buffer, mime: string) => Promise<Buffer | null> } | null
/** Cualquier formato → PNG 64×64 (y el lado original). */
async function normalizar(b: Buffer, nav: () => Promise<Navegador>): Promise<{ png: Buffer; lado: number } | null> {
  const tipo = tipoDe(b)
  let fuente: Buffer | null = null
  let lado = 0
  let opts: SharpOptions = {}
  if (tipo === 'svg') { fuente = svgSeguro(b); lado = 512; opts = { density: 400 } }
  else if (tipo === 'ico') {
    const x = pngDeIco(b)
    lado = x.lado
    fuente = x.png ?? (await (await nav())?.dibujar(b, 'image/x-icon')) ?? null
  } else if (tipo === 'bmp') fuente = (await (await nav())?.dibujar(b, 'image/bmp')) ?? null
  else if (tipo !== '?') fuente = b
  if (!fuente) return null
  try {
    const img = sharp(fuente, { ...opts, animated: false, limitInputPixels: 4096 * 4096 })
    const meta = await img.metadata()
    if (tipo !== 'svg') lado = Math.max(lado, Math.min(meta.width ?? 0, meta.height ?? 0))
    const png = await img.resize(LADO, LADO, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: 'lanczos3' }).png({ palette: true, quality: 92, effort: 10, compressionLevel: 9 }).toBuffer()
    return { png, lado }
  } catch {
    return null
  }
}

const lineal = (c: number) => (c <= 10 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)

/** ¿Se ve algo? y si es oscuro o claro con fondo transparente (para ponerle un fondo según el tema). */
export async function revisar(png: Buffer): Promise<{ ok: boolean; motivo?: string; tono: Tono }> {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let opacos = 0
  let lum = 0
  let lum2 = 0
  let oscuros = 0
  const px = info.width * info.height
  for (let i = 0; i < data.length; i += 4) {
    if ((data[i + 3] ?? 0) < 40) continue
    opacos++
    const l = (0.2126 * (data[i] ?? 0) + 0.7152 * (data[i + 1] ?? 0) + 0.0722 * (data[i + 2] ?? 0)) / 255
    lum += l
    lum2 += l * l
    // luminancia relativa (lineal): bajo 0,076 casi no contrasta con el fondo del tema oscuro (menos de 2:1)
    const y = 0.2126 * lineal(data[i] ?? 0) + 0.7152 * lineal(data[i + 1] ?? 0) + 0.0722 * lineal(data[i + 2] ?? 0)
    if (y < 0.076) oscuros++
  }
  if (opacos / px < 0.04) return { ok: false, motivo: 'vacío o casi transparente', tono: null }
  const media = lum / opacos
  const desv = Math.sqrt(Math.max(0, lum2 / opacos - media * media))
  if (desv < 0.01 && opacos / px > 0.97) return { ok: false, motivo: 'un cuadro de un solo color', tono: null }
  const transparente = 1 - opacos / px > 0.25
  if (!transparente) return { ok: true, tono: null }
  // también cuenta qué parte del dibujo no se lee sobre fondo oscuro: letras oscuras con un detalle de color (FedEx, PayPal)
  return { ok: true, tono: media < 0.35 || oscuros / opacos >= 0.3 ? 'oscuro' : media > 0.82 ? 'claro' : null }
}

/** Solo hosts que resuelven a direcciones públicas: nada de la red local, loopback ni enlace local.
 *  Queda un margen teórico de DNS rebinding (se resuelve dos veces); aceptable en un script que se corre a mano
 *  con una lista fija de sitios de empresas (data/conexiones/iconos/sitios.yml). */
async function esPublica(host: string): Promise<boolean> {
  try {
    const ips = await lookup(host.replace(/^\[|\]$/g, ''), { all: true })
    return ips.length > 0 && ips.every(({ address: a }) => {
      if (isIP(a) === 4) {
        const [x, y] = a.split('.').map(Number) as [number, number]
        return !(x === 10 || x === 127 || x === 0 || (x === 169 && y === 254) || (x === 172 && y >= 16 && y <= 31) || (x === 192 && y === 168) || (x === 100 && y >= 64 && y <= 127) || x >= 224)
      }
      const v = a.toLowerCase()
      return !(v === '::1' || v === '::' || /^fe[89ab]/.test(v) || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('::ffff:') || v.startsWith('64:ff9b:') || v.startsWith('2002:') || v.startsWith('ff') || /^::[0-9.]+$/.test(v) || v.startsWith('2001:db8') || v.startsWith('100::'))
    })
  } catch {
    return false
  }
}

/** fetch con tope de tamaño y de tiempo; sigue redirecciones a mano y solo si `vale(url)` y el host es público. */
async function bajar(url: string, max: number, vale: (u: URL) => boolean, acepta = '*/*'): Promise<{ buf: Buffer; url: string; tipo: string } | null> {
  let u = new URL(url)
  for (let salto = 0; salto < 6; salto++) {
    if (u.protocol !== 'https:' || !vale(u) || !(await esPublica(u.hostname))) return null
    let r: Response
    try {
      r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { 'user-agent': UA, accept: acepta, 'accept-language': 'es,en;q=0.8' } })
    } catch {
      return null
    }
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
      u = new URL(r.headers.get('location')!, u)
      void r.body?.cancel()
      continue
    }
    if (!r.ok || !r.body) { void r.body?.cancel(); return null }
    if (Number(r.headers.get('content-length') ?? 0) > max) { void r.body.cancel(); return null }
    const partes: Uint8Array[] = []
    let total = 0
    for await (const p of r.body as unknown as AsyncIterable<Uint8Array>) {
      total += p.length
      if (total > max) return null
      partes.push(p)
    }
    return { buf: Buffer.concat(partes), url: u.href, tipo: r.headers.get('content-type') ?? '' }
  }
  return null
}

interface Candidato { url: string; lado: number; manifest?: boolean }
interface Elegido { png: Buffer; icono: string; lado: number; tono: Tono; sitio: string }

async function delManifest(c: Candidato, pedir: (u: string, max: number) => Promise<Buffer | null>): Promise<Candidato[]> {
  const b = await pedir(c.url, 512 * 1024)
  if (!b) return []
  try {
    const m = JSON.parse(b.toString('utf8')) as { icons?: { src?: string; sizes?: string; purpose?: string }[] }
    return (m.icons ?? []).filter((i) => i.src && !/monochrome/.test(i.purpose ?? '')).map((i) => ({ url: new URL(i.src!, c.url).href, lado: Math.max(0, ...[...(i.sizes ?? '').matchAll(/(\d+)x\d+/g)].map((x) => Number(x[1]))) || 192 }))
  } catch {
    return []
  }
}

/** De los candidatos, el más grande que se vea bien. */
async function elegir(cands: Candidato[], sitio: string, pedir: (u: string, max: number) => Promise<Buffer | null>, nav: () => Promise<Navegador>): Promise<Elegido | null> {
  const lista: Candidato[] = []
  for (const c of cands) {
    if (c.manifest) lista.push(...(await delManifest(c, pedir)))
    else lista.push(c)
  }
  const vistos = new Set<string>()
  const unicos = lista.filter((c) => !vistos.has(c.url) && vistos.add(c.url) && !GENERICO.test(c.url) && c.url.startsWith('https://'))
  // primero los que dicen ser más grandes; se miran hasta 6 imágenes de verdad (muchos sitios declaran tamaños que no
  // existen y responden su página de inicio en vez de un 404: esos no cuentan), con un tope de 32 pedidos
  unicos.sort((a, b) => b.lado - a.lado)
  let mejor: Elegido | null = null
  let vistas = 0
  for (const c of unicos.slice(0, 32)) {
    if (vistas >= 6) break
    const b = await pedir(c.url, MAX_ICONO)
    if (!b || tipoDe(b) === '?') continue
    vistas++
    const n = await normalizar(b, nav)
    if (!n || HUELLAS_GENERICAS.has(huella(n.png))) continue
    const r = await revisar(n.png)
    if (!r.ok) continue
    if (!mejor || n.lado > mejor.lado) mejor = { png: n.png, icono: c.url, lado: n.lado, tono: r.tono, sitio }
    if (mejor.lado >= 180) break
  }
  return mejor
}

/** Las conexiones que ya tienen logo oficial con permiso (data/infra/logos): misma regla que la pantalla (LogoDe.tsx). */
export function logosOficiales(): string[] {
  return [...new Set(readdirSync(LOGOS).filter((f) => /\.(svg|png)$/.test(f)).map((f) => f.replace(/(-oscuro)?\.(svg|png)$/, '')))]
}
const sinTilde = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
export function oficialDe(nombre: string, ids = logosOficiales()): string | null {
  const n = sinTilde(nombre)
  return ids.find((id) => n === id.replace(/-/g, ' ') || n.startsWith(`${id.replace(/-/g, ' ')} `) || n === id) ?? null
}

/** Los íconos que se buscan en la raíz de un sitio aunque la página no los declare. */
const enLaRaiz = (u: string): Candidato[] => [{ url: new URL('/apple-touch-icon.png', u).href, lado: 180 }, { url: new URL('/favicon.ico', u).href, lado: 16 }]
/** Las de sitios.yml y, después, las páginas del catálogo (docs, fuentes) que son del mismo dominio de la empresa. */
export function conExtras(urls: string[], delCatalogo: (string | null)[]): string[] {
  const bases = new Set(urls.map((u) => base(new URL(u).hostname)))
  const extra = delCatalogo.filter((u): u is string => !!u && u.startsWith('https://') && !ES_IMAGEN.test(u) && bases.has(base(new URL(u).hostname))).map((u) => new URL('/', u).href)
  return [...new Set([...urls, ...extra])]
}

interface PorBuscar { id: string; nombre: string; docs: string | null; fuentes: string[] }
/** Lo que necesita ícono: las conexiones activas de la Tienda y los servicios de «Conectar» que no están en ella. */
export function porBuscar(): PorBuscar[] {
  const tienda = cargarConexiones().conexiones.filter((c) => c.estado === 'activo').map((c) => ({ id: c.id, nombre: c.nombre, docs: c.docs ?? null, fuentes: c.fuentes }))
  const ya = new Set(tienda.map((c) => c.id))
  const conectar = Object.entries(loadInfraData().mcp).filter(([id]) => !ya.has(id)).map(([id, m]) => ({ id, nombre: m.nombre, docs: null, fuentes: m.fuente ? [m.fuente] : [] }))
  return [...tienda, ...conectar]
}

async function main() {
  const args = process.argv.slice(2)
  const rehacer = args.includes('--rehacer')
  const solo = args.includes('--solo') ? new Set((args[args.indexOf('--solo') + 1] ?? '').split(',')) : null
  // una línea con un texto en vez de una lista: se revisó a mano y el sitio no da un ícono usable (queda en iniciales)
  const sitios = parse(readFileSync(join(DIR, 'sitios.yml'), 'utf8')) as Record<string, string[] | string>
  const activas = porBuscar()
  const reg: Registro = existsSync(FUENTES) ? JSON.parse(readFileSync(FUENTES, 'utf8')) : { revisado: '', nota: '', iconos: {}, oficiales: {}, sin_icono: {} }
  reg.nota = 'Ícono público de cada sitio (el de la pestaña del navegador), solo para identificar el servicio en la Tienda y en Conectar. Si una empresa pide quitarlo: borrar su <id>.png y su línea aquí (docs/permisos-logos.md).'
  reg.oficiales = {}
  const hoy = new Date().toISOString().slice(0, 10)
  const ids = logosOficiales()

  let browser: import('@playwright/test').Browser | null = null
  let dibujante: Navegador = null
  const nav = async (): Promise<Navegador> => {
    if (dibujante) return dibujante
    const { chromium } = await import('@playwright/test')
    browser ??= await chromium.launch({ headless: true })
    const page = await (await browser.newContext()).newPage()
    dibujante = {
      dibujar: async (b, mime) => {
        const d = await page.evaluate(async ([b64, m]) => {
          try {
            const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
            const bmp = await createImageBitmap(new Blob([bin], { type: m }))
            const cv = document.createElement('canvas')
            cv.width = bmp.width
            cv.height = bmp.height
            cv.getContext('2d')!.drawImage(bmp, 0, 0)
            return cv.toDataURL('image/png')
          } catch { return null }
        }, [b.toString('base64'), mime] as const)
        return d ? Buffer.from(d.split(',')[1] ?? '', 'base64') : null
      },
    }
    return dibujante
  }

  const pendientes = activas.filter((c) => {
    if (solo && !solo.has(c.id)) return false
    const of = oficialDe(c.nombre, ids)
    if (of) { reg.oficiales[c.id] = of; return false }
    return rehacer || solo || !existsSync(join(DIR, `${c.id}.png`))
  })
  for (const c of activas) { const of = oficialDe(c.nombre, ids); if (of) reg.oficiales[c.id] = of }
  console.log(`${pendientes.length} por buscar (${Object.keys(reg.oficiales).length} con logo oficial)`)

  const fallaron: string[] = []
  const guardar = (id: string, e: Elegido, via: Fuente['via']) => {
    const tmp = join(DIR, `.${id}.png.tmp`)
    writeFileSync(tmp, e.png)
    renameSync(tmp, join(DIR, `${id}.png`))
    reg.iconos[id] = { sitio: e.sitio, icono: e.icono, fecha: hoy, via, tono: e.tono, lado: e.lado }
    delete reg.sin_icono[id]
  }

  // 1) pedido simple
  const cola = [...pendientes]
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let c = cola.shift(); c; c = cola.shift()) {
      const linea = sitios[c.id]
      if (typeof linea === 'string') {
        if (existsSync(join(DIR, `${c.id}.png`))) unlinkSync(join(DIR, `${c.id}.png`))
        delete reg.iconos[c.id]
        reg.sin_icono[c.id] = linea
        console.log(`sin  ${c.id}  (${linea})`)
        continue
      }
      const urls = conExtras(linea ?? [], [c.docs, ...c.fuentes])
      if (!urls.length) { reg.sin_icono[c.id] = 'sin sitio en sitios.yml'; fallaron.push(c.id); continue }
      const bases = new Set(urls.map((u) => base(new URL(u).hostname)))
      const pedir = async (u: string, max: number) => (await bajar(u, max, () => true))?.buf ?? null
      let hecho = false
      for (const u of urls) {
        // una línea que ya es la imagen (p. ej. el ícono de un producto de Google en su propio servidor)
        if (ES_IMAGEN.test(u)) {
          const e = await elegir([{ url: u, lado: 64 }], u, pedir, nav)
          if (e) { guardar(c.id, e, 'pedido'); hecho = true; console.log(`ok   ${c.id}  ${e.lado}px  ${e.icono}`); break }
          continue
        }
        const pag = await bajar(u, MAX_HTML, (x) => bases.has(base(x.hostname)), 'text/html,*/*;q=0.8')
        const cands: Candidato[] = []
        const final = pag?.url ?? u
        if (pag && /html/i.test(pag.tipo)) cands.push(...iconosDelHtml(pag.buf.toString('utf8'), final))
        // aunque la página no abra (muchas bloquean pedidos simples), los íconos de la raíz suelen estar
        cands.push(...enLaRaiz(final))
        const e = await elegir(cands, u, pedir, nav)
        if (e) { guardar(c.id, e, 'pedido'); hecho = true; console.log(`ok   ${c.id}  ${e.lado}px  ${e.icono}`); break }
      }
      if (!hecho) fallaron.push(c.id)
    }
  }))

  // 2) los que no resultaron: con el navegador (muchos sitios bloquean pedidos simples)
  if (fallaron.length) {
    const { chromium } = await import('@playwright/test')
    browser ??= await chromium.launch({ headless: true })
    const ctx = await browser.newContext({ userAgent: UA, locale: 'es-CL' })
    const cola2 = [...fallaron]
    await Promise.all(Array.from({ length: 4 }, async () => {
      const page = await ctx.newPage()
      const aparte = await ctx.newPage()
      // cada pedido se revisa ANTES de salir (Playwright no avisa de las redirecciones: esas se revisan al llegar)
      await aparte.route('**/*', async (r) => {
        const u = new URL(r.request().url())
        if (u.protocol === 'https:' && (await esPublica(u.hostname))) await r.continue()
        else await r.abort()
      })
      await page.route('**/*', async (r) => {
        const u = new URL(r.request().url())
        if (!['media', 'font', 'image', 'stylesheet'].includes(r.request().resourceType()) && u.protocol === 'https:' && (await esPublica(u.hostname))) await r.continue()
        else await r.abort()
      })
      for (let id = cola2.shift(); id; id = cola2.shift()) {
        const con = activas.find((x) => x.id === id)!
        const linea = sitios[id]
        const urls = conExtras(Array.isArray(linea) ? linea : [], [con.docs, ...con.fuentes])
        const bases = new Set(urls.map((u) => base(new URL(u).hostname)))
        // los íconos se abren en otra pestaña del mismo navegador (un pedido aparte suele recibir el mismo bloqueo)
        const pedir = async (u: string, max: number) => {
          if (!u.startsWith('https://') || !(await esPublica(new URL(u).hostname))) return null
          try {
            const r = await aparte.goto(u, { timeout: 15000 })
            if (!r?.ok() || !r.url().startsWith('https://') || !(await esPublica(new URL(r.url()).hostname))) return null
            const b = await r.body()
            return b.length > max ? null : b
          } catch { return null }
        }
        let hecho = false
        for (const u of urls.filter((x) => !ES_IMAGEN.test(x))) {
          try {
            await page.goto(u, { waitUntil: 'domcontentloaded', timeout: 30000 })
            for (let i = 0; i < 10 && /just a moment|un momento|attention required/i.test(await page.title()); i++) await page.waitForTimeout(1000)
            const final = page.url()
            if (!final.startsWith('https://') || !bases.has(base(new URL(final).hostname))) continue
            const html = await page.content()
            const cands = [...iconosDelHtml(html, final), ...enLaRaiz(final)]
            const e = await elegir(cands, u, pedir, nav)
            if (e) { guardar(id, e, 'navegador'); hecho = true; console.log(`nav  ${id}  ${e.lado}px  ${e.icono}`); break }
          } catch { /* sigue con la próxima */ }
        }
        if (!hecho) { reg.sin_icono[id] = 'no se pudo bajar un ícono que se vea bien'; console.log(`sin  ${id}`) }
      }
      await page.close()
      await aparte.close()
    }))
  }
  await browser?.close()

  // 3) dudosos: el mismo ícono en varias conexiones (a veces es legítimo, como Interac; a veces es el genérico de una plataforma)
  const porHuella = new Map<string, string[]>()
  for (const id of Object.keys(reg.iconos)) {
    const f = join(DIR, `${id}.png`)
    if (!existsSync(f) || !activas.some((c) => c.id === id)) { delete reg.iconos[id]; continue }
    const h = huella(readFileSync(f))
    porHuella.set(h, [...(porHuella.get(h) ?? []), id])
  }
  for (const grupo of porHuella.values()) {
    for (const id of grupo) {
      const x = reg.iconos[id]
      if (!x) continue
      if (grupo.length > 1) x.dudoso = `igual al de ${grupo.filter((y) => y !== id).join(', ')}`
      else delete x.dudoso
    }
  }
  // los que ya no están en el catálogo ni en «Conectar»
  for (const f of readdirSync(DIR).filter((x) => x.endsWith('.png'))) if (!activas.some((c) => `${c.id}.png` === f)) unlinkSync(join(DIR, f))
  reg.revisado = hoy
  const orden = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(FUENTES, `${JSON.stringify({ ...reg, iconos: orden(reg.iconos), oficiales: orden(reg.oficiales), sin_icono: orden(reg.sin_icono) }, null, 1)}\n`)
  const peso = readdirSync(DIR).filter((x) => x.endsWith('.png')).reduce((s, f) => s + readFileSync(join(DIR, f)).length, 0)
  console.log(`listo: ${Object.keys(reg.iconos).length} íconos, ${Object.keys(reg.oficiales).length} oficiales, ${Object.keys(reg.sin_icono).length} sin ícono, ${(peso / 1024).toFixed(0)} KB`)
}

if (import.meta.url === `file://${process.argv[1]}`) void main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1) })
