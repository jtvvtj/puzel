import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { buscar, escribir, huellaDe, leer, listar, portada } from '../src/archivos'
import { servirTaller, Taller } from '../src/taller'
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
  expect(listar(d, '').entradas.map((a) => a.nombre)).toEqual(['.git', 'node_modules', 'servidor', 'src'])
  for (const f of ['.env', 'datos/app.db', '../afuera.ts', '/etc/passwd', 'src/../../afuera.ts', '']) expect(() => leer(d, f)).toThrow()
  const { huella } = leer(d, 'src/page.tsx')
  escribir(d, 'src/page.tsx', 'a\nnuevo\nb\n', huella)
  expect(() => escribir(d, 'src/page.tsx', 'otra', huella)).toThrow(/cambió mientras/)
  guardarVersion(raiz, 'tienda', 'Segunda')
  expect(cambiados(raiz, 'tienda')).toEqual(['src/page.tsx'])
  expect(renglonesNuevos(raiz, 'tienda', 'src/page.tsx')).toEqual([[2, 1]])
  symlinkSync(join(raiz, 'afuera.ts'), join(d, 'src', 'enlace.ts'))
  expect(() => leer(d, 'src/enlace.ts')).toThrow()
  expect(listar(d, 'src').entradas.some((a) => a.ruta.includes('enlace'))).toBe(false)
  expect(readFileSync(join(raiz, 'afuera.ts'), 'utf8')).toBe('no')
})

it('el explorador: carpetas reales una por una, sin claves ni enlaces, y lo pesado solo para mirar', () => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-explorador-'))
  const pon = (f: string, t: string | Buffer) => (mkdirSync(dirname(join(d, f)), { recursive: true }), writeFileSync(join(d, f), t))
  pon('src/app/page.tsx', 'export default 1\n')
  pon('src/page.tsx', 'rutas')
  pon('src/Boton.tsx', 'b')
  pon('src/10.ts', 'x')
  pon('src/2.ts', 'x')
  pon('.env', 'CLAVE=secreta')
  pon('.env.local', 'CLAVE=secreta')
  pon('.ENV', 'CLAVE=secreta')
  pon('.env.example', 'CLAVE=')
  pon('datos/app.db', 'z')
  pon('app.db-wal', 'z')
  pon('llave.pem', 'z')
  pon('.puzel/taller.json', '{}')
  pon('.claude/settings.json', '{}')
  pon('.opencode/x.json', '{}')
  pon('.git/config', '[remote] url = https://token@github.com')
  pon('.git/HEAD', 'ref: main')
  pon('node_modules/react/index.js', 'module.exports = 1')
  pon('dist/index.html', '<p>')
  pon('public/logo.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 1]))
  pon('public/fuente.woff', Buffer.from([0x77, 0, 0x46, 0]))
  pon('grande.json', 'x'.repeat(500_000))
  symlinkSync('/etc', join(d, 'src', 'afuera'))
  const nombres = (c: string) => listar(d, c).entradas.map((e) => `${e.carpeta ? '[' : ''}${e.nombre}${e.soloLectura ? '*' : ''}`)
  // carpetas primero, en el orden de los números; lo escondido no aparece; lo pesado aparece cerrado y para mirar
  expect(nombres('')).toEqual(['[.git*', '[dist*', '[node_modules*', '[public', '[src', '.env.example', 'grande.json'])
  expect(nombres('src')).toEqual(['[app', '2.ts', '10.ts', 'Boton.tsx', 'page.tsx'])
  expect(nombres('.git')).toEqual(['HEAD*'])
  expect(nombres('node_modules/react')).toEqual(['index.js*'])
  for (const c of ['.puzel', 'datos', '.claude', '../', 'src/afuera', '/etc', 'src/../..', 'no-existe']) expect(() => listar(d, c)).toThrow()
  for (const f of ['.env', '.env.local', '.ENV', 'app.db-wal', 'llave.pem', '.git/config', '.puzel/taller.json', 'src/afuera/passwd', 'src/../.env', 'src/./../.env']) expect(() => leer(d, f), f).toThrow()
  expect(() => leer(d, 'grande.json')).toThrow(/grande/)
  // la portada de adentro gana a la que solo reparte direcciones
  expect(portada(d)).toBe('src/app/page.tsx')
  // buscar no entra a lo pesado ni muestra lo escondido
  expect(buscar(d, 'index').map((e) => e.ruta)).toEqual([])
  expect(buscar(d, 'page').map((e) => e.ruta)).toEqual(['src/page.tsx', 'src/app/page.tsx'])
  expect(buscar(d, 'env').map((e) => e.ruta)).toEqual(['.env.example'])
  expect(buscar(d, 'src/app').map((e) => e.ruta)).toEqual(['src/app/page.tsx', 'src/app'])
  // fotos se ven, lo binario no, y nada de eso se escribe; lo de node_modules se mira pero no se cambia
  expect(leer(d, 'public/logo.png').imagen).toMatch(/^data:image\/png;base64,/)
  expect(leer(d, 'public/fuente.woff')).toMatchObject({ binario: true, soloLectura: true, texto: '' })
  const nm = leer(d, 'node_modules/react/index.js')
  expect(nm).toMatchObject({ soloLectura: true, texto: 'module.exports = 1' })
  expect(() => escribir(d, 'node_modules/react/index.js', 'y', nm.huella)).toThrow(/solo para mirar/)
  expect(() => escribir(d, 'public/fuente.woff', 'y', leer(d, 'public/fuente.woff').huella)).toThrow()
  // la huella cambia si alguien cambia el archivo afuera, y escribir devuelve la nueva
  const p = leer(d, 'src/Boton.tsx')
  expect(huellaDe(d, 'src/Boton.tsx')).toBe(p.huella)
  writeFileSync(join(d, 'src/Boton.tsx'), 'otro')
  expect(huellaDe(d, 'src/Boton.tsx')).not.toBe(p.huella)
  expect(() => escribir(d, 'src/Boton.tsx', 'mío', p.huella)).toThrow(/cambió/)
  const h = escribir(d, 'src/Boton.tsx', 'mío', huellaDe(d, 'src/Boton.tsx'))
  expect(h).toBe(leer(d, 'src/Boton.tsx').huella)
})

