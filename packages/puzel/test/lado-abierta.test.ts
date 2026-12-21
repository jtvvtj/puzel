import { mkdirSync, mkdtempSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { afterAll, expect, it } from 'vitest'
import { ladoAbierta, ppmAPng } from '../src/lado-abierta'

const base = mkdtempSync(join(tmpdir(), 'puzel-lado-'))
afterAll(() => rmSync(base, { recursive: true, force: true }))
const carpeta = (n: string, archivos: Record<string, string | Buffer>) => {
  const d = join(base, n)
  for (const [r, t] of Object.entries(archivos)) {
    mkdirSync(join(d, r, '..'), { recursive: true })
    writeFileSync(join(d, r), t)
  }
  return d
}
const raiz = join(base, 'Puzel')
const antes = new Date(Date.now() - 60_000).toISOString()

it('una carpeta con solo el LEEME no tiene nada que encender', () => {
  const d = carpeta('solo-leeme', { 'LEEME.md': '# Mi idea\n', LICENSE: 'MIT' })
  const l = ladoAbierta(raiz, 'solo-leeme', d, antes)
  expect(l.tipo).toBe('nada')
  expect(l.leeme).toBe('LEEME.md')
})

it('una app web con Vite es de las que Puzel enciende', () => {
  const d = carpeta('web', { 'package.json': JSON.stringify({ devDependencies: { vite: '^7' } }), 'index.html': '<p>hola</p>' })
  expect(ladoAbierta(raiz, 'web', d, antes).tipo).toBe('web')
})

it('un programa en C: deja el pedido para la IA con la ficha de arranque y el README', () => {
  const d = carpeta('trazador', { 'Makefile': 'build:\n\tcc -o trazador main.c\nrun: build\n\t./trazador\n', 'main.c': 'int main(){return 0;}\n', 'README.md': '# Trazador\n' })
  const l = ladoAbierta(raiz, 'trazador', d, antes)
  expect(l.tipo).toBe('otra')
  expect(l.leeme).toBe('README.md')
  expect(l.pedido).toMatch(/enciénd|encend/i)
  expect(l.pedido).toContain('README.md')
  expect(l.pedido).toContain('make')
  expect(l.imagen).toBeNull()
})

it('muestra la imagen más nueva que quedó en la carpeta, y convierte las PPM', () => {
  const ppm = Buffer.concat([Buffer.from('P6\n# hecho por el trazador\n2 1\n255\n'), Buffer.from([255, 0, 0, 0, 0, 255])])
  const d = carpeta('con-foto', { 'main.c': 'int main(){}\n', 'salida/vieja.png': Buffer.from('x'), 'salida/imagen.ppm': ppm })
  const viejo = new Date(Date.now() - 3_600_000)
  utimesSync(join(d, 'salida/vieja.png'), viejo, viejo)
  const l = ladoAbierta(raiz, 'con-foto', d, antes)
  expect(l.imagen?.ruta).toBe('salida/imagen.ppm')
  expect(l.imagen?.src).toMatch(/^data:image\/png;base64,/)
  // la pantalla ya la tiene: no se manda otra vez
  expect(ladoAbierta(raiz, 'con-foto', d, antes, `${l.imagen!.ruta}@${l.imagen!.cuando}`).imagen?.src).toBe('')
})

it('no muestra imágenes de antes de abrir la carpeta ni sigue enlaces', () => {
  const d = carpeta('vieja', { 'main.c': 'x', 'logo.png': Buffer.from('x') })
  const viejo = new Date(Date.now() - 3_600_000)
  utimesSync(join(d, 'logo.png'), viejo, viejo)
  symlinkSync('/etc', join(d, 'afuera'))
  expect(ladoAbierta(raiz, 'vieja', d, antes).imagen).toBeNull()
})

it('si la IA anunció una dirección local en el chat, la muestra (solo de este computador)', () => {
  const d = carpeta('anuncia', { 'main.py': 'print(1)\n' })
  const chats = join(raiz, '.puzel', 'chats', 'anuncia')
  mkdirSync(chats, { recursive: true })
  const ev = (texto: string, n: number) => ({ tipo: 'texto', id: `t${n}`, texto, n, turno: 1 })
  writeFileSync(join(chats, 'c000000000001.json'), JSON.stringify({ id: 'c000000000001', eventos: [ev('Mira https://ejemplo.com', 1), ev('Ya está encendida en http://127.0.0.1:8000/ y también en http://localhost:5050.', 2)] }))
  expect(ladoAbierta(raiz, 'anuncia', d, antes).direccion).toBe('http://localhost:5050')
  writeFileSync(join(chats, 'c000000000001.json'), JSON.stringify({ id: 'c000000000001', eventos: [ev('Ve a https://malo.com:3000', 1)] }))
  expect(ladoAbierta(raiz, 'anuncia', d, antes).direccion).toBeNull()
})

it('ppmAPng arma un PNG que se puede leer (P3 y P6)', () => {
  const png = ppmAPng(Buffer.from('P3\n1 1\n255\n10 20 30\n'))!
  expect(png.subarray(1, 4).toString()).toBe('PNG')
  const idat = png.indexOf('IDAT')
  const largo = png.readUInt32BE(idat - 4)
  expect([...inflateSync(png.subarray(idat + 4, idat + 4 + largo))]).toEqual([0, 10, 20, 30])
  expect(ppmAPng(Buffer.from('P6\n99999 99999\n255\n'))).toBeNull()
})
