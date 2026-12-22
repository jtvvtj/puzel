/**
 * Los íconos de Windows (.ico), Linux (.png y hicolor) y Mac (.icns), desde el logo maestro: recursos/puzel.svg
 * (la pieza con una muesca redonda hacia adentro en cada lado). Para 16, 24 y 32 px usa dibujos ajustados
 * (puzel-16.svg, puzel-chico.svg y puzel-32.svg: bordes en el píxel y muescas más grandes) para que se lean. uso: tsx icono.mts
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
const sharp = createRequire(join(import.meta.dirname, '../../packages/puzel/package.json'))('sharp') as typeof import('sharp')
const rec = (f: string) => join(import.meta.dirname, 'recursos', f)
const dibujo = (n: number) => readFileSync(rec(n <= 16 ? 'puzel-16.svg' : n <= 24 ? 'puzel-chico.svg' : n <= 32 ? 'puzel-32.svg' : 'puzel.svg'))
const de = (n: number) => sharp(dibujo(n), { density: Math.max(72, Math.ceil((n / 24) * 72 * 4)) }).resize(n, n, { fit: 'contain', background: '#0000' }).png({ compressionLevel: 9 }).toBuffer()

// Windows: un .ico con PNG dentro (16 … 256)
const L = [16, 24, 32, 48, 64, 128, 256]
const png = await Promise.all(L.map(de))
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
writeFileSync(rec('puzel.ico'), Buffer.concat([cab, ...png]))

// Linux: el PNG grande (ventana y AppImage), uno de 256 y los tamaños del tema de íconos (hicolor) para el .deb
writeFileSync(rec('puzel.png'), await de(512))
writeFileSync(rec('puzel-256.png'), await de(256))
mkdirSync(rec('hicolor'), { recursive: true })
for (const n of [16, 24, 32, 48, 64, 128, 256, 512]) writeFileSync(rec(`hicolor/${n}.png`), await de(n))

// Mac: un .icns con sus tamaños en PNG (ic07 = 128 … ic10 = 1024)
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
writeFileSync(rec('puzel.icns'), Buffer.concat([icns, ...partes]))
