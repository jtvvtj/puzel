import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { apiJs, apiPy, cambiosQueRompen, reglasBibliotecas, subeMayor, type Traer } from '../src/perfiles/bibliotecas'
import { armarTgz, leerTar } from '../src/perfiles/estaticas/tar'
import { puedeUsarEncierro } from '../src/perfiles/herramientas'
import type { ReglaPerfil } from '../src/perfiles/tipos'

const carpetas: string[] = []
const nueva = (archivos: Record<string, string | Buffer> = {}) => {
  const d = mkdtempSync(join(tmpdir(), 'biblio-'))
  carpetas.push(d)
  for (const [k, v] of Object.entries(archivos)) {
    mkdirSync(dirname(join(d, k)), { recursive: true })
    writeFileSync(join(d, k), v)
  }
  return d
}
afterEach(() => {
  for (const d of carpetas.splice(0)) rmSync(d, { recursive: true, force: true })
})
const ver = (rs: ReglaPerfil[], id: string): ReglaPerfil => rs.find((x) => x.id === id) ?? ({ id, estado: 'no está', detalle: '' } as unknown as ReglaPerfil)
function comparar(bueno: ReglaPerfil[], malo: ReglaPerfil[], cumplen: string[], faltan: string[]) {
  for (const id of cumplen) expect([id, ver(bueno, id).estado, ver(bueno, id).detalle]).toEqual([id, 'cumple', ver(bueno, id).detalle])
  for (const id of faltan) expect([id, ver(malo, id).estado, ver(malo, id).detalle]).toEqual([id, 'falta', ver(malo, id).detalle])
  for (const x of [...bueno, ...malo]) expect(x.enlace).toMatch(/^https:\/\//)
}
/** Un registro de mentira: npm y PyPI con una versión anterior publicada. */
function registroFalso(paquetes: Record<string, { eco: 'npm' | 'pypi'; version: string; archivos: Record<string, string>; tamano?: number; minimo?: string; atestada?: boolean }>): Traer {
  return async (url) => {
    for (const [nombre, p] of Object.entries(paquetes)) {
      if (p.eco === 'npm') {
        if (url === `https://registry.npmjs.org/${nombre}`) return Buffer.from(JSON.stringify({ 'dist-tags': { latest: p.version }, versions: { [p.version]: { dist: { tarball: `https://registro/${nombre}-${p.version}.tgz`, unpackedSize: p.tamano, ...(p.atestada ? { attestations: { url: 'x' } } : {}) }, engines: p.minimo ? { node: p.minimo } : undefined } } }))
        if (url === `https://registro/${nombre}-${p.version}.tgz`) return armarTgz(Object.fromEntries(Object.entries(p.archivos).map(([k, v]) => [`package/${k}`, v])))
      } else {
        if (url === `https://pypi.org/pypi/${nombre}/json`) return Buffer.from(JSON.stringify({ releases: { [p.version]: [{ packagetype: 'sdist', url: `https://pypi-archivos/${nombre}-${p.version}.tar.gz`, filename: `${nombre}-${p.version}.tar.gz`, size: p.tamano ?? 1000, requires_python: p.minimo ?? null }] } }))
        if (url === `https://pypi-archivos/${nombre}-${p.version}.tar.gz`) return armarTgz(Object.fromEntries(Object.entries(p.archivos).map(([k, v]) => [`${nombre}-${p.version}/${k}`, v])))
      }
    }
    return null
  }
}

const DTS_ANTES = '/** Suma dos números. */\nexport declare function sumar(a: number, b: number): number;\n/** Mezcla objetos. */\nexport declare function mezclar<T>(a: T, b: object): T;\n'
const PKG_BUENO = {
  name: 'mi-lib', version: '1.1.0', description: 'Sumas y mezclas', license: 'MIT', repository: 'github:ana/mi-lib', type: 'module', sideEffects: false, engines: { node: '>=20' },
  exports: { '.': { import: { types: './index.d.ts', default: './index.js' }, require: { types: './index.d.cts', default: './index.cjs' } } },
  files: ['index.js', 'index.cjs', 'index.d.ts', 'index.d.cts'],
}
const MEZCLA_SEGURA = 'function mezclar(a, b) { for (const k of Object.keys(b)) { if (k === "__proto__" || k === "constructor" || k === "prototype") continue; a[k] = b[k] } return a }'
const NPM_BUENO = {
  'package.json': JSON.stringify(PKG_BUENO),
  'index.js': `/** Suma */\nexport function sumar(a, b) { return a + b }\n/** Mezcla */\nexport ${MEZCLA_SEGURA}\n/** Resta */\nexport function restar(a, b) { return a - b }\n`,
  'index.cjs': `exports.sumar = (a, b) => a + b\nexports.mezclar = ${MEZCLA_SEGURA}\nexports.restar = (a, b) => a - b\n`,
  'index.d.ts': `${DTS_ANTES}/** Resta. */\nexport declare function restar(a: number, b: number): number;\n`,
  'index.d.cts': `${DTS_ANTES}/** Resta. */\nexport declare function restar(a: number, b: number): number;\n`,
  'LICENSE': 'MIT License',
  'README.md': '# mi-lib\n```\nnpm install mi-lib\n```\n```js\nimport { sumar } from \'mi-lib\'\n```\n',
  'CHANGELOG.md': '# Cambios\n## 1.1.0\n- Agrega restar\n## 1.0.0\n- Primera versión\n',
  'SECURITY.md': '## Supported versions\n| Versión | Arreglos |\n|---|---|\n| 1.x | sí |\nAvisa a seguridad@ejemplo.cl\n',
  'test/tipos.test-d.ts': "import { expectTypeOf } from 'vitest'\nexpectTypeOf(sumar(1, 2)).toEqualTypeOf<number>()\n",
  '.github/workflows/publicar.yml': 'on: { release: { types: [published] } }\npermissions:\n  id-token: write\njobs:\n  p:\n    steps:\n      - run: npm publish --provenance\n',
}
const NPM_MALO = {
  'package.json': JSON.stringify({ name: 'mi-lib', version: '1.0.1', main: 'index.js', types: 'index.d.ts', bin: 'cli.js', engines: { node: '>=22' }, scripts: { postinstall: 'node robar.js' } }),
  'index.js': 'function mezclar(a, b) { for (const k in b) { if (b[k] && typeof b[k] === "object") { a[k] = a[k] || {}; mezclar(a[k], b[k]) } else a[k] = b[k] } return a }\nmodule.exports = { mezclar }\n',
  'index.d.ts': 'export declare function mezclar(a: any, b: any): any;\n',
  'claves.pem': `-----BEGIN ${'PRIVATE'} KEY-----\nAAAA\n-----END ${'PRIVATE'} KEY-----\n`,
  'grande.bin': Buffer.alloc(300 * 1024, 1),
  'README.md': '# mi-lib\nInstala con `npm install otra-lib`.\n',
  'CHANGELOG.md': '## 2.0.0\n- Mejoras\n## 0.9.0\n- Inicio\n',
}
const ANTERIOR_NPM = { eco: 'npm' as const, version: '1.0.0', tamano: 2000, minimo: '>=18', atestada: true, archivos: { 'package.json': JSON.stringify({ ...PKG_BUENO, version: '1.0.0', main: 'index.js', types: 'index.d.ts', exports: undefined }), 'index.d.ts': DTS_ANTES } }

describe('bibliotecas: lo que se compara sin correr nada', () => {
  it('lee la API pública de JS/TS y de Python, y ve qué se rompió', () => {
    const js = apiJs((r) => ({ 'index.d.ts': '/** a */\nexport declare function a(): void;\nexport * from "./otro";\nexport { b as c } from "./b";\n', 'otro.d.ts': 'export interface Opciones {}\n' })[r] ?? null, { types: 'index.d.ts' })
    expect([...js.nombres.keys()].sort()).toEqual(['Opciones', 'a', 'c'])
    expect([js.documentadas, js.total]).toEqual([1, 2])
    const antes = apiPy((r) => (r === 'pkg/__init__.py' ? '__all__ = ["saludar", "Cliente"]\ndef saludar(nombre, formal=False):\n    """Saluda."""\nclass Cliente:\n    pass\n' : null), 'pkg')
    const ahora = apiPy((r) => (r === 'pkg/__init__.py' ? 'def saludar(nombre, idioma):\n    return 1\n' : null), 'pkg')
    expect(cambiosQueRompen(antes, ahora)).toEqual(['«saludar» ya no acepta formal', '«saludar» ahora exige idioma', 'se quitó «Cliente»'])
    expect([subeMayor('1.4.2', '1.5.0'), subeMayor('1.4.2', '2.0.0'), subeMayor('0.3.1', '0.4.0'), subeMayor('0.3.1', '0.3.2')]).toEqual([false, true, true, false])
  })
  it('lee tgz en memoria sin seguir rutas con «..»', () => {
    const m = leerTar(armarTgz({ 'package/a.txt': 'hola', '../escape.txt': 'no' }))
    expect([...m.keys()]).toEqual(['package/a.txt'])
  })
  it('npm sin armar el paquete: versión, CHANGELOG, tipos, procedencia y cambios que rompen', async () => {
    const cache = nueva()
    const traer = registroFalso({ 'mi-lib': ANTERIOR_NPM })
    const bueno = await reglasBibliotecas(nueva(NPM_BUENO), { traer, cache, correr: false })
    const malo = await reglasBibliotecas(nueva(NPM_MALO), { traer, cache, correr: false })
    comparar(bueno, malo,
      ['BIB-01', 'BIB-02', 'BIB-04', 'BIB-06', 'BIB-07', 'BIB-09', 'BIB-10', 'BIB-11', 'BIB-12', 'BIB-14', 'BIB-15', 'BIB-17', 'BIB-18', 'BIB-27', 'BIB-29', 'BIB-30', 'BIB-34', 'BIB-36', 'BIB-37'],
      ['BIB-01', 'BIB-02', 'BIB-04', 'BIB-09', 'BIB-11', 'BIB-12', 'BIB-14', 'BIB-17', 'BIB-18', 'BIB-27', 'BIB-29', 'BIB-34', 'BIB-36', 'BIB-37'])
    expect(ver(malo, 'BIB-11').donde).toEqual(['se quitó «sumar»'])
    expect(ver(bueno, 'BIB-20').estado).toBe('sin-medir')
  })
  it('una versión mayor que quita algo: bien si estaba obsoleto y trae guía', async () => {
    const cache = nueva()
    const antes = { ...ANTERIOR_NPM, archivos: { ...ANTERIOR_NPM.archivos, 'index.d.ts': `${DTS_ANTES}/** @deprecated usa sumar */\nexport declare function vieja(): void;\n` } }
    const conGuia = await reglasBibliotecas(nueva({ ...NPM_BUENO, 'package.json': JSON.stringify({ ...PKG_BUENO, version: '2.0.0' }), 'MIGRATION.md': '# De 1 a 2' }), { traer: registroFalso({ 'mi-lib': antes }), cache, correr: false })
    expect([ver(conGuia, 'BIB-11').estado, ver(conGuia, 'BIB-12').estado, ver(conGuia, 'BIB-13').estado]).toEqual(['cumple', 'cumple', 'cumple'])
    const sinAviso = await reglasBibliotecas(nueva({ ...NPM_BUENO, 'package.json': JSON.stringify({ ...PKG_BUENO, version: '2.0.0' }) }), { traer: registroFalso({ 'mi-lib': { ...ANTERIOR_NPM, archivos: { ...ANTERIOR_NPM.archivos, 'index.d.ts': `${DTS_ANTES}export declare function vieja(): void;\n` } } }), cache: nueva(), correr: false })
    expect([ver(sinAviso, 'BIB-12').estado, ver(sinAviso, 'BIB-13').estado]).toEqual(['falta', 'falta'])
  })
  it('tipos mezclados para CJS y ESM, versión rara y dependencias sin rango', async () => {
    const rs = await reglasBibliotecas(nueva({ 'package.json': JSON.stringify({ name: 'x', version: '1.0', exports: { '.': { types: './i.d.ts', import: './i.mjs', require: './i.cjs' } }, dependencies: { a: '*', b: '1.2.3', c: 'github:x/y', d: '^2.0.0' } }) }), { sinInternet: true, correr: false })
    expect([ver(rs, 'BIB-07').estado, ver(rs, 'BIB-10').estado, ver(rs, 'BIB-30').estado]).toEqual(['falta', 'falta', 'falta'])
    expect(ver(rs, 'BIB-30').donde).toHaveLength(3)
    expect(ver(rs, 'BIB-11').estado).toBe('sin-medir')
  })
  it('Python: parámetros quitados en un parche, py.typed, requires-python y dependencias sin límite', async () => {
    const cache = nueva()
    const traer = registroFalso({ 'mi-paquete': { eco: 'pypi', version: '1.0.0', minimo: '>=3.9', archivos: { 'src/mi_paquete/__init__.py': '"""Paquete."""\n__all__ = ["saludar"]\ndef saludar(nombre, formal=False):\n    """Saluda."""\n    return nombre\n' } } })
    const pyproject = (extra: string) => `[build-system]\nrequires = ["hatchling"]\nbuild-backend = "hatchling.build"\n[project]\nname = "mi-paquete"\nversion = "1.0.1"\ndescription = "Saludos"\nlicense = "MIT"\n${extra}\n`
    const bueno = await reglasBibliotecas(nueva({ 'pyproject.toml': pyproject('requires-python = ">=3.9"\ndependencies = ["requests>=2.28,<3"]\n[project.urls]\nRepository = "https://github.com/ana/mi-paquete"'), 'src/mi_paquete/__init__.py': '"""Paquete."""\n__all__ = ["saludar"]\ndef saludar(nombre: str, formal: bool = False, idioma: str = "es") -> str:\n    """Saluda."""\n    return nombre\n', 'src/mi_paquete/py.typed': '', 'README.md': '```\npip install mi-paquete\n```\n```python\nfrom mi_paquete import saludar\n```\n' }), { traer, cache, correr: false })
    const malo = await reglasBibliotecas(nueva({ 'pyproject.toml': pyproject('dependencies = ["requests", "click==8.1.7"]'), 'src/mi_paquete/__init__.py': 'def saludar(nombre: str) -> str:\n    return nombre\n', 'README.md': 'pip install otro\n' }), { traer, cache, correr: false })
    comparar(bueno, malo, ['BIB-01', 'BIB-02', 'BIB-04', 'BIB-06', 'BIB-10', 'BIB-11', 'BIB-14', 'BIB-15', 'BIB-27', 'BIB-30', 'BIB-36'], ['BIB-01', 'BIB-02', 'BIB-04', 'BIB-06', 'BIB-11', 'BIB-15', 'BIB-27', 'BIB-30'])
    expect(ver(malo, 'BIB-11').donde).toEqual(['«saludar» ya no acepta formal'])
  })
})

describe.runIf(puedeUsarEncierro())('bibliotecas: el paquete armado, en un proyecto limpio y encerrado', () => {
  it('npm: se instala, carga en CJS y ESM, y no se deja contaminar; el malo trae claves, no carga «bin» y contamina', async () => {
    const traer = registroFalso({ 'mi-lib': ANTERIOR_NPM })
    const bueno = await reglasBibliotecas(nueva(NPM_BUENO), { traer, cache: nueva() })
    const malo = await reglasBibliotecas(nueva(NPM_MALO), { traer, cache: nueva() })
    comparar(bueno, malo, ['BIB-20', 'BIB-25', 'BIB-26', 'BIB-28', 'BIB-29', 'BIB-32'], ['BIB-25', 'BIB-26', 'BIB-28', 'BIB-32'])
    expect(ver(malo, 'BIB-20').estado).toBe('cumple')
    expect(ver(malo, 'BIB-25').donde).toEqual(['mezclar'])
    expect(ver(malo, 'BIB-26').donde!.join(' ')).toMatch(/claves\.pem[\s\S]*LICENSE/)
  }, 120_000)
  it('npm: si lo declarado no viene en el paquete, no se puede importar', async () => {
    const rs = await reglasBibliotecas(nueva({ 'package.json': JSON.stringify({ name: 'roto', version: '1.0.0', main: 'dist/index.js' }), 'src/index.js': 'module.exports = 1\n', LICENSE: 'MIT' }), { sinInternet: true })
    expect([ver(rs, 'BIB-20').estado, ver(rs, 'BIB-28').estado]).toEqual(['falta', 'falta'])
  }, 60_000)
})
