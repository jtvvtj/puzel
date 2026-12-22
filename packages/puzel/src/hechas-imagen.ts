/**
 * Baja una imagen del README de una app (la dirección la anotó el catálogo en data/apps/vistas.json) para mostrarla como
 * vista previa. Solo https a direcciones públicas (el nombre se resuelve una vez y se conecta a esa misma dirección, también
 * en cada redirección), con tope de tamaño y tiempo, y solo si los bytes son de verdad PNG, JPEG, GIF o WebP de buen tamaño.
 * SVG nunca (puede traer código).
 */
import { lookup } from 'node:dns/promises'
import { request } from 'node:https'
import { isIP } from 'node:net'
import { esPublica } from './salida-red'

export type TipoImagen = 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp'
export const TOPE_IMAGEN = 6 * 1024 * 1024

/** Qué es por sus primeros bytes, y su tamaño en pixeles si se puede leer. */
export function revisarImagen(b: Buffer): { tipo: TipoImagen; ancho: number; alto: number } | null {
  if (b.length < 24) return null
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { tipo: 'image/png', ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20) }
  if (b.subarray(0, 6).toString('latin1') === 'GIF87a' || b.subarray(0, 6).toString('latin1') === 'GIF89a') return { tipo: 'image/gif', ancho: b.readUInt16LE(6), alto: b.readUInt16LE(8) }
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') {
    const f = b.subarray(12, 16).toString('latin1')
    if (f === 'VP8X' && b.length >= 30) return { tipo: 'image/webp', ancho: 1 + b.readUIntLE(24, 3), alto: 1 + b.readUIntLE(27, 3) }
    if (f === 'VP8 ' && b.length >= 30) return { tipo: 'image/webp', ancho: b.readUInt16LE(26) & 0x3fff, alto: b.readUInt16LE(28) & 0x3fff }
    if (f === 'VP8L' && b.length >= 25) {
      const n = b.readUInt32LE(21)
      return { tipo: 'image/webp', ancho: (n & 0x3fff) + 1, alto: ((n >> 14) & 0x3fff) + 1 }
    }
    return null
  }
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    // se busca el marcador SOF (C0–CF salvo C4, C8 y CC) que trae el alto y el ancho
    let i = 2
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null
      const m = b[i + 1]!
      if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) {
        i += 2
        continue
      }
      const largo = b.readUInt16BE(i + 2)
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { tipo: 'image/jpeg', alto: b.readUInt16BE(i + 5), ancho: b.readUInt16BE(i + 7) }
      i += 2 + largo
    }
    return { tipo: 'image/jpeg', ancho: 0, alto: 0 }
  }
  return null
}

/** Una captura o demo de verdad: ni íconos ni tiras finas (insignias que se colaron). */
export const esGrande = (x: { ancho: number; alto: number }) => x.ancho >= 320 && x.alto >= 160 && x.ancho / x.alto <= 5 && x.alto / x.ancho <= 3

/** GET por https a una dirección pública, siguiendo hasta 4 redirecciones (todas https y públicas). */
export async function bajarImagen(url: string, o: { tope?: number; tiempo?: number } = {}): Promise<{ datos: Buffer; tipo: TipoImagen } | null> {
  const tope = o.tope ?? TOPE_IMAGEN
  let u = url
  for (let saltos = 0; saltos < 5; saltos++) {
    let dir: URL
    try {
      dir = new URL(u)
    } catch {
      return null
    }
    if (dir.protocol !== 'https:' || (dir.port && dir.port !== '443') || dir.username || dir.password) return null
    const host = dir.hostname.replace(/^\[|\]$/g, '')
    const ips = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true }).catch(() => [])
    if (!ips.length || !ips.every((x) => esPublica(x.address))) return null
    const ip = ips.find((x) => x.family === 4) ?? ips[0]!
    const r = await new Promise<{ estado: number; donde?: string; datos?: Buffer } | null>((listo) => {
      // tope de tiempo TOTAL (el `timeout` de abajo es solo de silencio: un servidor que manda un byte cada tanto lo esquivaría)
      const reloj = setTimeout(() => (q.destroy(), fin(null)), o.tiempo ?? 15_000)
      const fin = (x: { estado: number; donde?: string; datos?: Buffer } | null) => (clearTimeout(reloj), listo(x))
      const q = request(
        { host: ip.address, servername: isIP(host) ? undefined : host, port: 443, path: `${dir.pathname}${dir.search}`, method: 'GET', headers: { host: dir.host, 'user-agent': 'Puzel', accept: 'image/png,image/jpeg,image/gif,image/webp' }, timeout: o.tiempo ?? 15_000 },
        (res) => {
          const estado = res.statusCode ?? 0
          if (estado >= 300 && estado < 400) {
            res.resume()
            return fin({ estado, donde: res.headers.location })
          }
          if (estado !== 200 || Number(res.headers['content-length'] ?? 0) > tope) {
            res.resume()
            return fin({ estado })
          }
          const partes: Buffer[] = []
          let total = 0
          res.on('data', (c: Buffer) => {
            total += c.length
            if (total > tope) return q.destroy(), fin(null)
            partes.push(c)
          })
          res.on('end', () => fin({ estado, datos: Buffer.concat(partes) }))
          res.on('error', () => fin(null))
        },
      )
      q.on('timeout', () => q.destroy())
      q.on('error', () => fin(null))
      q.end()
    })
    if (!r) return null
    if (r.donde) {
      u = new URL(r.donde, u).href
      continue
    }
    if (!r.datos) return null
    const x = revisarImagen(r.datos)
    // el JPEG sin tamaño legible se acepta si pesa como una foto
    if (!x || !(esGrande(x) || (x.tipo === 'image/jpeg' && !x.ancho && r.datos.length > 30_000))) return null
    return { datos: r.datos, tipo: x.tipo }
  }
  return null
}
