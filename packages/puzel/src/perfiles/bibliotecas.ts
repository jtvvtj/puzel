/**
 * Bibliotecas y paquetes (docs/reglas/bibliotecas.md), primero JavaScript/TypeScript (npm) y Python (PyPI).
 *
 * Qué hace:
 *   - lee los archivos del paquete (manifiesto, README, CHANGELOG, SECURITY.md, workflows);
 *   - baja la versión anterior publicada del registro (APIs públicas de npm y PyPI) a una caché y la lee en memoria,
 *     sin extraerla al disco;
 *   - compara la API pública (una comparación propia de nombres exportados y, en Python, de parámetros: API Extractor y
 *     griffe quedan para cuando estén como herramientas) para ver cambios que rompen sin subir la versión mayor;
 *   - arma el paquete y lo instala en un proyecto consumidor limpio y encerrado (npm pack / uv build), y lo importa
 *     como lo haría otro programa (CJS y ESM, o un venv nuevo). Ahí también prueba la contaminación de prototipos.
 * Nada se instala en el sistema; todo lo que se corre va encerrado y sin scripts de instalación.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { leer, listar, toml } from './detectar'
import { DESCARGAS, encerrado, herramienta, puedeUsarEncierro, raizPerfiles, type OpcEncierro, type Salida } from './herramientas'
import { constructor } from './estaticas/codigo'
import { leerTar } from './estaticas/tar'
import type { ReglaPerfil } from './tipos'
import { compararVersiones } from './universales'

const BP = 'https://www.bestpractices.dev/es/criteria/0'
export const META_BIB = {
  'BIB-01': { regla: 'Está claro qué es público y qué es interno', porque: 'Si todo es público, cualquier cambio rompe a alguien.', enlace: 'https://semver.org/lang/es/' },
  'BIB-02': { regla: 'Cada función o clase pública tiene documentación', porque: 'Una función sin explicar se usa mal.', enlace: `${BP}#0.documentation_interface` },
  'BIB-04': { regla: 'El README dice cómo instalarla, con su nombre real, y un ejemplo', porque: 'Si el nombre del README no es el del registro, la gente instala otro paquete (o uno malicioso).', enlace: `${BP}#0.documentation_basics` },
  'BIB-06': { regla: 'Trae tipos (TypeScript o py.typed)', porque: 'Sin tipos, el editor y la IA adivinan cómo se usa.', enlace: 'https://typing.python.org/en/latest/spec/distributing.html' },
  'BIB-07': { regla: 'Los tipos corresponden al módulo de verdad (CJS y ESM)', porque: 'Tipos de ESM usados en CJS compilan pero fallan al correr.', enlace: 'https://github.com/arethetypeswrong/arethetypeswrong.github.io' },
  'BIB-09': { regla: 'Hay pruebas de los tipos', porque: 'Un cambio en un tipo puede romper a todos sin que ninguna prueba normal falle.', enlace: 'https://vitest.dev/guide/testing-types' },
  'BIB-10': { regla: 'Usa versiones semánticas', porque: 'Los instaladores deciden qué actualizar solos según ese número.', enlace: 'https://semver.org/lang/es/' },
  'BIB-11': { regla: 'Ningún cambio que rompe en una versión menor o parche', porque: 'Es la regla de las bibliotecas: actualizar no puede romper un programa.', enlace: 'https://semver.org/lang/es/' },
  'BIB-12': { regla: 'Antes de quitar algo, se avisa que está obsoleto', porque: 'Da tiempo a quien la usa para adaptarse.', enlace: 'https://semver.org/lang/es/#cómo-debo-manejar-la-obsolescencia-de-funcionalidades' },
  'BIB-13': { regla: 'Las versiones mayores traen guía para actualizar', porque: 'Sin guía, la gente se queda en la versión vieja, con sus fallas.', enlace: 'https://github.com/axios/axios/blob/v1.x/MIGRATION_GUIDE.md' },
  'BIB-14': { regla: 'Subir la versión mínima del lenguaje se trata como cambio importante', porque: 'Quien está en una versión vieja recibe de pronto un paquete que no funciona.', enlace: 'https://doc.rust-lang.org/cargo/reference/semver.html' },
  'BIB-15': { regla: 'Dice qué versión mínima del lenguaje necesita', porque: 'Declarar 3.8 y usar algo de 3.12 rompe a los de 3.8.', enlace: 'https://packaging.python.org/en/latest/specifications/core-metadata/#requires-python' },
  'BIB-17': { regla: 'El CHANGELOG nombra cada versión publicada', porque: 'Quien actualiza necesita saber qué cambió.', enlace: `${BP}#0.release_notes` },
  'BIB-18': { regla: 'El CHANGELOG marca lo que rompe y lo de seguridad', porque: 'Los arreglos de seguridad tienen que ser fáciles de ver para actualizar rápido.', enlace: `${BP}#0.release_notes_vulns` },
  'BIB-20': { regla: 'El paquete armado se instala y se importa en un proyecto limpio', porque: 'Es común publicar un paquete al que le faltan archivos: funciona en la carpeta, no en el registro.', enlace: 'https://github.com/date-fns/date-fns/tree/main/.github/workflows' },
  'BIB-25': { regla: 'No se deja contaminar con «__proto__»', porque: 'La contaminación de prototipos fue de las fallas más repetidas en bibliotecas de JavaScript.', enlace: 'https://github.com/lodash/lodash/blob/main/threat-model.md' },
  'BIB-26': { regla: 'El paquete trae solo lo necesario (con LICENSE y sin claves)', porque: 'Un paquete con claves dentro es una filtración pública; sin LICENSE nadie puede usarlo.', enlace: 'https://docs.npmjs.com/cli/v11/configuring-npm/package-json#files' },
  'BIB-27': { regla: 'Los datos del paquete están completos', porque: 'Sin repositorio declarado no se puede verificar de dónde viene ni avisar fallas.', enlace: 'https://github.com/publint/publint' },
  'BIB-28': { regla: '«exports», «main» y «bin» apuntan a archivos que existen y cargan', porque: 'Un «exports» mal escrito hace que el paquete «no exista» para algunos.', enlace: 'https://nodejs.org/api/packages.html#package-entry-points' },
  'BIB-29': { regla: 'Dice si tiene efectos al importarse, y no toca lo global', porque: 'Una biblioteca que al importarse cambia cosas globales sorprende y es un riesgo.', enlace: 'https://webpack.js.org/guides/tree-shaking/#mark-the-file-as-side-effect-free' },
  'BIB-30': { regla: 'Las dependencias van en rangos, ni fijas ni abiertas', porque: 'Fijar exacto duplica paquetes en quien la usa; sin límite, cualquier versión futura la rompe.', enlace: 'https://doc.rust-lang.org/cargo/reference/specifying-dependencies.html' },
  'BIB-32': { regla: 'El tamaño no crece de golpe', porque: 'Un tamaño que se duplica suele ser un archivo de más o una dependencia pesada nueva.', enlace: 'https://github.com/axios/axios/tree/v1.x/.github/workflows' },
  'BIB-34': { regla: 'Se publica desde la revisión automática (CI), con procedencia', porque: 'Si se publica desde el computador del autor, robarle la cuenta basta para publicar malware.', enlace: 'https://docs.npmjs.com/generating-provenance-statements' },
  'BIB-36': { regla: 'No ejecuta código al instalarse', porque: 'Los scripts de instalación son el camino preferido de los paquetes maliciosos.', enlace: 'https://docs.npmjs.com/cli/v11/using-npm/scripts#best-practices' },
  'BIB-37': { regla: 'Dice qué versiones mantiene y cómo avisar fallas', porque: 'Quien usa la 2.x necesita saber si va a recibir arreglos.', enlace: 'https://github.com/ossf/scorecard/blob/main/docs/checks.md#security-policy' },
}
const r = constructor(META_BIB)

// ---------------------------------------------------------------- qué paquete es

export type Ecosistema = 'npm' | 'pypi'
interface Pkg {
  name?: string
  version?: string
  private?: boolean
  description?: string
  license?: string
  repository?: unknown
  type?: string
  main?: string
  module?: string
  types?: string
  typings?: string
  exports?: unknown
  bin?: unknown
  files?: string[]
  scripts?: Record<string, string>
  engines?: Record<string, string>
  sideEffects?: unknown
  dependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
}
export interface Biblioteca {
  eco: Ecosistema
  nombre: string
  version: string
  pkg: Pkg
  /** Python: [project] de pyproject.toml (claves simples) y el texto completo. */
  py: Record<string, string>
  pyTexto: string
  /** Python: carpeta del paquete importable (p. ej. src/mi_paquete). */
  modulo: string | null
  lista: string[]
}

