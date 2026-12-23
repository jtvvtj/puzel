import { expect, it } from 'vitest'
import { desde } from '../documentos/Md'
import { nombreCorto, partes } from './Ficha'

it('los adjuntos se nombran cortos, y con carpeta si hay dos iguales', () => {
  expect(partes('src/page.tsx:3-9')).toEqual({ ruta: 'src/page.tsx', desde: 3, hasta: 9 })
  expect(partes('src/page.tsx')).toEqual({ ruta: 'src/page.tsx' })
  expect(nombreCorto('src/page.tsx', ['src/page.tsx', 'src/page.tsx', 'a.ts'])).toBe('page.tsx')
  expect(nombreCorto('src/page.tsx', ['src/page.tsx', 'app/page.tsx'])).toBe('src/page.tsx')
})
it('las imágenes de un .md se buscan desde su carpeta, sin salirse de la app', () => {
  expect(desde('docs/guia.md', '../fotos/a%20b.png?x=1')).toBe('fotos/a b.png')
  expect(desde('docs/guia.md', '/logo.png')).toBe('logo.png')
  for (const s of ['https://x.cl/a.png', '//x.cl/a.png', 'javascript:1', '../../a.png', '%E0%A4%A', '']) expect(desde('docs/guia.md', s), s).toBeNull()
})
