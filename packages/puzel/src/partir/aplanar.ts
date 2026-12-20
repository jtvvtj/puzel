/**
 * Una app guardada en una subcarpeta de un repositorio con varias partes (apps/web + packages/ui): se copia aparte junto con
 * los paquetes del mismo repositorio que usa, que quedan en compartido/ con un alias de su nombre. Así se lee como una app sola.
 * Nada de lo que trae el repositorio puede llevar fuera de él: cada camino se mira antes de usarlo.
 */
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, relative, resolve, sep } from 'node:path'
import { stripJsonComments } from '../scan'

type Pkg = { name?: string; main?: string; module?: string; types?: string; exports?: unknown; dependencies?: Record<string, string>; devDependencies?: Record<string, string>; peerDependencies?: Record<string, string> }
type Opciones = { paths?: Record<string, string[]>; baseUrl?: string } & Record<string, unknown>
const json = <T>(f: string): T | null => {
  try {
    return JSON.parse(stripJsonComments(readFileSync(f, 'utf8')).replace(/,(\s*[}\]])/g, '$1')) as T
  } catch {
    return null
  }
}
const leer = (f: string): Pkg => json<Pkg>(f) ?? {}
const NO = /^(node_modules|\.git|\.next|dist|build|out|coverage|\.turbo|\.vercel)$/
const esArchivo = (p: string) => existsSync(p) && statSync(p).isFile()
const dentro0 = (raiz: string, p: string) => p === raiz || p.startsWith(raiz + sep)
const real = (p: string) => {
  try {
    return realpathSync(p)
  } catch {
    return p
  }
}
/** Ya resuelto: un enlace del repositorio no lleva a otros archivos del computador. */
const dentro = (raiz: string, p: string) => dentro0(real(raiz), real(p))
/** Se escribe sin seguir un enlace que haya puesto el repositorio. */
const escribir = (f: string, t: string) => {
  if (existsSync(f) || (() => { try { return lstatSync(f).isSymbolicLink() } catch { return false } })()) rmSync(f, { force: true })
  writeFileSync(f, t, { flag: 'wx' })
}

function paquetes(raiz: string, rel = '', out = new Map<string, string>(), hondo = 0): Map<string, string> {
  if (hondo > 4) return out
  for (const e of readdirSync(join(raiz, rel), { withFileTypes: true })) {
    if (!e.isDirectory() || e.isSymbolicLink() || NO.test(e.name) || e.name.startsWith('.')) continue
    const r = rel ? `${rel}/${e.name}` : e.name
    const p = join(raiz, r, 'package.json')
    const n = existsSync(p) ? leer(p).name : undefined
    if (n && !out.has(n)) out.set(n, r)
    paquetes(raiz, r, out, hondo + 1)
  }
  return out
}