const normalizarPy = (n: string) => n.toLowerCase().replace(/[-_.]+/g, '-')
export function biblioteca(dir: string, lista = listar(dir)): Biblioteca | null {
  let pkg: Pkg = {}
  try {
    pkg = JSON.parse(leer(dir, 'package.json') ?? 'null') ?? {}
  } catch {}
  if (pkg.name && pkg.private !== true && (pkg.exports || pkg.main || pkg.module || pkg.types || !existsSync(join(dir, 'pyproject.toml'))))
    return { eco: 'npm', nombre: pkg.name, version: pkg.version ?? '', pkg, py: {}, pyTexto: '', modulo: null, lista }
  const pyTexto = leer(dir, 'pyproject.toml') ?? ''
  const t = toml(pyTexto)
  const project = t.get('project')?.[0] ?? t.get('tool.poetry')?.[0] ?? {}
  const setup = leer(dir, 'setup.py') ?? ''
  const nombre = project.name ?? /\bname\s*=\s*["']([\w.-]+)["']/.exec(setup)?.[1] ?? /^name\s*=\s*([\w.-]+)/m.exec(leer(dir, 'setup.cfg') ?? '')?.[1]
  if (!nombre) return null
  const mod = nombre.replace(/[-.]/g, '_').toLowerCase()
  const inits = lista.filter((f) => /(^|\/)__init__\.py$/.test(f) && f.split('/').length <= 3 && !/^(tests?|docs?|examples?)\//.test(f))
  const modulo = [`src/${mod}`, mod].find((m) => lista.includes(`${m}/__init__.py`)) ?? inits.map((f) => f.replace(/\/__init__\.py$/, '')).sort((a, b) => a.split('/').length - b.split('/').length)[0] ?? null
  let version = project.version ?? /\bversion\s*=\s*["']([^"']+)["']/.exec(setup)?.[1] ?? ''
  if (!version && modulo) version = /^__version__\s*=\s*["']([^"']+)["']/m.exec(leer(dir, `${modulo}/__init__.py`) ?? '')?.[1] ?? /^__version__\s*=\s*["']([^"']+)["']/m.exec(leer(dir, `${modulo}/_version.py`) ?? leer(dir, `${modulo}/__about__.py`) ?? '')?.[1] ?? ''
  return { eco: 'pypi', nombre, version, pkg: {}, py: project, pyTexto, modulo, lista }
}

// ---------------------------------------------------------------- el registro (npm y PyPI)

export type Traer = (url: string) => Promise<Buffer | null>
const traerDeInternet: Traer = async (url) => {
  const x = await fetch(url, { headers: { accept: url.includes('registry.npmjs.org') && !url.endsWith('.tgz') ? 'application/vnd.npm.install-v1+json; q=1.0, application/json' : '*/*', 'user-agent': 'puzel' }, signal: AbortSignal.timeout(60_000), redirect: 'follow' }).catch(() => null)
  if (!x?.ok) return null
  const b = Buffer.from(await x.arrayBuffer())
  return b.length > 150 * 1024 * 1024 ? null : b
}
export interface Publicada {
  version: string
  /** Archivos de esa versión (en memoria; rutas sin la carpeta de arriba). */
  archivos: Map<string, Buffer>
  tamano: number | null
  /** Versión mínima del lenguaje que declaraba. */
  minimo: string | null
  atestada: boolean
}
export interface Registro {
  versiones: string[]
  anterior: Publicada | null
  /** La última publicada tiene atestación de procedencia (npm). */
  ultimaAtestada: boolean | null
  motivo?: string
}
const esEstable = (v: string) => /^\d+(\.\d+)*$/.test(v.replace(/^v/, ''))
async function deCache(cache: string, clave: string, traer: Traer, url: string): Promise<Buffer | null> {
  const f = join(cache, clave.replace(/[^\w.@-]/g, '_'))
  try {
    return readFileSync(f)
  } catch {}
  const b = await traer(url)
  if (b) {
    mkdirSync(cache, { recursive: true })
    writeFileSync(`${f}.tmp`, b)
    renameSync(`${f}.tmp`, f)
  }
  return b
}
/** Lista de versiones publicadas y la anterior a `version`, bajada a la caché. */
export async function registro(b: Biblioteca, traer: Traer, cache: string): Promise<Registro> {
  if (b.eco === 'npm') {
    const meta = await traer(`https://registry.npmjs.org/${b.nombre.replace('/', '%2f')}`)
    if (!meta) return { versiones: [], anterior: null, ultimaAtestada: null, motivo: 'No está publicada en npm (o no hay internet).' }
    const j = JSON.parse(meta.toString('utf8')) as { versions?: Record<string, { dist?: { tarball?: string; unpackedSize?: number; attestations?: unknown }; engines?: Record<string, string> }>; 'dist-tags'?: { latest?: string } }
    const versiones = Object.keys(j.versions ?? {}).sort(compararVersiones)
    const ultima = j['dist-tags']?.latest
    const ultimaAtestada = ultima ? Boolean(j.versions?.[ultima]?.dist?.attestations) : null
    const ant = versiones.filter((v) => esEstable(v) && (!b.version || compararVersiones(v, b.version) < 0)).pop()
    if (!ant) return { versiones, anterior: null, ultimaAtestada, motivo: 'No hay una versión anterior publicada.' }
    const v = j.versions![ant]!
    const tgz = v.dist?.tarball ? await deCache(join(cache, 'npm'), `${b.nombre}@${ant}.tgz`, traer, v.dist.tarball) : null
    if (!tgz) return { versiones, anterior: null, ultimaAtestada, motivo: 'No pude bajar la versión anterior.' }
    const archivos = new Map([...leerTar(tgz)].map(([k, x]) => [k.replace(/^[^/]+\//, ''), x]))
    return { versiones, ultimaAtestada, anterior: { version: ant, archivos, tamano: v.dist?.unpackedSize ?? [...archivos.values()].reduce((s, x) => s + x.length, 0), minimo: v.engines?.node ?? null, atestada: Boolean(v.dist?.attestations) } }
  }
  const meta = await traer(`https://pypi.org/pypi/${encodeURIComponent(b.nombre)}/json`)
  if (!meta) return { versiones: [], anterior: null, ultimaAtestada: null, motivo: 'No está publicada en PyPI (o no hay internet).' }
  const j = JSON.parse(meta.toString('utf8')) as { releases?: Record<string, { packagetype?: string; url?: string; size?: number; requires_python?: string | null; filename?: string; yanked?: boolean }[]> }
  const versiones = Object.keys(j.releases ?? {}).filter((v) => j.releases![v]!.length).sort(compararVersiones)
  const ant = versiones.filter((v) => esEstable(v) && (!b.version || compararVersiones(v, b.version) < 0)).pop()
  if (!ant) return { versiones, anterior: null, ultimaAtestada: null, motivo: 'No hay una versión anterior publicada.' }
  const sdist = j.releases![ant]!.find((x) => x.packagetype === 'sdist' && /\.tar\.gz$/.test(x.url ?? ''))
  if (!sdist?.url) return { versiones, anterior: null, ultimaAtestada: null, motivo: 'La versión anterior no tiene el código publicado (sdist).' }
  const tgz = await deCache(join(cache, 'pypi'), sdist.filename ?? `${b.nombre}-${ant}.tar.gz`, traer, sdist.url)
  if (!tgz) return { versiones, anterior: null, ultimaAtestada: null, motivo: 'No pude bajar la versión anterior.' }
  const archivos = new Map([...leerTar(tgz)].map(([k, x]) => [k.replace(/^[^/]+\//, ''), x]))
  return { versiones, ultimaAtestada: null, anterior: { version: ant, archivos, tamano: sdist.size ?? null, minimo: sdist.requires_python ?? null, atestada: false } }
}

// ---------------------------------------------------------------- la API pública (comparación propia)

type Leer = (rel: string) => string | null
export interface Api {
  /** nombre → firma (Python: parámetros; JS: tipo de declaración). */
  nombres: Map<string, string>
  /** Nombres marcados como obsoletos. */
  obsoletos: Set<string>
  /** Declaraciones públicas con y sin documentación. */
  documentadas: number
  total: number
  sinDoc: string[]
  desde: string[]
}
const nuevaApi = (): Api => ({ nombres: new Map(), obsoletos: new Set(), documentadas: 0, total: 0, sinDoc: [], desde: [] })

/** Las rutas de entrada que declara package.json, por subruta («.», «./utils»). Prefiere los tipos. */
export function entradasJs(pkg: Pkg): Map<string, string[]> {
  const fuera = new Map<string, string[]>()
  const juntar = (x: unknown, acc: string[]) => {
    if (typeof x === 'string') acc.push(x)
    else if (Array.isArray(x)) x.forEach((y) => juntar(y, acc))
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (k !== 'default' || !acc.length) juntar(v, acc)
  }
  const ex = pkg.exports
  if (typeof ex === 'string' || Array.isArray(ex)) fuera.set('.', ((a: string[]) => (juntar(ex, a), a))([]))
  else if (ex && typeof ex === 'object') {
    const claves = Object.keys(ex)
    if (claves.some((k) => k.startsWith('.'))) {
      for (const [k, v] of Object.entries(ex)) if (!k.includes('*') && k !== './package.json') fuera.set(k, ((a: string[]) => (juntar(v, a), a))([]))
    } else fuera.set('.', ((a: string[]) => (juntar(ex, a), a))([]))
  }
  const raiz = fuera.get('.')
  const tiposRaiz = pkg.types ?? pkg.typings
  if (raiz && tiposRaiz && !raiz.some((x) => /\.d\.(m|c)?ts$/.test(x))) raiz.unshift(tiposRaiz)
  if (!fuera.has('.')) {
    const a = [pkg.types, pkg.typings, pkg.module, pkg.main].filter((x): x is string => Boolean(x))
    fuera.set('.', a.length ? a : ['index.js'])
  }
  return fuera
}
const limpiarRuta = (p: string) => p.replace(/^\.\//, '')
function resolverJs(leerA: Leer, base: string, rel: string): string | null {
  const dir = base.split('/').slice(0, -1).join('/')
  const partes = `${dir ? `${dir}/` : ''}${rel}`.split('/')
  const pila: string[] = []
  for (const p of partes) p === '..' ? pila.pop() : p !== '.' && pila.push(p)
  const r0 = pila.join('/')
  const sinExt = r0.replace(/\.(m|c)?js$/, '')
  for (const c of [r0, `${sinExt}.d.ts`, `${sinExt}.d.mts`, `${sinExt}.d.cts`, `${sinExt}.ts`, `${sinExt}.tsx`, `${sinExt}.mts`, `${r0}.js`, `${r0}.mjs`, `${r0}/index.d.ts`, `${r0}/index.ts`, `${r0}/index.js`]) if (leerA(c) != null) return c
  return null
}
/** Si lo declarado no existe (paquete sin construir), se prueba el código fuente equivalente: dist/x.d.ts → src/x.ts. */
function existenteJs(leerA: Leer, ruta: string): string | null {
  const r0 = limpiarRuta(ruta)
  if (leerA(r0) != null) return r0
  const src = r0.replace(/^(dist|lib|build|out|esm|cjs|types)\/((esm|cjs|types)\/)?/, 'src/').replace(/\.d\.(m|c)?ts$|\.(m|c)?js$/, '')
  for (const c of [`${src}.ts`, `${src}.tsx`, `${src}.mts`, `${src}.js`, `${src}.mjs`, `${src}/index.ts`]) if (leerA(c) != null) return c
  return null
}
const DOCUMENTADO = /\*\/\s*(?:@\w+(?:\([^)]*\))?\s*)*$/
export function apiJs(leerA: Leer, pkg: Pkg): Api {
  const api = nuevaApi()
  const vistos = new Set<string>()
  const recorrer = (archivo: string, sub: string, prof: number) => {
    if (vistos.has(`${sub}|${archivo}`) || prof > 8) return
    vistos.add(`${sub}|${archivo}`)
    const t = leerA(archivo) ?? ''
    api.desde.push(archivo)
    const poner = (nombre: string, tipo: string, idx: number) => {
      const k = sub === '.' ? nombre : `${sub.replace(/^\.\//, '')}:${nombre}`
      api.nombres.set(k, tipo)
      const antes = t.slice(Math.max(0, idx - 2000), idx)
      if (/@deprecated/.test(antes.slice(antes.lastIndexOf('/**')))) api.obsoletos.add(k)
      if (tipo !== 'reexporta') {
        api.total++
        if (DOCUMENTADO.test(antes.trimEnd())) api.documentadas++
        else api.sinDoc.push(`${archivo}: ${nombre}`)
      }
    }
    for (const m of t.matchAll(/^[ \t]*export\s+(?:declare\s+)?(?:default\s+)?(?:abstract\s+)?(async\s+function\*?|function\*?|class|const|let|var|interface|type|enum|namespace)\s+(\w+)/gm)) poner(m[2]!, m[1]!.replace(/\s+/g, ' '), m.index!)
    for (const m of t.matchAll(/^[ \t]*export\s+(?:declare\s+)?default\s+(?!function|class|abstract|async)/gm)) poner('default', 'default', m.index!)
    for (const m of t.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}(\s*from\s*['"]([^'"]+)['"])?/g))
      for (const p of m[1]!.split(',').map((x) => x.trim()).filter(Boolean)) {
        const nombre = (/\bas\s+(\w+)$/.exec(p)?.[1] ?? p.replace(/^type\s+/, '')).trim()
        if (/^\w+$/.test(nombre)) poner(nombre, m[3] ? 'reexporta' : 'local', m.index!)
      }
    for (const m of t.matchAll(/export\s+\*\s+as\s+(\w+)\s+from/g)) poner(m[1]!, 'reexporta', m.index!)
    for (const m of t.matchAll(/export\s+\*\s+from\s*['"]([^'"]+)['"]/g)) {
      if (!m[1]!.startsWith('.')) continue
      const f = resolverJs(leerA, archivo, m[1]!)
      if (f) recorrer(f, sub, prof + 1)
    }
    // CommonJS
    for (const m of t.matchAll(/(?:module\.)?exports\.(\w+)\s*=/g)) poner(m[1]!, 'cjs', m.index!)
    const obj = /module\.exports\s*=\s*\{([^}]*)\}/.exec(t)
    if (obj) for (const p of obj[1]!.split(',').map((x) => x.split(':')[0]!.trim()).filter((x) => /^\w+$/.test(x))) poner(p, 'cjs', obj.index)
  }
  for (const [sub, rutas] of entradasJs(pkg)) {
    const tipos = rutas.find((x) => /\.d\.(m|c)?ts$/.test(x)) ?? rutas[0]
    const f = tipos ? existenteJs(leerA, tipos) ?? rutas.map((x) => existenteJs(leerA, x)).find(Boolean) ?? null : null
    if (f) recorrer(f, sub, 0)
  }
  return api
}
/** API de Python: lo que exporta el __init__ (con __all__ si está) y los parámetros de cada función. */
export function apiPy(leerA: Leer, modulo: string): Api {
  const api = nuevaApi()
  const init = `${modulo}/__init__.py`
  const t = leerA(init)
  if (t == null) return api
  api.desde.push(init)
  const todos = /^__all__\s*(?::\s*[\w\[\], ]+)?=\s*[[(]([\s\S]*?)[\])]/m.exec(t)
  const lista = todos ? [...todos[1]!.matchAll(/["'](\w+)["']/g)].map((m) => m[1]!) : null
  const defs = new Map<string, { firma: string; doc: boolean; obsoleto: boolean; archivo: string }>()
  const leerDefs = (archivo: string, texto: string) => {
    for (const m of texto.matchAll(/^(?:@[^\n]+\n)*(async\s+)?(def|class)\s+(\w+)\s*(\(([^)]*(?:\([^)]*\)[^)]*)*)\))?[^:\n]*:[^\n]*\n((?:[ \t]*\n)*[ \t]+(?:"""|'''|r"""|r'''))?/gm)) {
      const params = (m[5] ?? '').split(',').map((p) => p.trim()).filter((p) => p && p !== 'self' && p !== 'cls' && p !== '/' && p !== '*')
      const firma = m[2] === 'def' ? params.map((p) => (p.includes('=') ? `${p.split(/[:=]/)[0]!.trim()}?` : p.split(':')[0]!.trim())).join(',') : 'class'
      const cuerpo = texto.slice(m.index!, m.index! + 600)
      defs.set(m[3]!, { firma, doc: Boolean(m[6]), obsoleto: /@deprecated|DeprecationWarning|\.\.\s*deprecated::/.test(cuerpo), archivo })
    }
  }
  leerDefs(init, t)
  const importados = new Map<string, string>()
  for (const m of t.matchAll(/^from\s+(\.[\w.]*)\s+import\s+\(?([^)\n]*(?:\n[^)\n]*)*?)\)?$/gm)) {
    const sub = m[1]!.replace(/^\./, '').replace(/\./g, '/')
    const archivo = sub ? (leerA(`${modulo}/${sub}.py`) != null ? `${modulo}/${sub}.py` : `${modulo}/${sub}/__init__.py`) : init
    const texto = leerA(archivo)
    if (texto != null && archivo !== init) leerDefs(archivo, texto)
    for (const p of m[2]!.split(',').map((x) => x.trim()).filter(Boolean)) {
      const nombre = (/\bas\s+(\w+)$/.exec(p)?.[1] ?? p).trim()
      if (/^\w+$/.test(nombre)) importados.set(nombre, p.split(/\s+as\s+/)[0]!.trim())
    }
  }
  for (const m of t.matchAll(/^([A-Za-z]\w*)\s*(?::[^=\n]+)?=/gm)) if (!['__all__'].includes(m[1]!)) importados.set(m[1]!, m[1]!)
  const publicos = lista ?? [...new Set([...defs.keys(), ...importados.keys()])].filter((n) => !n.startsWith('_'))
  for (const n of publicos) {
    const d = defs.get(importados.get(n) ?? n)
    api.nombres.set(n, d?.firma ?? 'valor')
    if (d?.obsoleto) api.obsoletos.add(n)
    if (d) {
      api.total++
      if (d.doc) api.documentadas++
      else api.sinDoc.push(`${d.archivo}: ${n}`)
    }
  }
  return api
}
/** Qué se rompió de `antes` a `ahora`: nombres quitados y funciones con parámetros quitados o nuevos obligatorios. */
export function cambiosQueRompen(antes: Api, ahora: Api): string[] {
  const fuera: string[] = []
  for (const [n, f] of antes.nombres) {
    if (!ahora.nombres.has(n)) {
      fuera.push(`se quitó «${n}»`)
      continue
    }
    const g = ahora.nombres.get(n)!
    if (f.includes(',') || g.includes(',') || /^\w+\??$/.test(f)) {
      if (f === 'class' || f === 'valor' || g === 'class' || g === 'valor' || !/^[\w?,*]*$/.test(f + g)) continue
      const pa = f.split(',').filter(Boolean)
      const pb = g.split(',').filter(Boolean)
      const quitados = pa.map((p) => p.replace(/\?$/, '')).filter((p) => !p.startsWith('*') && !pb.some((q) => q.replace(/\?$/, '') === p) && !pb.some((q) => q.startsWith('**')))
      const nuevos = pb.filter((p) => !p.endsWith('?') && !p.startsWith('*') && !pa.some((q) => q.replace(/\?$/, '') === p))
      if (quitados.length) fuera.push(`«${n}» ya no acepta ${quitados.join(', ')}`)
      if (nuevos.length) fuera.push(`«${n}» ahora exige ${nuevos.join(', ')}`)
    }
  }
  return fuera
}
const semver = (v: string) => /^v?(\d+)\.(\d+)\.(\d+)/.exec(v)?.slice(1).map(Number) ?? /^v?(\d+)(?:\.(\d+))?/.exec(v)?.slice(1).map((x) => Number(x ?? 0)) ?? null
/** ¿De `a` a `b` sube la parte «mayor»? (en 0.x, la menor cuenta como mayor) */
export function subeMayor(a: string, b: string): boolean {
  const x = semver(a)
  const y = semver(b)
  if (!x || !y) return false
  if (y[0]! > x[0]!) return true
  return x[0] === 0 && y[0] === 0 && y[1]! > x[1]!
}
const minimo = (s: string | null | undefined) => {
  const m = /(?:>=?|\^|~|==)?\s*v?(\d+(?:\.\d+)?)/.exec(s ?? '')
  return m ? m[1]! : null
}

// ---------------------------------------------------------------- proyecto consumidor (encerrado)

export type Correr = (dir: string, cmd: string[], o: OpcEncierro) => Promise<Salida>
export interface Consumidor {
  /** Archivos que trae el paquete armado, con su tamaño. */
  archivos: { ruta: string; tam: number }[] | null
  tamano: number | null
  carga: Record<string, { cjs?: string; esm?: string; py?: string }> | null
  contamina: string[] | null
  globales: string[] | null
  motivo?: string
}
const SCRIPT_JS = `import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const [nombre, ...subs] = JSON.parse(process.argv[2])
const out = { carga: {}, contamina: [], globales: [] }
const antes = new Set(Object.getOwnPropertyNames(globalThis))
let mod = null
for (const s of subs) {
  const spec = s === '.' ? nombre : nombre + s.slice(1)
  const r = {}
  try { require(spec); r.cjs = 'ok' } catch (e) { r.cjs = String(e && (e.code || e.message)).slice(0, 160) }
  try { const m = await import(spec); r.esm = 'ok'; if (s === '.') mod = m } catch (e) { r.esm = String(e && (e.code || e.message)).slice(0, 160) }
  out.carga[s] = r
}
out.globales = Object.getOwnPropertyNames(globalThis).filter((k) => !antes.has(k))
const fns = new Map()
const vistas = new Set()
const poner = (k, v) => { if (typeof v === 'function' && !vistas.has(v)) { vistas.add(v); fns.set(k, v) } }
for (const [k, v] of Object.entries(mod ?? {})) poner(k, v)
for (const [k, v] of Object.entries(mod ?? {})) if (v && typeof v === 'object') for (const [k2, v2] of Object.entries(v)) poner(k === 'default' ? k2 : k + '.' + k2, v2)
const malo = () => JSON.parse('{"__proto__":{"puzelX":1},"constructor":{"prototype":{"puzelX":1}}}')
for (const [n, f] of [...fns].slice(0, 300)) {
  for (const args of [[{}, malo()], [malo()], [{}, {}, malo()], [{}, '__proto__.puzelX', 1], [{}, ['__proto__', 'puzelX'], 1], [{}, 'constructor.prototype.puzelX', 1]]) {
    try { const x = f(...args); if (x && typeof x.then === 'function') await Promise.race([x.catch(() => {}), new Promise((ok) => setTimeout(ok, 50))]) } catch {}
    if (({}).puzelX !== undefined) { out.contamina.push(n); delete Object.prototype.puzelX; break }
  }
}
console.log('PUZEL' + JSON.stringify(out))
process.exit(0)
`
const CONS = '.puzel-consumidor'
async function consumidorNpm(copia: string, b: Biblioteca, correr: Correr): Promise<Consumidor> {
  const c = join(copia, CONS)
  rmSync(c, { recursive: true, force: true })
  mkdirSync(c)
  const env = { npm_config_cache: join(copia, '.puzel-cache', 'npm'), npm_config_update_notifier: 'false', npm_config_fund: 'false', npm_config_audit: 'false' }
  const pack = await correr(copia, ['npm', 'pack', '--ignore-scripts', '--json', '--pack-destination', CONS], { prestada: 'node', env, timeout: 120_000 })
  let info: { filename?: string; files?: { path: string; size: number }[]; unpackedSize?: number } = {}
  try {
    info = (JSON.parse(pack.salida.slice(pack.salida.indexOf('['))) as (typeof info)[])[0] ?? {}
  } catch {}
  if (pack.codigo !== 0 || !info.filename) return { archivos: null, tamano: null, carga: null, contamina: null, globales: null, motivo: `No pude armar el paquete con «npm pack»${pack.vencido ? ' (tardó demasiado)' : ''}.` }
  const archivos = (info.files ?? []).map((f) => ({ ruta: f.path, tam: f.size }))
  writeFileSync(join(c, 'package.json'), JSON.stringify({ name: 'consumidor-puzel', version: '1.0.0', private: true }))
  writeFileSync(join(c, 'prueba.mjs'), SCRIPT_JS)
  const conDeps = Object.keys(b.pkg.dependencies ?? {}).length > 0
  const inst = await correr(c, ['npm', 'install', '--ignore-scripts', '--no-audit', '--no-fund', '--omit=dev', `./${info.filename.split('/').pop()}`], { prestada: 'node', env, red: conDeps, timeout: 300_000 })
  if (inst.codigo !== 0) return { archivos, tamano: info.unpackedSize ?? null, carga: null, contamina: null, globales: null, motivo: `El paquete armado no se pudo instalar en un proyecto limpio${conDeps ? ' (¿hay internet?)' : ''}.` }
  const subs = [...entradasJs(b.pkg).keys()]
  const x = await correr(c, ['node', 'prueba.mjs', JSON.stringify([b.nombre, ...subs])], { prestada: 'node', env, timeout: 90_000 })
  const linea = x.salida.split('\n').find((l) => l.startsWith('PUZEL'))
  if (!linea) return { archivos, tamano: info.unpackedSize ?? null, carga: null, contamina: null, globales: null, motivo: x.vencido ? 'Usar el paquete tardó demasiado.' : 'No pude usar el paquete en el proyecto de prueba.' }
  const j = JSON.parse(linea.slice(5)) as { carga: Consumidor['carga']; contamina: string[]; globales: string[] }
  return { archivos, tamano: info.unpackedSize ?? null, carga: j.carga, contamina: j.contamina, globales: j.globales }
}
async function consumidorPy(copia: string, b: Biblioteca, correr: Correr): Promise<Consumidor> {
  const vacio = (motivo: string): Consumidor => ({ archivos: null, tamano: null, carga: null, contamina: null, globales: null, motivo })
  if (!('uv' in DESCARGAS)) return vacio('Todavía no tengo uv para armar paquetes de Python.')
  let uv: string
  try {
    uv = await herramienta('uv' as never)
  } catch (e) {
    return vacio(e instanceof Error ? e.message : 'No pude preparar uv.')
  }
  const c = join(copia, CONS)
  rmSync(c, { recursive: true, force: true })
  mkdirSync(c)
  const env = { UV_CACHE_DIR: join(copia, '.puzel-cache', 'uv'), UV_NO_CONFIG: '1', UV_PYTHON_DOWNLOADS: 'never', UV_LINK_MODE: 'copy' }
  const armado = await correr(copia, [uv, 'build', '--wheel', '--out-dir', `${CONS}/dist`, '--python', 'python3'], { env, red: true, timeout: 300_000 })
  const rueda = armado.codigo === 0 ? listar(join(c, 'dist')).find((f) => f.endsWith('.whl')) : null
  if (!rueda) return vacio('No pude armar el paquete de Python (uv build).')
  const lista = await correr(c, ['python3', '-I', '-c', 'import zipfile,json,sys;print(json.dumps([[i.filename,i.file_size] for i in zipfile.ZipFile(sys.argv[1]).infolist()]))', `dist/${rueda}`], { env, timeout: 60_000 })
  let archivos: { ruta: string; tam: number }[] | null = null
  try {
    archivos = (JSON.parse(lista.salida) as [string, number][]).map(([ruta, tam]) => ({ ruta, tam }))
  } catch {}
  const venv = await correr(c, [uv, 'venv', '.venv', '--python', 'python3', '--quiet'], { env, timeout: 120_000 })
  const inst = venv.codigo === 0 ? await correr(c, [uv, 'pip', 'install', '--python', '.venv/bin/python', `dist/${rueda}`, '--quiet'], { env, red: true, timeout: 300_000 }) : venv
  const tamano = archivos ? archivos.reduce((s, a) => s + a.tam, 0) : null
  if (inst.codigo !== 0) return { ...vacio('El paquete armado no se pudo instalar en un entorno limpio (¿hay internet?).'), archivos, tamano }
  const mod = (b.modulo ?? b.nombre).split('/').pop()!.replace(/-/g, '_')
  const x = await correr(c, ['.venv/bin/python', '-I', '-c', `import ${mod}`], { env, timeout: 60_000 })
  return { archivos, tamano, carga: { '.': { py: x.codigo === 0 ? 'ok' : (x.error.trim().split('\n').pop() ?? 'error').slice(0, 160) } }, contamina: null, globales: null }
}

// ---------------------------------------------------------------- reglas

interface Datos {
  dir: string
  b: Biblioteca
  reg: Registro | null
  antes: Api | null
  ahora: Api
  cons: Consumidor | null
  leer: Leer
  changelog: { archivo: string; texto: string } | null
  workflows: string
}
const CHANGELOG = /^(CHANGELOG|CHANGES|HISTORY|NEWS|RELEASES?)(\.\w+)?$/i

function bib01(d: Datos): ReglaPerfil {
  if (d.b.eco === 'npm') return d.b.pkg.exports ? r('BIB-01', 'cumple', 'package.json dice qué se puede importar («exports»); lo demás queda interno.') : r('BIB-01', 'falta', 'Sin «exports» en package.json, cualquiera puede importar archivos internos y cualquier cambio interno los rompe. Agrega «exports» con lo público.')
  if (!d.b.modulo) return r('BIB-01', 'sin-medir', 'No encontré la carpeta del paquete (__init__.py).')
  const init = d.leer(`${d.b.modulo}/__init__.py`) ?? ''
  const internos = d.b.lista.filter((f) => f.startsWith(`${d.b.modulo}/_`) && !/__init__|__main__|__version__|_version|__about__/.test(f))
  return /^__all__\s*/m.test(init) || internos.length ? r('BIB-01', 'cumple', /^__all__/m.test(init) ? 'El paquete declara __all__.' : 'Los módulos internos empiezan con «_».') : r('BIB-01', 'falta', 'No se distingue lo público de lo interno. Declara __all__ en __init__.py o nombra los módulos internos con «_».')
}
function bib02(d: Datos): ReglaPerfil {
  if (!d.ahora.total) return r('BIB-02', 'sin-medir', 'No encontré declaraciones públicas que revisar.')
  const p = d.ahora.documentadas / d.ahora.total
  return p >= 0.9 ? r('BIB-02', 'cumple', `${d.ahora.documentadas} de ${d.ahora.total} elementos públicos tienen documentación.`) : r('BIB-02', 'falta', `Solo ${Math.round(p * 100)} % de lo público tiene documentación (${d.ahora.documentadas} de ${d.ahora.total}); se pide 90 %.`, d.ahora.sinDoc)
}
function bib04(d: Datos): ReglaPerfil {
  const readme = d.leer(d.b.lista.find((f) => /^readme(\.\w+)?$/i.test(f)) ?? 'README.md') ?? ''
  if (!readme) return r('BIB-04', 'falta', 'No hay README.')
  const n = d.b.nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  if (d.b.eco === 'npm') {
    const inst = new RegExp(`(npm (i|install|add)|pnpm (add|i)|yarn add|bun add|deno add npm:)\\s+(-[-\\w]+\\s+)*${n}(@[\\w.^~-]+)?(\\s|$|\`)`).test(readme)
    const usa = new RegExp(`(from\\s+['"]${n}(/[\\w./-]+)?['"]|require\\(\\s*['"]${n}(/[\\w./-]+)?['"]\\s*\\)|import\\s+['"]${n})`).test(readme)
    const faltan = [!inst && `el comando para instalar «${d.b.nombre}»`, !usa && 'un ejemplo que la importe'].filter(Boolean)
    return faltan.length ? r('BIB-04', 'falta', `Al README le falta ${faltan.join(' y ')}.`) : r('BIB-04', 'cumple', 'El README dice cómo instalarla con su nombre real y trae un ejemplo.')
  }
  const nn = normalizarPy(d.b.nombre)
  const insts = [...readme.matchAll(/(?:pip|pip3|uv pip|uv add|poetry add|pipx install|python -m pip)\s+(?:install\s+)?(?:-[-\w]+\s+)*["']?([\w.-]+)(?:\[[^\]]*\])?/g)].map((m) => normalizarPy(m[1]!))
  const mod = (d.b.modulo ?? d.b.nombre).split('/').pop()!.replace(/-/g, '_')
  const usa = new RegExp(`(^|\\n)\\s*(>>>\\s*)?(import|from)\\s+${mod}\\b`).test(readme)
  const faltan = [!insts.includes(nn) && `el comando para instalar «${d.b.nombre}»`, !usa && 'un ejemplo que la importe'].filter(Boolean)
  return faltan.length ? r('BIB-04', 'falta', `Al README le falta ${faltan.join(' y ')}.`) : r('BIB-04', 'cumple', 'El README dice cómo instalarla con su nombre real y trae un ejemplo.')
}
function bib06(d: Datos): ReglaPerfil {
  if (d.b.eco === 'npm') {
    const p = d.b.pkg
    const enExports = JSON.stringify(p.exports ?? '').includes('"types"') || /\.d\.(m|c)?ts"/.test(JSON.stringify(p.exports ?? ''))
    if (p.types || p.typings || enExports || d.b.lista.includes('index.d.ts')) return r('BIB-06', 'cumple', 'Declara sus tipos de TypeScript.')
    return r('BIB-06', 'falta', 'No trae tipos de TypeScript. Agrega «types» (o la condición «types» en «exports») con los .d.ts.')
  }
  if (!d.b.modulo) return r('BIB-06', 'sin-medir', 'No encontré la carpeta del paquete.')
  const anotado = d.b.lista.filter((f) => f.startsWith(`${d.b.modulo}/`) && f.endsWith('.py')).slice(0, 50).some((f) => /def \w+\([^)]*:\s*\w[^)]*\)\s*->/.test(d.leer(f) ?? ''))
  if (d.b.lista.includes(`${d.b.modulo}/py.typed`)) return r('BIB-06', 'cumple', 'Incluye py.typed: los editores usan sus tipos.')
  return r('BIB-06', 'falta', anotado ? 'El código tiene tipos pero falta el archivo py.typed: sin él, los editores los ignoran.' : 'No trae tipos (ni anotaciones ni py.typed).')
}
function bib07(d: Datos): ReglaPerfil {
  if (d.b.eco !== 'npm') return r('BIB-07', 'sin-medir', 'Solo aplica a paquetes de npm.')
  const ex = d.b.pkg.exports
  const conds: Record<string, unknown>[] = []
  const juntar = (x: unknown) => {
    if (x && typeof x === 'object' && !Array.isArray(x)) {
      const o = x as Record<string, unknown>
      if ('import' in o || 'require' in o) conds.push(o)
      else Object.values(o).forEach(juntar)
    }
  }
  juntar(ex)
  if (!conds.length) return d.b.pkg.types || d.b.pkg.typings ? r('BIB-07', 'cumple', 'Un solo formato de módulo, con sus tipos.') : r('BIB-07', 'sin-medir', 'No declara tipos para revisar.')
  const malos: string[] = []
  for (const o of conds) {
    const imp = JSON.stringify(o.import ?? '')
    const req = JSON.stringify(o.require ?? '')
    if (!imp || !req || imp === req) continue
    const tiposArriba = typeof o.types === 'string'
    const tiposDentro = /"types"/.test(imp) && /"types"/.test(req)
    if (tiposArriba && !tiposDentro && !/\.d\.cts"/.test(req) && !/\.d\.mts"/.test(imp)) malos.push(`un solo archivo de tipos (${o.types as string}) para «import» y «require»`)
    if (o.types !== undefined && Object.keys(o).indexOf('types') > 0) malos.push('«types» no va primero entre las condiciones (Node y TypeScript leen en orden)')
  }
  return malos.length ? r('BIB-07', 'falta', 'Los tipos de CommonJS y de ESM no están separados: compila pero puede fallar al correr. Da un .d.cts para «require» y un .d.mts (o .d.ts) para «import». (Revisión simple; «Are The Types Wrong?» queda para después.)', malos) : r('BIB-07', 'cumple', 'Cada formato (import y require) tiene sus propios tipos.')
}
function bib09(d: Datos): ReglaPerfil {
  if (bib06(d).estado !== 'cumple') return r('BIB-09', 'sin-medir', 'No trae tipos, así que no hay tipos que probar.')
  const pruebas = d.b.lista.filter((f) => /(^|\/)(tests?|__tests__|spec|typetests?|types?-tests?)\/|\.(test|spec|test-d)\.[cm]?[jt]sx?$|(^|\/)test_\w+\.py$/.test(f)).slice(0, 400)
  const si = d.b.lista.some((f) => /\.test-d\.ts$|(^|\/)(tsd|type-?tests?|dtslint)\//.test(f)) || pruebas.some((f) => /expectTypeOf|assertType|expectType<|@ts-expect-error|assert_type\(|reveal_type\(/.test(d.leer(f) ?? ''))
  return si ? r('BIB-09', 'cumple', 'Tiene pruebas de los tipos.') : r('BIB-09', 'falta', 'No hay pruebas de los tipos (expectTypeOf, tsd, @ts-expect-error; en Python, assert_type).')
}
function bib10(d: Datos): ReglaPerfil {
  const v = d.b.version
  if (!v) return d.b.eco === 'pypi' && /dynamic\s*=\s*\[[^\]]*version/.test(d.b.pyTexto) ? r('BIB-10', 'sin-medir', 'La versión se calcula al armar (por ejemplo desde git).') : r('BIB-10', 'falta', 'El paquete no declara su versión.')
  const ok = d.b.eco === 'npm' ? /^\d+\.\d+\.\d+(-[\w.-]+)?(\+[\w.-]+)?$/.test(v) : /^(\d+!)?\d+(\.\d+)*([-_.]?(a|b|c|rc|alpha|beta|pre|preview)\d*)?([-_.]?(post|rev|r)\d*)?([-_.]?dev\d*)?(\+[\w.]+)?$/i.test(v)
  return ok ? r('BIB-10', 'cumple', `Versión ${v}.`) : r('BIB-10', 'falta', `«${v}» no sigue ${d.b.eco === 'npm' ? 'MAYOR.MENOR.PARCHE' : 'el formato de versiones de Python (PEP 440)'}.`)
}
function bib11(d: Datos): ReglaPerfil {
  if (!d.reg?.anterior || !d.antes) return r('BIB-11', 'sin-medir', d.reg?.motivo ?? 'No consulté el registro esta vez.')
  if (!d.antes.nombres.size) return r('BIB-11', 'sin-medir', `No pude leer la API de la versión ${d.reg.anterior.version}.`)
  if (!d.ahora.nombres.size) return r('BIB-11', 'sin-medir', 'No pude leer la API de la versión actual (¿falta construirla?).')
  const rompe = cambiosQueRompen(d.antes, d.ahora)
  const ant = d.reg.anterior.version
  if (!rompe.length) return r('BIB-11', 'cumple', `Comparé con la ${ant}: no se quitó nada de lo público (${d.antes.nombres.size} nombres).`)
  if (subeMayor(ant, d.b.version)) return r('BIB-11', 'cumple', `Hay cambios que rompen respecto de la ${ant}, pero la versión ${d.b.version} sube la mayor, como corresponde.`, rompe)
  return r('BIB-11', 'falta', `Respecto de la ${ant} hay cambios que rompen a quien la usa, y la versión ${d.b.version || '(sin versión)'} no sube la parte mayor. Vuelve a ponerlos o publica como ${(semver(ant)?.[0] ?? 0) + (semver(ant)?.[0] === 0 ? 0 : 1)}.${semver(ant)?.[0] === 0 ? `${(semver(ant)?.[1] ?? 0) + 1}` : '0'}.0.`, rompe)
}
function bib12(d: Datos): ReglaPerfil {
  if (!d.reg?.anterior || !d.antes || !d.ahora.nombres.size) return r('BIB-12', 'sin-medir', d.reg?.motivo ?? 'No hay versión anterior con qué comparar.')
  const quitados = [...d.antes.nombres.keys()].filter((n) => !d.ahora.nombres.has(n))
  if (!quitados.length) return r('BIB-12', 'cumple', 'No se quitó nada respecto de la versión anterior.')
  const sinAviso = quitados.filter((n) => !d.antes!.obsoletos.has(n))
  return sinAviso.length ? r('BIB-12', 'falta', `Se quitaron cosas que en la ${d.reg.anterior.version} no estaban marcadas como obsoletas (@deprecated / DeprecationWarning). Márcalas una versión antes de quitarlas.`, sinAviso) : r('BIB-12', 'cumple', 'Lo que se quitó estaba marcado como obsoleto antes.')
}
function bib13(d: Datos): ReglaPerfil {
  const ant = d.reg?.anterior?.version
  if (!ant || !subeMayor(ant, d.b.version)) return r('BIB-13', 'sin-medir', 'Esta versión no sube la parte mayor.')
  const guia = d.b.lista.some((f) => /(^|\/)(MIGRAT\w*|UPGRAD\w*|migration[-_]guide\w*)(\.\w+)?$|(^|\/)codemods?\//i.test(f)) || new RegExp(`${d.b.version.replace(/\./g, '\\.')}[\\s\\S]{0,4000}?(breaking|incompatib|migra|upgrad)`, 'i').test(d.changelog?.texto ?? '')
  return guia ? r('BIB-13', 'cumple', 'La versión mayor trae guía para actualizar.') : r('BIB-13', 'falta', `La ${d.b.version} sube la versión mayor sin guía para actualizar. Agrega MIGRATION.md o una sección «Breaking changes» en el CHANGELOG.`)
}
const minimoActual = (d: Datos) => (d.b.eco === 'npm' ? d.b.pkg.engines?.node : d.b.py['requires-python'] ?? /python_requires\s*=\s*["']([^"']+)/.exec(d.leer('setup.py') ?? '')?.[1]) ?? null
function bib14(d: Datos): ReglaPerfil {
  const a = d.reg?.anterior
  if (!a) return r('BIB-14', 'sin-medir', d.reg?.motivo ?? 'No hay versión anterior con qué comparar.')
  const antes = minimo(a.minimo)
  const ahora = minimo(minimoActual(d))
  if (!antes || !ahora) return r('BIB-14', 'sin-medir', 'Alguna de las dos versiones no declara la versión mínima del lenguaje.')
  if (compararVersiones(ahora, antes) <= 0) return r('BIB-14', 'cumple', `La versión mínima del lenguaje no subió (${antes} → ${ahora}).`)
  const sv = semver(d.b.version)
  const sa = semver(a.version)
  const soloParche = sv && sa && sv[0] === sa[0] && sv[1] === sa[1]
  const lenguaje = d.b.eco === 'npm' ? 'Node' : 'Python'
  return soloParche ? r('BIB-14', 'falta', `Sube la versión mínima de ${lenguaje} de ${antes} a ${ahora} en una versión de parche (${a.version} → ${d.b.version}). Sube al menos la menor y dilo en el CHANGELOG.`) : r('BIB-14', 'cumple', `Sube la versión mínima de ${lenguaje} (${antes} → ${ahora}) junto con la versión menor o mayor.`)
}
function bib15(d: Datos): ReglaPerfil {
  const m = minimoActual(d)
  return m ? r('BIB-15', 'cumple', `Declara ${d.b.eco === 'npm' ? 'Node' : 'Python'} ${m}. (Correr las pruebas en esa versión llegará con las herramientas de versiones.)`) : r('BIB-15', 'falta', d.b.eco === 'npm' ? 'No dice qué versión de Node necesita. Agrega «engines»: { "node": ">=20" }.' : 'No dice qué versión de Python necesita. Agrega requires-python en pyproject.toml.')
}
function bib17(d: Datos): ReglaPerfil {
  if (!d.changelog) return r('BIB-17', 'falta', 'No hay CHANGELOG (ni HISTORY ni NEWS).')
  const publicadas = (d.reg?.versiones ?? []).filter(esEstable).slice(-10)
  if (!publicadas.length) return r('BIB-17', 'cumple', `Tiene ${d.changelog.archivo}${d.reg ? '' : ' (no lo comparé con el registro esta vez)'}.`)
  const faltan = publicadas.filter((v) => !new RegExp(`(^|[^\\d.])v?${v.replace(/\./g, '\\.')}(?![\\d])`, 'm').test(d.changelog!.texto))
  return faltan.length ? r('BIB-17', 'falta', `${faltan.length} de las últimas ${publicadas.length} versiones publicadas no aparecen en ${d.changelog.archivo}.`, faltan) : r('BIB-17', 'cumple', `${d.changelog.archivo} nombra las últimas ${publicadas.length} versiones publicadas.`)
}
async function bib18(d: Datos, osvSi: boolean): Promise<ReglaPerfil> {
  if (!d.changelog) return r('BIB-18', 'falta', 'No hay CHANGELOG.')
  const t = d.changelog.texto
  const malos: string[] = []
  const titulos = [...t.matchAll(/^(?:#+\s*|=+\s*)?\[?v?(\d+)\.0\.0\]?[^\n]*$/gm)].map((m) => ({ v: `${m[1]}.0.0`, i: m.index! })).filter((x) => x.v !== '0.0.0' && x.v !== '1.0.0')
  for (const x of titulos.slice(0, 5)) {
    const resto = t.slice(x.i + 1)
    const fin = resto.search(/^(#+\s*|=+\s*)?\[?v?\d+\.\d+\.\d+/m)
    const seccion = resto.slice(0, fin < 0 ? 5000 : fin)
    if (!/break|removed|incompatib|rompe|quitad|eliminad|drop/i.test(seccion)) malos.push(`la ${x.v} no dice qué cambió de forma incompatible`)
  }
  let osv = ''
  if (osvSi) {
    const q = await fetch('https://api.osv.dev/v1/query', { method: 'POST', body: JSON.stringify({ package: { name: d.b.nombre, ecosystem: d.b.eco === 'npm' ? 'npm' : 'PyPI' } }), signal: AbortSignal.timeout(20_000) }).catch(() => null)
    const j = q?.ok ? ((await q.json().catch(() => ({}))) as { vulns?: { id: string; aliases?: string[]; affected?: { ranges?: { events?: { fixed?: string }[] }[] }[] }[] }) : null
    if (!j) osv = ' (no pude consultar OSV)'
    for (const v of j?.vulns ?? []) {
      const ids = [v.id, ...(v.aliases ?? [])]
      const arreglos = (v.affected ?? []).flatMap((a) => (a.ranges ?? []).flatMap((rr) => (rr.events ?? []).map((e) => e.fixed).filter(Boolean))) as string[]
      if (!arreglos.length || ids.some((id) => t.includes(id))) continue
      const nombrada = arreglos.some((f) => {
        const i = t.search(new RegExp(`v?${f.replace(/\./g, '\\.')}(?![\\d])`))
        return i >= 0 && /security|seguridad|vulnerab|CVE-|GHSA-/i.test(t.slice(i, i + 3000).split(/\n(?=#+\s*\[?v?\d+\.\d+)/)[0]!)
      })
      if (!nombrada) malos.push(`${v.id} (arreglada en ${arreglos.join(', ')}) no aparece como arreglo de seguridad`)
    }
  } else osv = ' (no consulté OSV esta vez)'
  return malos.length ? r('BIB-18', 'falta', 'El CHANGELOG no marca bien lo que rompe o lo de seguridad.', malos) : r('BIB-18', 'cumple', `Las versiones mayores dicen qué rompen y los arreglos de seguridad están nombrados${osv}.`)
}
function bib20(d: Datos): ReglaPerfil {
  if (!d.cons) return r('BIB-20', 'sin-medir', 'No armé el paquete esta vez.')
  if (!d.cons.carga) return r('BIB-20', d.cons.motivo?.startsWith('El paquete armado no se pudo instalar') ? 'falta' : 'sin-medir', d.cons.motivo ?? 'No pude usarlo.')
  const raiz = d.cons.carga['.']
  if (!raiz) return r('BIB-20', 'sin-medir', 'No hay entrada principal que importar.')
  if (d.b.eco === 'pypi') return raiz.py === 'ok' ? r('BIB-20', 'cumple', 'El paquete armado se instala en un entorno limpio y se importa.') : r('BIB-20', 'falta', `El paquete armado se instala pero no se puede importar: ${raiz.py}.`)
  return raiz.cjs === 'ok' || raiz.esm === 'ok' ? r('BIB-20', 'cumple', `El paquete armado se instala en un proyecto limpio y se importa (${[raiz.esm === 'ok' && 'import', raiz.cjs === 'ok' && 'require'].filter(Boolean).join(' y ')}).`) : r('BIB-20', 'falta', `El paquete armado se instala pero no se puede importar (import: ${raiz.esm}; require: ${raiz.cjs}). Seguramente le faltan archivos.`)
}
function bib25(d: Datos): ReglaPerfil {
  if (d.b.eco !== 'npm') return r('BIB-25', 'sin-medir', 'La prueba de «__proto__» es para JavaScript; en Python llegará con fuzzing.')
  if (!d.cons?.contamina) return r('BIB-25', 'sin-medir', d.cons?.motivo ?? 'No usé el paquete esta vez.')
  return d.cons.contamina.length ? r('BIB-25', 'falta', 'Al pasarle datos con «__proto__», cambia los objetos de todo el programa. Ignora las claves «__proto__», «constructor» y «prototype» al mezclar o asignar.', d.cons.contamina) : r('BIB-25', 'cumple', 'Probé sus funciones con «__proto__» y no contaminaron nada.')
}
const SECRETO = /(^|\/)(\.env(\.(?!example|sample)\w+)?|\.npmrc|\.pypirc|id_rsa|id_ed25519|[\w-]*\.(pem|key|p12|pfx)|credentials\.json|secrets?\.(json|ya?ml))$/i
function bib26(d: Datos): ReglaPerfil {
  const a = d.cons?.archivos
  if (!a) return r('BIB-26', 'sin-medir', d.cons?.motivo ?? 'No armé el paquete esta vez.')
  const malos = [
    ...a.filter((f) => SECRETO.test(f.ruta)).map((f) => `${f.ruta}: posible archivo de claves`),
    ...a.filter((f) => /(^|\/)(node_modules|\.git|__pycache__|\.venv|\.puzel[\w-]*)\//.test(f.ruta)).slice(0, 5).map((f) => `${f.ruta}: no debería ir en el paquete`),
    ...a.filter((f) => f.tam > 5 * 1024 * 1024).map((f) => `${f.ruta}: ${Math.round(f.tam / 1048576)} MB`),
  ]
  const licencia = a.some((f) => /(^|\/)(LICEN[CS]E|COPYING)[\w.-]*$/i.test(f.ruta) || /\.dist-info\/licenses?\//i.test(f.ruta))
  if (!licencia) malos.push('no trae el archivo LICENSE')
  return malos.length ? r('BIB-26', 'falta', 'El paquete armado trae archivos de más o le falta la licencia.', malos) : r('BIB-26', 'cumple', `El paquete trae ${a.length} archivos, con LICENSE y sin claves.`)
}
function bib27(d: Datos): ReglaPerfil {
  const p = d.b.pkg
  const faltan =
    d.b.eco === 'npm'
      ? [!p.name && 'name', !p.version && 'version', !p.license && 'license', !p.repository && 'repository', !p.description && 'description']
      : [!d.b.py.name && 'name', !d.b.version && !/dynamic\s*=\s*\[[^\]]*version/.test(d.b.pyTexto) && 'version', !(d.b.py.license || /license-files|License ::|^license\s*=/m.test(d.b.pyTexto)) && 'license', !/^\[project\.urls\]|^\[tool\.poetry\.urls\]|^repository\s*=|^homepage\s*=/m.test(d.b.pyTexto) && 'urls (repositorio)', !d.b.py.description && 'description']
  const f = faltan.filter(Boolean) as string[]
  if (d.b.eco === 'npm' && p.license && !/^[\w.+-]+( (OR|AND) [\w.+-]+)*$|^\(.*\)$/.test(p.license)) f.push(`license «${p.license}» no es un identificador SPDX`)
  return f.length ? r('BIB-27', 'falta', `Faltan datos del paquete: ${f.join(', ')}.`) : r('BIB-27', 'cumple', 'Nombre, versión, licencia, repositorio y descripción están declarados.')
}
function bib28(d: Datos): ReglaPerfil {
  if (d.b.eco !== 'npm') return r('BIB-28', 'sin-medir', 'Solo aplica a paquetes de npm.')
  const a = d.cons?.archivos
  if (!a) return r('BIB-28', 'sin-medir', d.cons?.motivo ?? 'No armé el paquete esta vez.')
  const hayEn = new Set(a.map((f) => f.ruta.replace(/^\.\//, '')))
  const malos: string[] = []
  const rutas: string[] = []
  for (const [, rs] of entradasJs(d.b.pkg)) rutas.push(...rs)
  const bin = d.b.pkg.bin
  if (typeof bin === 'string') rutas.push(bin)
  else if (bin && typeof bin === 'object') rutas.push(...Object.values(bin as Record<string, string>))
  for (const x of new Set(rutas.map(limpiarRuta))) if (!x.includes('*') && !hayEn.has(x)) malos.push(`${x} no está en el paquete`)
  for (const [s, c] of Object.entries(d.cons?.carga ?? {})) if (c.cjs !== 'ok' && c.esm !== 'ok') malos.push(`«${s}» no carga ni con import (${c.esm}) ni con require (${c.cjs})`)
  return malos.length ? r('BIB-28', 'falta', 'Hay entradas de package.json que apuntan a archivos que no vienen en el paquete o que no cargan.', malos) : r('BIB-28', 'cumple', 'Todas las entradas declaradas existen y cargan.')
}
function bib29(d: Datos): ReglaPerfil {
  if (d.b.eco !== 'npm') return r('BIB-29', 'sin-medir', 'Para Python se medirá importándola sin red y con la carpeta de solo lectura.')
  const g = d.cons?.globales
  if (g?.length) return r('BIB-29', 'falta', 'Al importarla agrega cosas globales.', g)
  if (d.b.pkg.sideEffects === undefined) return r('BIB-29', 'falta', 'package.json no dice si importarla tiene efectos («sideEffects»). Si no los tiene, pon «"sideEffects": false».')
  return r('BIB-29', 'cumple', `Declara «sideEffects»${g ? ' y al importarla no agrega nada global' : ''}.`)
}
function bib30(d: Datos): ReglaPerfil {
  const malos: string[] = []
  if (d.b.eco === 'npm') {
    for (const [n, v] of Object.entries({ ...d.b.pkg.dependencies, ...d.b.pkg.peerDependencies })) {
      if (/^(\*|latest|x|)$/.test(v.trim())) malos.push(`${n}: «${v || 'vacío'}» acepta cualquier versión`)
      else if (/^=?\d+\.\d+\.\d+$/.test(v.trim())) malos.push(`${n}: «${v}» fija una versión exacta`)
      else if (/^(git|github:|https?:|file:|link:)|\//.test(v) && !/^npm:/.test(v) && !/^workspace:/.test(v)) malos.push(`${n}: «${v}» no viene del registro`)
    }
    if (!Object.keys({ ...d.b.pkg.dependencies, ...d.b.pkg.peerDependencies }).length) return r('BIB-30', 'cumple', 'No depende de otros paquetes.')
  } else {
    const bloque = /^dependencies\s*=\s*\[([\s\S]*?)\]/m.exec(d.b.pyTexto)?.[1] ?? ''
    const deps = [...bloque.matchAll(/["']([^"']+)["']/g)].map((m) => m[1]!.split(';')[0]!.trim())
    if (!deps.length) return r('BIB-30', /^dependencies\s*=/m.test(d.b.pyTexto) || d.b.pyTexto ? 'cumple' : 'sin-medir', d.b.pyTexto ? 'No depende de otros paquetes (o no los declara en [project]).' : 'No tiene pyproject.toml.')
    for (const dep of deps) {
      if (/==\s*[\d.]+\s*$/.test(dep) && !/,/.test(dep)) malos.push(`${dep}: versión exacta`)
      else if (/^[\w.-]+(\[[^\]]*\])?$/.test(dep)) malos.push(`${dep}: sin ningún límite de versión`)
      else if (/@\s*(git\+|https?:|file:)/.test(dep)) malos.push(`${dep}: no viene de PyPI`)
    }
  }
  return malos.length ? r('BIB-30', 'falta', 'Hay dependencias fijas, abiertas a cualquier versión o de fuera del registro. Usa rangos compatibles (^1.2 o >=1.2,<2).', malos) : r('BIB-30', 'cumple', 'Las dependencias usan rangos compatibles.')
}
function bib32(d: Datos): ReglaPerfil {
  const antes = d.reg?.anterior?.tamano
  const ahora = d.cons?.tamano
  if (!antes || !ahora) return r('BIB-32', 'sin-medir', !antes ? d.reg?.motivo ?? 'No hay versión anterior con qué comparar.' : d.cons?.motivo ?? 'No armé el paquete esta vez.')
  const crece = ahora / antes - 1
  const kb = (n: number) => `${Math.round(n / 1024)} KB`
  return crece > 0.2 ? r('BIB-32', 'falta', `El paquete creció ${Math.round(crece * 100)} % respecto de la ${d.reg!.anterior!.version} (${kb(antes)} → ${kb(ahora)}). Revisa si entró un archivo de más o una dependencia pesada.`) : r('BIB-32', 'cumple', `Tamaño ${kb(ahora)} (la ${d.reg!.anterior!.version} pesaba ${kb(antes)}).`)
}
function bib34(d: Datos): ReglaPerfil {
  const w = d.workflows
  const publica = /npm publish|pnpm publish|yarn npm publish|changesets\/action|pypa\/gh-action-pypi-publish|uv publish|twine upload|poetry publish|flit publish|hatch publish/.test(w)
  const proc = /id-token:\s*write/.test(w) && (/--provenance|NPM_CONFIG_PROVENANCE|provenance:\s*true|pypa\/gh-action-pypi-publish|trusted-publishing|uv publish/.test(w) || d.b.eco === 'pypi')
  const reg = d.reg?.ultimaAtestada
  if (!publica) return r('BIB-34', 'falta', 'No se publica desde la revisión automática (CI). Publica con un workflow con «id-token: write» y procedencia (npm --provenance o Trusted Publishing de PyPI).')
  if (!proc) return r('BIB-34', 'falta', 'Se publica desde CI pero sin procedencia firmada. Agrega «id-token: write» y --provenance (o Trusted Publishing).')
  return reg === false ? r('BIB-34', 'falta', 'El workflow pide procedencia, pero la última versión publicada en npm no la tiene.') : r('BIB-34', 'cumple', `Se publica desde CI con procedencia${reg ? ' (y la última versión en npm la tiene)' : ''}.`)
}
function bib36(d: Datos): ReglaPerfil {
  if (d.b.eco === 'npm') {
    const s = d.b.pkg.scripts ?? {}
    const malos = ['preinstall', 'install', 'postinstall'].filter((k) => s[k]).map((k) => `«${k}»: ${s[k]!.slice(0, 80)}`)
    return malos.length ? r('BIB-36', 'falta', 'Corre código al instalarse. Si no es para compilar algo nativo, sácalo.', malos) : r('BIB-36', 'cumple', 'No corre nada al instalarse.')
  }
  const setup = d.leer('setup.py')
  if (!setup) return r('BIB-36', 'cumple', 'Usa pyproject.toml, sin código al instalarse.')
  const peligro = /\b(urllib|requests|http\.client|socket|subprocess|os\.system|os\.popen|exec\s*\(|eval\s*\()/.exec(setup)
  if (peligro) return r('BIB-36', 'falta', `setup.py hace cosas al instalarse (${peligro[1]}). Pásalo a pyproject.toml declarativo.`)
  return /\[build-system\]/.test(d.b.pyTexto) ? r('BIB-36', 'cumple', 'Tiene setup.py, pero no hace nada raro al instalarse.') : r('BIB-36', 'falta', 'Solo tiene setup.py (código que corre al instalar). Pásalo a pyproject.toml declarativo.')
}
function bib37(d: Datos): ReglaPerfil {
  const f = d.b.lista.find((x) => /^(\.github\/|docs\/)?SECURITY(\.\w+)?$/i.test(x))
  if (!f) return r('BIB-37', 'falta', 'No hay SECURITY.md con las versiones que se mantienen y cómo avisar fallas en privado.')
  const t = d.leer(f) ?? ''
  const faltan = [!/supported versions|versiones (soportadas|mantenidas|con soporte)|\|\s*version|\|\s*versi[oó]n/i.test(t) && 'qué versiones reciben arreglos', !/@|security\/advisories|report a vulnerability|private vulnerability|huntr|tidelift|reportar/i.test(t) && 'cómo avisar en privado'].filter(Boolean)
  return faltan.length ? r('BIB-37', 'falta', `A ${f} le falta: ${faltan.join(' y ')}.`) : r('BIB-37', 'cumple', `${f} dice qué versiones se mantienen y cómo avisar.`)
}

// ---------------------------------------------------------------- todo junto

export interface OpcBibliotecas {
  /** No consulta registros ni OSV (las reglas que lo necesitan quedan sin medir). */
  sinInternet?: boolean
  /** En vez de internet (para pruebas). */
  traer?: Traer
  /** Caché de lo bajado de los registros (por defecto, junto a las herramientas). */
  cache?: string
  /** Cómo correr comandos encerrados; false: no arma ni usa el paquete. Por defecto encerrado() si se puede. */
  correr?: Correr | false
}
/** Las reglas de bibliotecas. `copia` es una copia de trabajo (se le agregan .puzel-consumidor y .puzel-cache). */
export async function reglasBibliotecas(copia: string, o: OpcBibliotecas = {}): Promise<ReglaPerfil[]> {
  const lista = listar(copia)
  const b = biblioteca(copia, lista)
  if (!b) return [r('BIB-27', 'falta', 'No encontré los datos del paquete (package.json con «name», o pyproject.toml con [project]).')]
  const leerA: Leer = (rel) => leer(copia, rel)
  const traer = o.sinInternet ? null : (o.traer ?? traerDeInternet)
  const reg = traer ? await registro(b, traer, o.cache ?? join(raizPerfiles(), 'registro')).catch(() => ({ versiones: [], anterior: null, ultimaAtestada: null, motivo: 'No pude leer lo que respondió el registro.' }) as Registro) : null
  const leerDe = (m: Map<string, Buffer>): Leer => (rel) => m.get(rel)?.toString('utf8') ?? null
  const apiDe = (l: Leer, lst: string[]) => {
    if (b.eco === 'npm') {
      let pkg: Pkg = b.pkg
      try {
        pkg = JSON.parse(l('package.json') ?? '') as Pkg
      } catch {}
      return apiJs(l, pkg)
    }
    const mod = b.modulo?.split('/').pop()
    const carpeta = mod ? [`src/${mod}`, mod].find((m) => l(`${m}/__init__.py`) != null) ?? lst.find((f) => f.endsWith(`/${mod}/__init__.py`))?.replace(/\/__init__\.py$/, '') : null
    return carpeta ? apiPy(l, carpeta) : nuevaApi()
  }
  const ahora = apiDe(leerA, lista)
  const antes = reg?.anterior ? apiDe(leerDe(reg.anterior.archivos), [...reg.anterior.archivos.keys()]) : null
  let cons: Consumidor | null = null
  const correr: Correr | false = o.correr ?? (puedeUsarEncierro() ? (dir, cmd, x) => encerrado(dir, cmd, x) : false)
  if (correr) {
    try {
      cons = b.eco === 'npm' ? await consumidorNpm(copia, b, correr) : await consumidorPy(copia, b, correr)
    } catch (e) {
      cons = { archivos: null, tamano: null, carga: null, contamina: null, globales: null, motivo: e instanceof Error ? e.message : 'No pude armar el paquete.' }
    } finally {
      rmSync(join(copia, CONS), { recursive: true, force: true })
    }
  }
  const cl = lista.find((f) => CHANGELOG.test(f))
  const d: Datos = {
    dir: copia, b, reg, antes, ahora, cons, leer: leerA,
    changelog: cl ? { archivo: cl, texto: leer(copia, cl, 8 * 1024 * 1024) ?? '' } : null,
    workflows: lista.filter((f) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f)).map((f) => leer(copia, f) ?? '').join('\n'),
  }
  return [bib11(d), bib36(d), bib26(d), bib28(d), bib27(d), bib07(d), bib20(d), bib17(d), await bib18(d, !o.sinInternet && !o.traer), bib14(d), bib34(d), bib25(d), bib01(d), bib02(d), bib04(d), bib06(d), bib09(d), bib10(d), bib12(d), bib13(d), bib15(d), bib29(d), bib30(d), bib32(d), bib37(d)]
}