it('los documentos van enteros y solo para mirar; las planillas de texto se editan', () => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-documentos-'))
  const pon = (f: string, t: string | Buffer) => writeFileSync(join(d, f), t)
  const b = Buffer.from([0x50, 0x4b, 3, 4, 0, 0, 1])
  for (const f of ['a.xlsx', 'a.docx', 'A.PDF']) {
    pon(f, b)
    expect(leer(d, f)).toMatchObject({ texto: '', soloLectura: true, binario: true, documento: b.toString('base64') })
  }
  pon('texto.pdf', '%PDF-1.4 puro texto')
  expect(leer(d, 'texto.pdf').documento).toBeTruthy()
  expect(() => escribir(d, 'texto.pdf', 'x', huellaDe(d, 'texto.pdf'))).toThrow()
  // los de antes: se dice que no se ven, sin mandarlos
  pon('viejo.xls', Buffer.alloc(500_000))
  expect(leer(d, 'viejo.xls')).toMatchObject({ binario: true })
  expect(leer(d, 'viejo.xls').documento).toBeUndefined()
  pon('precios.csv', 'a;b\n1;2\n')
  expect(leer(d, 'precios.csv')).toMatchObject({ texto: 'a;b\n1;2\n', soloLectura: false })
  pon('larga.csv', 'a;b\n'.repeat(120_000))
  expect(leer(d, 'larga.csv')).toMatchObject({ texto: '', soloLectura: true })
  expect(() => escribir(d, 'larga.csv', 'x', huellaDe(d, 'larga.csv'))).toThrow(/grande/)
  expect(readFileSync(join(d, 'larga.csv')).length).toBe(480_000)
  pon('excel.csv', '\uFEFFaño;1\n')
  const era = leer(d, 'excel.csv')
  expect(era.texto).toBe('año;1\n')
  expect(escribir(d, 'excel.csv', 'año;2\n', era.huella)).toBe(huellaDe(d, 'excel.csv'))
  expect(readFileSync(join(d, 'excel.csv'), 'utf8')).toBe('\uFEFFaño;2\n')
  pon('latina.csv', Buffer.from('a\u00f1o;1', 'latin1'))
  expect(leer(d, 'latina.csv').documento).toBeTruthy()
  pon('enorme.pdf', Buffer.alloc(20_000_001))
  expect(() => leer(d, 'enorme.pdf')).toThrow(/grande/)
})