const EXT = /\.(d\.ts|tsx?|jsx?|mjs|cjs)$/
/** Un paquete armado entrega dist/index.js; aquí se usa lo que lo arma (src/index.ts), si está. */
function fuenteDe(dir: string, a: string): string {
  const x = a.replace(/^\.\//, '')
  if (x.includes('*')) return x.replace(/^(dist|build|lib|out)\//, existsSync(join(dir, 'src')) ? 'src/' : '').replace(/\*\.(d\.ts|tsx?|jsx?|mjs|cjs)$/, '*')
  if (esArchivo(join(dir, x)) && !/\.d\.ts$/.test(x)) return x
  const base = x.replace(EXT, '')
  for (const b of [base, base.replace(/^(dist|build|lib|out)\//, 'src/'), base.replace(/^(dist|build|lib|out)\//, '')]) {
    for (const e of ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css', '/index.ts', '/index.tsx', '/index.js']) if (esArchivo(join(dir, b + e))) return b + e
    if (esArchivo(join(dir, b)) && !/\.d\.ts$/.test(b)) return b
  }
  return x
}
/** Los caminos que entrega un paquete: «.» y los de exports («./globals.css» → «./src/globals.css», «./*» → «./src/*.tsx»). */
export function salidas(p: Pkg): [string, string][] {
  const uno = (x: unknown): string | null => (typeof x === 'string' ? x : Array.isArray(x) ? (x.map(uno).find(Boolean) ?? null) : x && typeof x === 'object' ? (['source', 'import', 'browser', 'default', 'types', 'require', 'node'].map((k) => uno((x as Record<string, unknown>)[k])).find(Boolean) ?? null) : null)
  const out: [string, string][] = []
  if (p.exports && typeof p.exports === 'object' && !Array.isArray(p.exports) && Object.keys(p.exports).some((k) => k.startsWith('.'))) {
    for (const [k, v] of Object.entries(p.exports as Record<string, unknown>)) {
      const a = uno(v)
      if (!a || !k.startsWith('.')) continue
      if (!k.includes('*')) out.push([k, a])
      // «./*»: lo que va después del asterisco tiene que ser solo la terminación
      else if (/^\.\/(.*\/)?\*$/.test(k) && /^\.\/(.*\/)?\*(\.(d\.ts|tsx?|jsx?|mjs|cjs))?$/.test(a)) out.push([k, a])
    }
  } else {
    const a = typeof p.exports === 'string' ? p.exports : (p.module ?? p.main ?? p.types)
    out.push(['.', a ?? 'src/index.ts'])
  }
  return out
}

/** Las opciones de un tsconfig con las de los que extiende, con cada alias como camino absoluto. Solo dentro del repositorio. */
function opciones(repo: string, f: string, vistos = new Set<string>()): { paths: Record<string, string[]>; resto: Record<string, unknown>; base?: string } {
  const nada = { paths: {}, resto: {} }
  if (vistos.has(f) || vistos.size > 8 || !dentro(repo, f) || !esArchivo(f)) return nada
  vistos.add(f)
  const c = json<{ extends?: string | string[]; compilerOptions?: Opciones }>(f)
  if (!c) return nada
  let paths: Record<string, string[]> = {}
  let resto: Record<string, unknown> = {}
  let baseAbs: string | undefined
  for (const e of [c.extends ?? []].flat()) {
    if (typeof e !== 'string') continue
    let p = e.startsWith('.') ? resolve(dirname(f), e) : ''
    // «@repo/typescript-config/nextjs.json»: un paquete del mismo repositorio
    if (!p) {
      const n = e.startsWith('@') ? e.split('/').slice(0, 2).join('/') : e.split('/')[0]!
      const d = paquetes(repo).get(n)
      if (d) p = join(repo, d, e.slice(n.length + 1) || 'tsconfig.json')
    }
    if (p && !p.endsWith('.json') && !esArchivo(p)) p += '.json'
    if (!p) continue
    const x = opciones(repo, p, vistos)
    paths = { ...paths, ...x.paths }
    resto = { ...resto, ...x.resto }
    baseAbs = x.base ?? baseAbs
  }
  const { paths: propios, baseUrl, ...otras } = c.compilerOptions ?? {}
  const base = resolve(dirname(f), baseUrl ?? '.')
  if (propios && typeof propios === 'object') paths = Object.fromEntries(Object.entries(propios).filter(([, v]) => Array.isArray(v) && typeof v[0] === 'string').map(([k, v]) => [k, v.map((x) => resolve(base, x))]))
  if (baseUrl) baseAbs = base
  return { paths, resto: { ...resto, ...otras }, ...(baseAbs ? { base: baseAbs } : {}) }
}

/** Los importes de un paquete copiado que usan sus propios alias («@/lib/utils» dentro de packages/ui) pasan a ser relativos. */
function alias_a_relativos(dir: string, alias: Record<string, string[]>) {
  const pares = Object.entries(alias).map(([k, v]) => [k.replace(/\*$/, ''), v[0]!.replace(/\*$/, ''), k.endsWith('*')] as const).filter(([k, d]) => k && dentro(dir, d.replace(/\/$/, '')))
  if (!pares.length) return
  const ver = (rel: string, hondo = 0) => {
    if (hondo > 8) return
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      if (e.isSymbolicLink() || NO.test(e.name)) continue
      const r = rel ? `${rel}/${e.name}` : e.name
      if (e.isDirectory()) ver(r, hondo + 1)
      else if (/\.(tsx?|jsx?|mjs|css)$/.test(e.name) && statSync(join(dir, r)).size < 2e6) {
        const t = readFileSync(join(dir, r), 'utf8')
        const n = t.replace(/((?:from|import|@import|@reference)\s*\(?\s*)(["'])([^"'\n]+)\2/g, (todo, antes: string, q: string, s: string) => {
          const a = pares.find(([k, , todo2]) => (todo2 ? s.startsWith(k) : s === k))
          if (!a) return todo
          const meta = a[2] ? join(a[1], s.slice(a[0].length)) : a[1]
          const x = posix.normalize(relative(dirname(join(dir, r)), meta).split(sep).join('/'))
          return `${antes}${q}${x.startsWith('.') ? x : `./${x}`}${q}`
        })
        if (n !== t) escribir(join(dir, r), n)
      }
    }
  }
  ver('')
}

/**
 * Copia `sub` (relativo a `repo`) a `destino` con los paquetes del repositorio que usa. Devuelve la carpeta copiada.
 * Los paquetes que la app nombra (en su package.json o en sus alias) quedan en compartido/<nombre>.
 */
export function aplanar(repo0: string, sub: string, destino = join(dirname(repo0), 'aplanada')): string {
  const repo = resolve(repo0)
  const desde = resolve(repo, sub)
  if (!dentro(repo, desde) || desde === repo) throw new Error('La carpeta de la app no está dentro del repositorio.')
  const dest = resolve(destino)
  mkdirSync(dest, { recursive: true })
  const copia = (de: string, a: string) => cpSync(de, a, { recursive: true, verbatimSymlinks: true, filter: (f) => !lstatSync(f).isSymbolicLink() && !NO.test(f.split(sep).pop()!) })
  copia(desde, dest)
  const todos = paquetes(repo)
  const pkg = leer(join(dest, 'package.json'))
  const raiz = leer(join(repo, 'package.json'))
  const tsApp = ['tsconfig.json', 'jsconfig.json'].find((f) => esArchivo(join(desde, f))) ?? 'tsconfig.json'
  const op = opciones(repo, join(desde, tsApp))
  const carpetaDe = (n: string) => `compartido/${n.replace(/^@/, '').replace(/[^\w.-]+/g, '-')}`
  // lo que nombran sus alias y queda fuera de la app: el paquete que lo contiene viene también
  const dePaquete = (abs: string) => [...todos].map(([n, d]) => [n, join(repo, d)] as const).filter(([, d]) => dentro(d, abs)).sort((a, b) => b[1].length - a[1].length)[0]
  const traer = Object.keys({ ...pkg.devDependencies, ...pkg.dependencies }).filter((n) => todos.has(n))
  for (const v of Object.values(op.paths)) {
    const a = v[0]!.replace(/[\\/]?\*.*$/, '')
    if (!dentro(desde, a)) {
      const x = dePaquete(a)
      if (x) traer.push(x[0])
    }
  }
  const alias: Record<string, string[]> = {}
  const externas: Record<string, string> = {}
  const vistos = new Set<string>()
  while (traer.length) {
    const n = traer.shift()!
    if (vistos.has(n) || vistos.size > 40) continue
    const d = join(repo, todos.get(n)!)
    // la propia app, o una carpeta que la contiene, no se copia dentro de sí misma
    if (dentro(d, desde)) continue
    vistos.add(n)
    const va = carpetaDe(n)
    copia(d, join(dest, va))
    const p = leer(join(d, 'package.json'))
    for (const [k, a] of salidas(p)) {
      const nombre = k === '.' ? n : posix.join(n, k.slice(2))
      alias[nombre] = [`./${posix.join(va, fuenteDe(d, a))}`]
    }
    alias[`${n}/*`] ??= [`./${va}/${existsSync(join(d, 'src')) ? 'src/' : ''}*`]
    // sus propios alias («@/…» dentro del paquete) dejan de depender de la app que lo usa
    const suyo = ['tsconfig.json', 'jsconfig.json'].map((f) => join(d, f)).find(esArchivo)
    if (suyo) {
      const o = opciones(repo, suyo)
      alias_a_relativos(join(dest, va), Object.fromEntries(Object.entries(o.paths).filter(([, v]) => dentro(d, v[0]!.replace(/[\\/]?\*.*$/, ''))).map(([k, v]) => [k, v.map((x) => join(dest, va, relative(d, x)))])))
    }
    for (const [dep, v] of Object.entries({ ...p.peerDependencies, ...p.devDependencies, ...p.dependencies })) {
      if (todos.has(dep)) traer.push(dep)
      else if (!/^(workspace|file|link):/.test(v)) externas[dep] ??= v
    }
  }
  // un alias de la app que apunta a otra parte del repositorio: a donde quedó esa parte
  const ubicar = (abs: string): string | null => {
    if (dentro(desde, abs)) return `./${relative(desde, abs).split(sep).join('/')}` || '.'
    const x = dePaquete(abs)
    return x && vistos.has(x[0]) ? `./${posix.join(carpetaDe(x[0]), relative(x[1], abs).split(sep).join('/'))}` : null
  }
  const suyos = Object.fromEntries(Object.entries(op.paths).flatMap(([k, v]) => {
    const u = v.map((x) => ubicar(x.replace(/\*$/, '__ASTERISCO__'))?.replace('__ASTERISCO__', '*')).filter((x): x is string => !!x)
    return u.length ? [[k, u]] : []
  }))
  // lo que ya no viene de afuera sale de la lista de paquetes; lo que esos traían, entra. La raíz del repositorio dice qué versión
  const quita = (x?: Record<string, string>) => x && Object.fromEntries(Object.entries(x).filter(([k]) => !vistos.has(k) && !todos.has(k)))
  const deRaiz = quita({ ...raiz.devDependencies, ...raiz.dependencies }) ?? {}
  const nuevo = { ...pkg, dependencies: { ...quita(externas), ...quita(pkg.dependencies) }, devDependencies: { ...deRaiz, ...quita(pkg.devDependencies) } }
  escribir(join(dest, 'package.json'), JSON.stringify(nuevo, null, 2))
  // las versiones exactas que usaba están en el archivo de bloqueo de la raíz: viene para leerlas (no se ejecuta nada)
  for (const f of ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock']) if (!existsSync(join(dest, f)) && esArchivo(join(repo, f)) && !lstatSync(join(repo, f)).isSymbolicLink() && statSync(join(repo, f)).size < 30e6) escribir(join(dest, f), readFileSync(join(repo, f), 'utf8'))
  // un tsconfig sin «extends»: lo que heredaba queda escrito aquí, y los alias, relativos a esta carpeta
  const { paths: _p, baseUrl: _b, ...resto } = op.resto as Opciones
  // con baseUrl («components/x» desde src/), se conserva; los alias se escriben desde ahí
  const baseRel = op.base && dentro(desde, op.base) ? relative(desde, op.base).split(sep).join('/') || '.' : '.'
  const desdeBase = (x: string) => (baseRel === '.' ? x : posix.relative(baseRel, x).replace(/^(?!\.)/, './'))
  const todos2 = Object.fromEntries(Object.entries({ ...alias, ...suyos }).map(([k, v]) => [k, v.map(desdeBase)]))
  escribir(join(dest, tsApp), JSON.stringify({ compilerOptions: { ...resto, baseUrl: baseRel, paths: todos2 } }, null, 2))
  return dest
}
