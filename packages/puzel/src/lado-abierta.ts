/**
 * «Así va quedando» en una carpeta tuya (una que abriste, no una que hizo Puzel). Puzel solo sabe encender apps web con
 * Vite o Next; para lo demás deja escrito un pedido para la IA del chat (que pide permiso por cada comando y corre
 * encerrada) y muestra lo que salga: la última imagen que quedó en la carpeta o la dirección local que anunció la IA.
 *
 * Solo lee: nunca enciende nada ni sigue enlaces.
 */
import { lstatSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'
import { arranqueDe } from './perfiles/arranque'

export interface LadoAbierta {
  /** web: Puzel la sabe encender · otra: la puede encender la IA contigo · nada: no hay nada que encender */
  tipo: 'web' | 'otra' | 'nada'
  leeme: string | null
  /** el mensaje para el chat (no se envía solo) */
  pedido: string
  imagen: { ruta: string; cuando: string; src: string } | null
  direccion: string | null
}

const LEEME = /^(leeme|readme|léeme)(\.(md|txt|rst|markdown))?$/i
/** lo que no es algo que se encienda */
const SOLO_TEXTO = /^(leeme|readme|léeme|license|licence|licencia|copying|notice|changelog|authors|contributing|code_of_conduct|security)(\.[\w.]+)?$|\.(md|txt|rst|markdown|pdf|docx?)$|^\.(git|gitignore|gitattributes|editorconfig|DS_Store)$/i
const SALTAR = /^(node_modules|\.git|\.puzel|\.puzel-venv|\.venv|venv|target|\.next|\.turbo|\.cache|__pycache__)$/
const FOTO = /\.(png|jpe?g|ppm)$/i
const TOPE_FOTO = 12_000_000

/** Lo que hay arriba, sin enlaces. */
function arriba(dir: string): { archivos: string[]; carpetas: string[] } {
  const archivos: string[] = []
  const carpetas: string[] = []
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isSymbolicLink()) continue
    if (e.isFile()) archivos.push(e.name)
    else if (e.isDirectory()) carpetas.push(e.name)
  }
  return { archivos, carpetas }
}

function esWeb(dir: string): boolean {
  try {
    const p = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
    const d = { ...p.dependencies, ...p.devDependencies }
    return !!(d.vite || d.next)
  } catch {
    return false
  }
}

/** La imagen más nueva de la carpeta (hasta 4 niveles), si cambió después de abrirla en Puzel. */
function ultimaFoto(dir: string, desde: number): { ruta: string; cuando: number } | null {
  let mejor: { ruta: string; cuando: number } | null = null
  const pila: [string, number][] = [['', 0]]
  let vistos = 0
  while (pila.length && vistos < 20_000) {
    const [rel, nivel] = pila.pop()!
    let es
    try {
      es = readdirSync(rel ? join(dir, rel) : dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const e of es) {
      vistos++
      const r = rel ? `${rel}/${e.name}` : e.name
      if (e.isSymbolicLink()) continue
      if (e.isDirectory()) {
        if (nivel < 4 && !SALTAR.test(e.name)) pila.push([r, nivel + 1])
      } else if (e.isFile() && FOTO.test(e.name)) {
        const s = statSync(join(dir, r))
        if (s.mtimeMs > desde && s.size <= TOPE_FOTO && (!mejor || s.mtimeMs > mejor.cuando)) mejor = { ruta: r, cuando: s.mtimeMs }
      }
    }
  }
  return mejor
}

// ---------------------------------------------------------------- PPM → PNG (los programas de gráficos en C la dejan así)
const trozo = (tipo: string, datos: Buffer) => {
  const t = Buffer.concat([Buffer.from(tipo, 'latin1'), datos])
  const b = Buffer.alloc(8 + datos.length + 4)
  b.writeUInt32BE(datos.length, 0)
  t.copy(b, 4)
  b.writeUInt32BE(crc32(t), 8 + datos.length)
  return b
}
/** PPM (P3 o P6, hasta 255 por color) a PNG. null si no es una PPM que se entienda o es demasiado grande. */
export function ppmAPng(b: Buffer): Buffer | null {
  const magia = b.subarray(0, 2).toString('latin1')
  if (magia !== 'P6' && magia !== 'P3') return null
  // cabecera: ancho, alto y máximo, con comentarios «#»
  const nums: number[] = []
  let i = 2
  while (nums.length < 3 && i < b.length) {
    const c = b[i]!
    if (c === 0x23) while (i < b.length && b[i] !== 0x0a) i++
    else if (c >= 0x30 && c <= 0x39) {
      let n = 0
      while (i < b.length && b[i]! >= 0x30 && b[i]! <= 0x39) n = n * 10 + (b[i++]! - 0x30)
      nums.push(n)
      continue
    }
    i++
  }
  const [w, h, max] = nums
  if (!w || !h || !max || max > 255 || w * h > 16_000_000) return null
  const px = Buffer.alloc(w * h * 3)
  if (magia === 'P6') {
    const d = b.subarray(i + 1)
    if (d.length < px.length) return null
    d.copy(px, 0, 0, px.length)
  } else {
    const t = b.subarray(i).toString('latin1').replace(/#[^\n]*/g, '').trim().split(/\s+/)
    if (t.length < px.length) return null
    for (let k = 0; k < px.length; k++) px[k] = Number(t[k]) || 0
  }
  if (max !== 255) for (let k = 0; k < px.length; k++) px[k] = Math.round((px[k]! * 255) / max)
  const filas = Buffer.alloc((w * 3 + 1) * h)
  for (let y = 0; y < h; y++) px.copy(filas, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3)
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), trozo('IHDR', ihdr), trozo('IDAT', deflateSync(filas)), trozo('IEND', Buffer.alloc(0))])
}