it('el motor sirve el explorador: carpetas, búsqueda, huella y guardar sin perder lo de otro', async () => {
  const raiz = mkdtempSync(join(tmpdir(), 'puzel-explorador-http-'))
  const d = join(raiz, 'mia')
  const pon = (f: string, t: string) => (mkdirSync(dirname(join(d, f)), { recursive: true }), writeFileSync(join(d, f), t))
  pon('.puzel/taller.json', JSON.stringify({ nombre: 'Mía', tipo: 'pagina', fase: 'lista', hecha: true }))
  pon('package.json', JSON.stringify({ scripts: { build: 'node -e "process.exit(0)"' } }))
  pon('src/page.tsx', 'hola\n')
  pon('.env', 'CLAVE=secreta')
  const t = new Taller(raiz, ['node', 'x', 'mcp'])
  const { url, llave, server } = await servirTaller(t)
  const pedir = async (ruta: string, body?: object) => {
    const r = await fetch(url + ruta, { method: body ? 'POST' : 'GET', headers: { 'x-puzel-llave': llave }, body: body && JSON.stringify(body) })
    return { s: r.status, j: (await r.json()) as any }
  }
  try {
    // sin decir carpeta es la de arriba: ya no hay lista con grupos ni nombres inventados
    expect((await pedir('/apps/mia/archivos')).j.archivos).toBeUndefined()
    const arriba = (await pedir('/apps/mia/archivos?carpeta=')).j
    expect((await pedir('/apps/mia/archivos')).j.entradas).toEqual(arriba.entradas)
    expect(arriba).toMatchObject({ portada: 'src/page.tsx', mas: 0 })
    expect(arriba.entradas.map((e: { nombre: string }) => e.nombre)).toEqual(['src', 'package.json'])
    expect((await pedir('/apps/mia/archivos?carpeta=src')).j.entradas).toEqual([{ nombre: 'page.tsx', ruta: 'src/page.tsx', carpeta: false, soloLectura: false }])
    expect((await pedir('/apps/mia/archivos?carpeta=..')).s).toBe(400)
    expect((await pedir('/apps/mia/archivos?buscar=pag')).j.encontrados.map((e: { ruta: string }) => e.ruta)).toEqual(['src/page.tsx'])
    expect((await pedir('/apps/mia/archivos?buscar=env')).j.encontrados).toEqual([])
    expect((await pedir('/apps/mia/archivo?ruta=.env')).s).toBe(400)
    const a = (await pedir('/apps/mia/archivo?ruta=src/page.tsx')).j
    expect(a).toMatchObject({ texto: 'hola\n', soloLectura: false })
    expect((await pedir('/apps/mia/archivo?ruta=src/page.tsx&solo=huella')).j).toEqual({ huella: a.huella })
    const g = await pedir('/apps/mia/escribir', { ruta: 'src/page.tsx', texto: 'chao\n', huella: a.huella })
    expect(g.j).toMatchObject({ compila: true, error: '' })
    expect(readFileSync(join(d, 'src/page.tsx'), 'utf8')).toBe('chao\n')
    // la IA lo cambió afuera: con la huella vieja no se pisa; con la nueva («quedarme con lo mío»), sí
    writeFileSync(join(d, 'src/page.tsx'), 'de la IA\n')
    expect((await pedir('/apps/mia/escribir', { ruta: 'src/page.tsx', texto: 'mío\n', huella: g.j.huella })).j.error).toMatch(/cambió/)
    const nueva = (await pedir('/apps/mia/archivo?ruta=src/page.tsx&solo=huella')).j.huella
    expect((await pedir('/apps/mia/escribir', { ruta: 'src/page.tsx', texto: 'mío\n', huella: nueva })).s).toBe(200)
    expect(readFileSync(join(d, 'src/page.tsx'), 'utf8')).toBe('mío\n')
  } finally {
    await t.cerrarTodo()
    server.close()
  }
}, 30_000)
