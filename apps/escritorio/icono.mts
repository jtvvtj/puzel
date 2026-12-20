/** El ícono de Windows, desde el mismo dibujo del Studio. uso: tsx icono.mts */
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
