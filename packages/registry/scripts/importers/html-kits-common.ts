/**
 * Utilidades compartidas por los importers HTML+Tailwind de Flowbite y TailGrids
 * (`flowbite.ts`, `tailgrids.ts`). Sin clonar: árbol vía `gh api` y raw por archivo, en memoria.
 */
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type ts from 'typescript'

const require = createRequire(import.meta.url)
export const REG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

export const kebab = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')

export async function fetchText(url: string, tries = 3): Promise<string | null> {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url)
      if (r.status === 404) return null
      if (r.ok) return await r.text()
    } catch {
      /* reintenta */
    }
    await new Promise((res) => setTimeout(res, 500 * (i + 1)))
  }
  return null
}

export async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let i = 0
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++
        out[k] = await fn(items[k]!)
      }
    }),
  )
  return out
}

/** Lista los blobs de un repo/ref con la API de árboles de GitHub. */
export function listTree(repo: string, ref: string): string[] {
  const json = JSON.parse(execFileSync('gh', ['api', `repos/${repo}/git/trees/${ref}?recursive=1`], { maxBuffer: 64 << 20 }).toString()) as {
    tree: { path: string; type: string }[]
  }
  return json.tree.filter((t) => t.type === 'blob').map((t) => t.path)
}

/**
 * Typecheck en memoria (TS estricto) de archivos virtuales `/virtual/*.tsx`.
 * `paths` permite resolver alias `@reg/...` a archivos reales. Devuelve los archivos con error.
 */
export function makeTypechecker(paths: Record<string, string[]> = {}): ((files: Map<string, string>) => Map<string, string>) | null {
  let tsm: typeof ts
  try {
    tsm = require('typescript')
  } catch {
    return null
  }
  const reactDir = [join(REG_ROOT, 'node_modules/@types/react'), join(REG_ROOT, '../../apps/studio/node_modules/@types/react')].find((d) =>
    existsSync(join(d, 'index.d.ts')),
  )
  if (!reactDir) return null
  const options: ts.CompilerOptions = {
    target: tsm.ScriptTarget.ES2022,
    module: tsm.ModuleKind.ESNext,
    moduleResolution: tsm.ModuleResolutionKind.Bundler,
    jsx: tsm.JsxEmit.ReactJSX,
    strict: true,
    noUncheckedIndexedAccess: true,
    isolatedModules: true,
    skipLibCheck: true,
    noEmit: true,
    lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
    types: [],
    paths: { react: [join(reactDir, 'index.d.ts')], 'react/jsx-runtime': [join(reactDir, 'jsx-runtime.d.ts')], ...paths },
  }
  return (files) => {
    const host = tsm.createCompilerHost(options)
    const read = host.readFile.bind(host)
    const exists = host.fileExists.bind(host)
    const getSrc = host.getSourceFile.bind(host)
    const dirExists = host.directoryExists?.bind(host)
    host.readFile = (f) => files.get(f) ?? read(f)
    host.fileExists = (f) => files.has(f) || exists(f)
    host.directoryExists = (d) => d === '/virtual' || (dirExists ? dirExists(d) : true)
    host.getSourceFile = (f, lang, ...rest) => {
      const text = files.get(f)
      if (text !== undefined) return tsm.createSourceFile(f, text, lang, true, tsm.ScriptKind.TSX)
      return getSrc(f, lang, ...rest)
    }
    const program = tsm.createProgram([...files.keys()], options, host)
    const bad = new Map<string, string>()
    for (const d of tsm.getPreEmitDiagnostics(program))
      if (d.file && files.has(d.file.fileName) && !bad.has(d.file.fileName))
        bad.set(d.file.fileName, tsm.flattenDiagnosticMessageText(d.messageText, '\n').slice(0, 200))
    return bad
  }
}

/** Fin de la etiqueta de apertura que empieza en `i` (respeta comillas y llaves). Devuelve [fin, autocerrada]. */
function tagEnd(code: string, i: number): [number, boolean] {
  let depth = 0
  let q: string | null = null
  for (let k = i + 1; k < code.length; k++) {
    const c = code[k]!
    if (q) {
      if (c === q && code[k - 1] !== '\\') q = null
    } else if (c === '"' || c === "'" || c === '`') q = c
    else if (c === '{') depth++
    else if (c === '}') depth--
    else if (c === '>' && depth === 0) return [k, code[k - 1] === '/']
  }
  return [-1, false]
}

/** Convierte el contenedor `<div data-<marker>="" ...>` del TSX generado en `<Comp ...>`. */
export function replaceWrapper(code: string, marker: string, comp: string, importLine: string): string | null {
  const m = new RegExp(`<div\\s+data-${marker}=""`).exec(code)
  if (!m) return null
  const i = m.index
  const [openEnd, selfClosing] = tagEnd(code, i)
  if (openEnd < 0 || selfClosing) return null
  // busca el </div> que cierra este elemento contando <div ...> anidados
  let depth = 1
  let j = -1
  const re = /<div\b|<\/div>/g
  re.lastIndex = openEnd + 1
  for (let mm = re.exec(code); mm; mm = re.exec(code)) {
    if (mm[0] === '</div>') {
      if (--depth === 0) {
        j = mm.index
        break
      }
    } else {
      const [e, sc] = tagEnd(code, mm.index)
      if (e < 0) return null
      if (!sc) depth++
      re.lastIndex = e + 1
    }
  }
  if (j < 0) return null
  const out = code.slice(0, i) + `<${comp}` + code.slice(i + m[0].length, j) + `</${comp}>` + code.slice(j + 6)
  return importLine + '\n\n' + out
}

/** Reemplaza en un snippet HTML las clases-token por valores arbitrarios (`bg-primary` → `bg-[#3758F9]`). */
export function mapColorTokens(html: string, colors: Record<string, string>): string {
  const names = Object.keys(colors).sort((a, b) => b.length - a.length)
  if (!names.length) return html
  const prefixes =
    'bg|text|border|border-[trblxyse]|ring|ring-offset|from|via|to|fill|stroke|divide|placeholder|outline|shadow|accent|caret|decoration'
  const re = new RegExp(`(^|[\\s:"'!])(-?)(${prefixes})-(${names.map((n) => n.replace(/[-/]/g, '\\$&')).join('|')})(?=[\\s"'/]|$)`, 'g')
  return html.replace(/\bclass\s*=\s*("([^"]*)"|'([^']*)')/g, (full, _q, dq: string | undefined, sq: string | undefined) => {
    const v = dq ?? sq ?? ''
    const nv = v.replace(re, (_m, pre: string, neg: string, p: string, name: string) => `${pre}${neg}${p}-[${colors[name]}]`)
    return dq !== undefined ? `class="${nv}"` : `class='${nv}'`
  })
}
