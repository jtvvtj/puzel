import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { arbol, escribir, leer } from '../src/archivos'
import { cambiados, guardarVersion, renglonesNuevos } from '../src/versiones'

it('muestra y cambia el código de la app, y nada más', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'puzel-archivos-'))
  const d = join(raiz, 'tienda')
  const pon = (f: string, t: string) => (mkdirSync(dirname(join(d, f)), { recursive: true }), writeFileSync(join(d, f), t))
  pon('src/page.tsx', 'a\nb\n')
  pon('src/app/(user)/wishlist/page.tsx', 'x')
  pon('servidor/rutas.ts', 'y')
  pon('.env', 'CLAVE=secreta')
  pon('datos/app.db', 'z')
  pon('node_modules/x/index.js', 'n')
  writeFileSync(join(raiz, 'afuera.ts'), 'no')
  guardarVersion(raiz, 'tienda', 'Primera')
  expect(arbol(d, new Set()).map((a) => [a.grupo, a.nombre])).toEqual([['Páginas', 'La portada'], ['Páginas', 'wishlist'], ['Datos y cuentas', 'rutas.ts']])
  for (const f of ['.env', 'datos/app.db', 'node_modules/x/index.js', '../afuera.ts', '/etc/passwd', 'src/../../afuera.ts', '']) expect(() => leer(d, f)).toThrow()
  const { huella } = leer(d, 'src/page.tsx')
  escribir(d, 'src/page.tsx', 'a\nnuevo\nb\n', huella)
  expect(() => escribir(d, 'src/page.tsx', 'otra', huella)).toThrow(/cambió mientras/)
  guardarVersion(raiz, 'tienda', 'Segunda')
  expect(cambiados(raiz, 'tienda')).toEqual(['src/page.tsx'])
  expect(renglonesNuevos(raiz, 'tienda', 'src/page.tsx')).toEqual([[2, 1]])
  symlinkSync(join(raiz, 'afuera.ts'), join(d, 'src', 'enlace.ts'))
  expect(() => leer(d, 'src/enlace.ts')).toThrow()
  expect(arbol(d, new Set()).some((a) => a.ruta.includes('enlace'))).toBe(false)
  expect(readFileSync(join(raiz, 'afuera.ts'), 'utf8')).toBe('no')
})
