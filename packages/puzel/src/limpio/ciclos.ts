/**
 * Archivos que se necesitan en círculo (A usa a B y B usa a A). Sin herramientas: lee los import de JavaScript,
 * TypeScript y Python, arma quién usa a quién y busca los círculos. Solo cuenta lo que se carga al arrancar: un
 * «import type» o un import dentro de una función no arma círculo.
 */
import { posix } from 'node:path'
import type { Hallazgo } from './tipos'
import { t as tr } from '../idioma'

const JS = /\.(m|c)?(j|t)sx?$/
const ESTATICO = /^(?:import|export)\s+(?!type\s)(?:[\w\s{},*$]*?\bfrom\s*)?["']([^"']+)["']/gm
const REQUIRE = /^(?:const|let|var)\s+[^=\n]+=\s*require\(\s*["']([^"']+)["']\s*\)/gm
const PY_DESDE = /^from\s+(\.*[\w.]*)\s+import\s+\(?([^)\n#]+)/gm
const PY_IMPORT = /^import\s+([\w.]+(?:\s*,\s*[\w.]+)*)/gm

/** Lo que importa un archivo JS/TS, tal como está escrito. */
export function importsJs(texto: string): string[] {
  const out: string[] = []
  for (const m of texto.matchAll(ESTATICO)) {
    // «import { type A, type B } from» tampoco arma círculo
    if (/^import\s*\{\s*(type\s+[\w$]+\s*(as\s+[\w$]+\s*)?,?\s*)+\}\s*from/.test(m[0])) continue
    out.push(m[1]!)
  }
  for (const m of texto.matchAll(REQUIRE)) out.push(m[1]!)
  return out
}

/** Resuelve un import JS/TS a un archivo de la app (o null si es un paquete). Entiende «./», «../» y «@/» → src/. */
export function resolverJs(desde: string, imp: string, hay: Set<string>): string | null {
  let base: string
  if (imp.startsWith('./') || imp.startsWith('../')) base = posix.normalize(posix.join(posix.dirname(desde), imp))
  else if (imp.startsWith('@/') || imp.startsWith('~/')) base = `src/${imp.slice(2)}`
  else return null
  const sinExt = base.replace(/\.(m|c)?js$/, '')
  for (const c of [base, ...['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts'].map((e) => sinExt + e), ...['ts', 'tsx', 'js', 'jsx'].map((e) => `${base}/index.${e}`)]) if (hay.has(c)) return c
  return null
}

/** Lo que importa un archivo Python, como módulos («a.b», «.x», «..»). Solo los import sin sangría. */
export function importsPy(texto: string): string[] {
  const out: string[] = []
  for (const m of texto.matchAll(PY_DESDE)) {
    const mod = m[1]!
    out.push(mod)
    // «from paquete import modulo»: el nombre puede ser un archivo
    for (const n of m[2]!.split(',').map((x) => x.trim().split(/\s+as\s+/)[0]!.trim()).filter((x) => /^\w+$/.test(x))) out.push(mod.endsWith('.') ? mod + n : `${mod}.${n}`)
  }
  for (const m of texto.matchAll(PY_IMPORT)) for (const n of m[1]!.split(',')) out.push(n.trim())
  return out
}

export function resolverPy(desde: string, mod: string, hay: Set<string>): string | null {
  const puntos = /^\.*/.exec(mod)![0].length
  const resto = mod.slice(puntos).split('.').filter(Boolean)
  const raices = puntos ? [posix.join(posix.dirname(desde), ...Array(puntos - 1).fill('..'))] : ['', 'src', ...new Set([posix.dirname(desde).split('/')[0]!])]
  for (const r of raices) {
    const b = posix.join(r || '.', ...resto)
    for (const c of [`${b}.py`, `${b}/__init__.py`]) {
      const n = posix.normalize(c)
      if (n !== desde && hay.has(n)) return n
    }
  }
  return null
}

/** Quién usa a quién, entre los archivos de la app. */
export function grafo(textos: Map<string, string>): Map<string, Set<string>> {
  const hay = new Set(textos.keys())
  const g = new Map<string, Set<string>>()
  for (const [a, t] of textos) {
    const s = new Set<string>()
    if (JS.test(a)) for (const i of importsJs(t)) { const r = resolverJs(a, i, hay); if (r && r !== a) s.add(r) }
    else if (a.endsWith('.py')) for (const i of importsPy(t)) { const r = resolverPy(a, i, hay); if (r && r !== a) s.add(r) }
    g.set(a, s)
  }
  return g
}

/** Grupos de archivos en círculo (componentes fuertemente conexas de más de uno), cada grupo en orden de lectura. */
export function circulos(g: Map<string, Set<string>>): string[][] {
  let i = 0
  const idx = new Map<string, number>()
  const bajo = new Map<string, number>()
  const pila: string[] = []
  const enPila = new Set<string>()
  const out: string[][] = []
  // sin recursión: una app grande puede tener cadenas largas
  for (const inicio of [...g.keys()].sort()) {
    if (idx.has(inicio)) continue
    const marcos: { v: string; hijos: string[]; k: number }[] = []
    const entrar = (v: string) => {
      idx.set(v, i), bajo.set(v, i), i++, pila.push(v), enPila.add(v)
      marcos.push({ v, hijos: [...(g.get(v) ?? [])].sort(), k: 0 })
    }
    entrar(inicio)
    while (marcos.length) {
      const m = marcos.at(-1)!
      if (m.k < m.hijos.length) {
        const w = m.hijos[m.k++]!
        if (!idx.has(w)) entrar(w)
        else if (enPila.has(w)) bajo.set(m.v, Math.min(bajo.get(m.v)!, idx.get(w)!))
        continue
      }
      marcos.pop()
      if (marcos.length) bajo.set(marcos.at(-1)!.v, Math.min(bajo.get(marcos.at(-1)!.v)!, bajo.get(m.v)!))
      if (bajo.get(m.v) === idx.get(m.v)) {
        const grupo: string[] = []
        let w: string
        do (w = pila.pop()!), enPila.delete(w), grupo.push(w)
        while (w !== m.v)
        if (grupo.length > 1) out.push(grupo.sort())
      }
    }
  }
  return out
}

/** Un problema por círculo, en el primer archivo revisado del círculo. */
export function problemasDeCirculos(textos: Map<string, string>, revisar: Set<string>): Hallazgo[] {
  return circulos(grafo(textos)).flatMap((grupo) => {
    const archivo = grupo.find((a) => revisar.has(a))
    if (!archivo) return []
    const lista = grupo.length > 4 ? tr('motor-barrido.limpio.y_mas', { lista: grupo.slice(0, 4).join(', '), n: grupo.length - 4 }) : grupo.join(', ')
    return [{ regla: 'sin-circulos', archivo, linea: 1, explicacion: tr('motor-barrido.limpio.circulo', { n: grupo.length, lista }) }]
  })
}
