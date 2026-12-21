/** Los íconos de Windows (.ico), Linux (.png) y Mac (.icns), desde el mismo dibujo del Studio. uso: tsx icono.mts */
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
const sharp = createRequire(join(import.meta.dirname, '../studio/package.json'))('sharp') as typeof import('sharp')
const svg = readFileSync(join(import.meta.dirname, '../studio/public/favicon.svg'))
const L = [16, 24, 32, 48, 64, 128, 256]
const png = await Promise.all(L.map((n) => sharp(svg, { density: 600 }).resize(n, n, { fit: 'contain', background: '#0000' }).png().toBuffer()))
const cab = Buffer.alloc(6 + 16 * L.length)
cab.writeUInt16LE(1, 2)
cab.writeUInt16LE(L.length, 4)
let donde = cab.length
L.forEach((n, i) => {
  const b = 6 + 16 * i
  cab.writeUInt8(n % 256, b)
  cab.writeUInt8(n % 256, b + 1)
  cab.writeUInt16LE(1, b + 4)
  cab.writeUInt16LE(32, b + 6)
  cab.writeUInt32LE(png[i]!.length, b + 8)
  cab.writeUInt32LE(donde, b + 12)
  donde += png[i]!.length
})
writeFileSync(join(import.meta.dirname, 'recursos/puzel.ico'), Buffer.concat([cab, ...png]))
// Linux: un PNG grande. Mac: un .icns con sus tamaños en PNG (ic07 = 128 … ic10 = 1024)
const de = (n: number) => sharp(svg, { density: 1200 }).resize(n, n, { fit: 'contain', background: '#0000' }).png().toBuffer()
writeFileSync(join(import.meta.dirname, 'recursos/puzel.png'), await de(512))
const partes = await Promise.all(([['ic07', 128], ['ic08', 256], ['ic09', 512], ['ic10', 1024]] as const).map(async ([t, n]) => {
  const b = await de(n)
  const c = Buffer.alloc(8)
  c.write(t, 0, 'ascii')
  c.writeUInt32BE(b.length + 8, 4)
  return Buffer.concat([c, b])
}))
const icns = Buffer.alloc(8)
icns.write('icns', 0, 'ascii')
icns.writeUInt32BE(8 + partes.reduce((a, b) => a + b.length, 0), 4)
writeFileSync(join(import.meta.dirname, 'recursos/puzel.icns'), Buffer.concat([icns, ...partes]))
