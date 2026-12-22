import { describe, expect, it } from 'vitest'
import { bajarImagen, esGrande, revisarImagen } from '../src/hechas-imagen'

const png = (w: number, h: number) => {
  const b = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b)
  b.write('IHDR', 12, 'latin1')
  b.writeUInt32BE(w, 16)
  b.writeUInt32BE(h, 20)
  return b
}
const gif = (w: number, h: number) => {
  const b = Buffer.alloc(30)
  b.write('GIF89a', 0, 'latin1')
  b.writeUInt16LE(w, 6)
  b.writeUInt16LE(h, 8)
  return b
}
const jpeg = (w: number, h: number) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08]), Buffer.from([h >> 8, h & 255, w >> 8, w & 255]), Buffer.alloc(20)])
const webp = (w: number, h: number) => {
  const b = Buffer.alloc(30)
  b.write('RIFF', 0, 'latin1')
  b.write('WEBPVP8X', 8, 'latin1')
  b.writeUIntLE(w - 1, 24, 3)
  b.writeUIntLE(h - 1, 27, 3)
  return b
}

describe('revisarImagen', () => {
  it('reconoce PNG, GIF, JPEG y WebP con su tamaño', () => {
    expect(revisarImagen(png(1280, 800))).toEqual({ tipo: 'image/png', ancho: 1280, alto: 800 })
    expect(revisarImagen(gif(640, 360))).toEqual({ tipo: 'image/gif', ancho: 640, alto: 360 })
    expect(revisarImagen(jpeg(1024, 768))).toEqual({ tipo: 'image/jpeg', ancho: 1024, alto: 768 })
    expect(revisarImagen(webp(900, 500))).toEqual({ tipo: 'image/webp', ancho: 900, alto: 500 })
  })
  it('no acepta SVG, HTML ni lo desconocido', () => {
    expect(revisarImagen(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull()
    expect(revisarImagen(Buffer.from('<!doctype html><html><body>hola</body></html>'))).toBeNull()
    expect(revisarImagen(Buffer.alloc(40))).toBeNull()
  })
  it('las insignias e íconos no son grandes', () => {
    expect(esGrande({ ancho: 110, alto: 20 })).toBe(false)
    expect(esGrande({ ancho: 128, alto: 128 })).toBe(false)
    expect(esGrande({ ancho: 2000, alto: 200 })).toBe(false)
    expect(esGrande({ ancho: 1280, alto: 800 })).toBe(true)
  })
})

describe('bajarImagen', () => {
  it('solo https a direcciones públicas', async () => {
    expect(await bajarImagen('http://example.com/a.png')).toBeNull()
    expect(await bajarImagen('https://127.0.0.1/a.png')).toBeNull()
    expect(await bajarImagen('https://localhost/a.png')).toBeNull()
    expect(await bajarImagen('https://192.168.1.10/a.png')).toBeNull()
    expect(await bajarImagen('https://user:pw@example.com/a.png')).toBeNull()
    expect(await bajarImagen('file:///etc/passwd')).toBeNull()
  })
})