function comoImagen(f: string): string | null {
  const b = readFileSync(f)
  if (/\.ppm$/i.test(f)) {
    const png = ppmAPng(b)
    return png ? `data:image/png;base64,${png.toString('base64')}` : null
  }
  return `data:${/\.png$/i.test(f) ? 'image/png' : 'image/jpeg'};base64,${b.toString('base64')}`
}

// ---------------------------------------------------------------- la dirección que anunció la IA en el chat
const LOCAL = /\bhttps?:\/\/(?:localhost|127\.0\.0\.1)(?::\d{2,5})?(?:\/[^\s)<>\]"'`]*)?/g
/** La última dirección de este computador que dijo la IA en la conversación más reciente. */
function direccionDelChat(raiz: string, id: string): string | null {
  const d = join(raiz, '.puzel', 'chats', id)
  let archivos: { f: string; t: number }[]
  try {
    archivos = readdirSync(d).filter((x) => /^c[a-f0-9]{12}\.json$/.test(x)).map((x) => ({ f: join(d, x), t: lstatSync(join(d, x)).mtimeMs }))
  } catch {
    return null
  }
  const f = archivos.sort((a, b) => b.t - a.t)[0]
  if (!f || lstatSync(f.f).isSymbolicLink()) return null
  try {
    const c = JSON.parse(readFileSync(f.f, 'utf8')) as { eventos?: { tipo?: string; texto?: unknown }[] }
    const textos = (c.eventos ?? []).filter((e) => e.tipo === 'texto' && typeof e.texto === 'string').slice(-40)
    for (let k = textos.length - 1; k >= 0; k--) {
      const hallados = String(textos[k]!.texto).match(LOCAL)
      if (hallados?.length) return hallados[hallados.length - 1]!.replace(/[.,;:]+$/, '')
    }
  } catch {
    // una conversación a medio guardar: se mira la próxima vez
  }
  return null
}

const comandos = (pasos: { cmd: string[] }[]) => pasos.map((p) => p.cmd.join(' '))

/** `ya`: «ruta@cuando» de la imagen que la pantalla ya tiene; si es la misma, no se manda de nuevo (src vacío). */
export function ladoAbierta(raiz: string, id: string, dir: string, creado: string, ya = ''): LadoAbierta {
  const { archivos, carpetas } = arriba(dir)
  const leeme = archivos.find((a) => LEEME.test(a)) ?? null
  const algo = archivos.some((a) => !SOLO_TEXTO.test(a)) || carpetas.some((c) => !SOLO_TEXTO.test(c) && !/^(docs?|\.github)$/i.test(c))
  const tipo: LadoAbierta['tipo'] = esWeb(dir) ? 'web' : algo ? 'otra' : 'nada'
  const desde = Date.parse(creado) || 0
  const foto = tipo === 'nada' ? null : ultimaFoto(dir, desde)
  let imagen: LadoAbierta['imagen'] = null
  if (foto) {
    const cuando = new Date(foto.cuando).toISOString()
    const src = ya === `${foto.ruta}@${cuando}` ? '' : comoImagen(join(dir, foto.ruta))
    if (src !== null) imagen = { ruta: foto.ruta, cuando, src }
  }
  let ficha: ReturnType<typeof arranqueDe> | null = null
  try {
    ficha = tipo === 'nada' ? null : arranqueDe(raiz, id, dir)
  } catch {
    ficha = null
  }
  const partes = ['Quiero ver funcionando esta carpeta en el panel «Así va quedando». Enciéndela conmigo, paso a paso:']
  if (leeme) partes.push(`- Lee primero ${leeme}: ahí dice cómo se usa.`)
  if (ficha) {
    const pasos = [...comandos(ficha.instalar), ...comandos(ficha.compilar), ...comandos(ficha.encender), ...(ficha.programa ? [ficha.programa.join(' ')] : [])]
    if (pasos.length) partes.push(`- Puzel cree que se enciende así (revísalo): ${pasos.join(' · ')}`)
  }
  partes.push('- Si es una página o un servidor, dime la dirección local donde quedó (http://localhost:…).', '- Si dibuja una imagen, guárdala en esta carpeta (png, jpg o ppm) para que Puzel la muestre.', '- Pídeme permiso antes de instalar algo y explícame en palabras simples qué hace cada paso.')
  return { tipo, leeme, pedido: partes.join('\n'), imagen, direccion: tipo === 'nada' ? null : direccionDelChat(raiz, id) }
}
