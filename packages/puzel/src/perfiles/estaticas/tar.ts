/**
 * Leer y armar archivos .tar / .tgz en memoria, sin escribir nada al disco: lo bajado de un registro (npm, PyPI) se
 * lee así para no extraer archivos ajenos (rutas con «../», enlaces) en ninguna carpeta.
 */
import { gunzipSync, gzipSync } from 'node:zlib'

export interface EntradaTar {
  nombre: string
  tipo: '0' | '2' | '5'
  datos: Buffer
  enlace?: string
}
const texto = (b: Buffer, a: number, n: number) => b.toString('utf8', a, a + n).replace(/\0.*$/s, '')
const octal = (b: Buffer, a: number, n: number) => parseInt(texto(b, a, n).trim() || '0', 8)

/** Los archivos comunes de un tar (o tgz), con su ruta. Ignora enlaces y todo lo que no sea un archivo; topes de tamaño. */
export function leerTar(buf: Buffer, o: { tope?: number; porArchivo?: number } = {}): Map<string, Buffer> {
  const b = buf[0] === 0x1f && buf[1] === 0x8b ? gunzipSync(buf, { maxOutputLength: o.tope ?? 200 * 1024 * 1024 }) : buf
  const fuera = new Map<string, Buffer>()
  let i = 0
  let largo: string | null = null
  while (i + 512 <= b.length) {
    const h = b.subarray(i, i + 512)
    if (h.every((x) => x === 0)) break
    const tam = octal(h, 124, 12)
    const tipo = String.fromCharCode(h[156] || 48)
    const prefijo = texto(h, 345, 155)
    let nombre = largo ?? (prefijo ? `${prefijo}/${texto(h, 0, 100)}` : texto(h, 0, 100))
    largo = null
    const datos = b.subarray(i + 512, i + 512 + tam)
    i += 512 + Math.ceil(tam / 512) * 512
    if (tipo === 'L') {
      largo = texto(datos, 0, datos.length)
      continue
    }
    if (tipo === 'x') {
      const p = /\d+ path=([^\n]+)\n/.exec(datos.toString('utf8'))
      if (p) largo = p[1]!
      continue
    }
    if (tipo !== '0' && tipo !== '\0' && tipo !== '7') continue
    nombre = nombre.replace(/^\.\//, '')
    if (nombre.split('/').includes('..') || nombre.startsWith('/')) continue
    if (datos.length <= (o.porArchivo ?? 8 * 1024 * 1024)) fuera.set(nombre, Buffer.from(datos))
  }
  return fuera
}

/** Una entrada de tar (ustar) armada a mano: sirve para las pruebas y para los archivos trampa. */
export function tarEntrada(nombre: string, datos: Buffer, tipo: '0' | '2' | '5' = '0', enlace = ''): Buffer {
  const h = Buffer.alloc(512)
  h.write(nombre.slice(0, 100), 0, 'utf8')
  h.write(tipo === '5' ? '0000755\0' : '0000644\0', 100)
  h.write('0000000\0', 108)
  h.write('0000000\0', 116)
  h.write(`${(tipo === '0' ? datos.length : 0).toString(8).padStart(11, '0')}\0`, 124)
  h.write(`${Math.floor(Date.now() / 1000).toString(8).padStart(11, '0')}\0`, 136)
  h.write('        ', 148)
  h.write(tipo, 156)
  h.write(enlace.slice(0, 100), 157)
  h.write('ustar\0', 257)
  h.write('00', 263)
  let suma = 0
  for (const x of h) suma += x
  h.write(`${suma.toString(8).padStart(6, '0')}\0 `, 148)
  const cuerpo = tipo === '0' ? Buffer.concat([datos, Buffer.alloc((512 - (datos.length % 512)) % 512)]) : Buffer.alloc(0)
  return Buffer.concat([h, cuerpo])
}
export const armarTgz = (archivos: Record<string, string | Buffer>) => gzipSync(Buffer.concat([...Object.entries(archivos).map(([n, d]) => tarEntrada(n, Buffer.from(d))), Buffer.alloc(1024)]))
