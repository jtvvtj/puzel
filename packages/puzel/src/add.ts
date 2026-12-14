/**
 * `add`: encaja piezas en un proyecto sin que su código pase por el modelo. Usa el exportador de tgh (las mismas
 * reglas que «Exportar» del canvas: dependencias transitivas, imports reescritos, CSS y licencias) y escribe solo
 * lo que falta. Nunca pisa archivos existentes. Devuelve lo mínimo para usarlas: rutas, comando de instalación y uso.
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, resolve, sep } from 'node:path'
import { codeOnlyFiles, exportProject, type ManifestLike, type ManifestEntry } from '@tgh/exporter'
import { VIEW_PROP } from '@tgh/exporter/registry-node'
import { REGISTRY_DIR, TGH_ROOT } from './paths'
import { usageSnippet } from './build'
import { CREDITS_FILE, LEGACY_NOTICES_FILE, creditsMd, pieceOfPath, withOrigin } from './credits'
import type { Fingerprint } from './types'

export interface AddOptions {
  /** escribir archivos (false = solo describir qué haría: clientes sin acceso al disco) */
  write?: boolean
  /** permitir piezas con licencia restringida (por defecto no) */
  allowRestricted?: boolean
}

export interface AddResult {
  added: string[]
  /** piezas que vinieron como dependencia de otras */
  transitive: string[]
  skipped: { id: string; reason: string }[]
  written: string[]
  existing: string[]
  /** dependencias npm que el proyecto no tiene */
  install: string | null
  css: { file: string; hint: string } | null
  usage: string[]
  warnings: string[]
}

const MANIFEST_FILE = 'puzel.json'

/** `@/components/...` → ruta relativa desde `fromFile` (proyectos sin alias `@/`). */
export function relativizeImports(code: string, fromFile: string, srcDir: string): string {
  return code.replace(/(["'])@\/((?:components|lib)\/[^"']+)\1/g, (_m, q: string, rest: string) => {
    let rel = posix.relative(posix.dirname(fromFile), posix.join(srcDir, rest))
    if (!rel.startsWith('.')) rel = `./${rel}`
    return `${q}${rel}${q}`
  })
}

/**
 * Ruta de escritura confinada al proyecto: sin `..`, sin escribir a través de symlinks (el archivo ni ninguna
 * carpeta intermedia existente) y con la ruta real dentro de la ruta real del proyecto.
 */
export function safeTarget(projectDir: string, rel: string): string {
  const root = realpathSync(projectDir)
  const abs = resolve(root, rel)
  if (abs !== root && !abs.startsWith(root + sep)) throw new Error(`Ruta fuera del proyecto: ${rel}`)
  let p = abs
  while (p !== root) {
    if (existsSync(p) || isLink(p)) {
      if (isLink(p)) throw new Error(`No escribo a través de un enlace simbólico: ${posix.relative(root, p) || rel}`)
      const real = realpathSync(p)
      if (real !== root && !real.startsWith(root + sep)) throw new Error(`Ruta fuera del proyecto: ${rel}`)
    }
    p = dirname(p)
  }
  return abs
}
const isLink = (p: string) => {
  try {
    return lstatSync(p).isSymbolicLink()
  } catch {
    return false
  }
}

let manifestCache: ManifestLike | null = null
export function loadManifest(): ManifestLike {
  manifestCache ??= JSON.parse(readFileSync(join(REGISTRY_DIR, 'dist', 'manifest.json'), 'utf8')) as ManifestLike
  return manifestCache
}

const readOr = (p: string) => (existsSync(p) ? readFileSync(p, 'utf8') : null)

export async function addPieces(ids: string[], fp: Fingerprint, o: AddOptions = {}, manifest: ManifestLike = loadManifest()): Promise<AddResult> {
  const write = o.write ?? true
  const byId = new Map(manifest.items.map((i) => [i.id, i]))
  const libs = new Map(manifest.libraries.map((l) => [l.library, l]))
  const skipped: AddResult['skipped'] = []
  const chosen: ManifestEntry[] = []
  for (const id of [...new Set(ids)]) {
    const it = byId.get(id)
    if (!it) skipped.push({ id, reason: 'no existe en la biblioteca' })
    else if (it.status === 'broken') skipped.push({ id, reason: 'marcada como rota en el smoke test' })
    else if (!o.allowRestricted && (it.source.licenseKind === 'restricted' || libs.get(it.library)?.licenseKind === 'restricted')) skipped.push({ id, reason: `licencia restringida (${it.source.license}): no se puede redistribuir` })
    else if ((it as { remote?: true }).remote) skipped.push({ id, reason: `se descarga desde su autor: corre «pnpm registry:fetch ${it.library}» (o «Descargar librería» en el Studio) y vuelve a intentar` })
    else chosen.push(it)
  }
  const empty: AddResult = { added: [], transitive: [], skipped, written: [], existing: [], install: null, css: null, usage: [], warnings: [] }
  if (!chosen.length) return empty

  // piezas ya instaladas con Puzel antes: se incluyen para regenerar los avisos de licencia completos
  const manifestPath = join(fp.dir, MANIFEST_FILE)
  const saved = JSON.parse(readOr(manifestPath) ?? '{"pieces":[]}') as { pieces: string[]; added?: Record<string, string> }
  const prev = saved.pieces
  const all = [...new Set([...prev, ...chosen.map((c) => c.id)])].filter((id) => byId.has(id))

  const result = await exportProject({
    data: { root: { props: {} }, content: all.map((id, k) => ({ type: id, props: { id: `puzel-${k}`, [VIEW_PROP]: 'component' } })) },
    manifest,
    loadSource: async (item, file) => readFileSync(join(REGISTRY_DIR, item.dir, file), 'utf8'),
    loadLibSource: async (p) => readOr(join(REGISTRY_DIR, 'lib', p)),
    loadLicense: async (lib) => readOr(join(REGISTRY_DIR, 'items', lib, 'LICENSE')),
    themeCss: readOr(join(TGH_ROOT, 'apps', 'studio', 'src', 'styles', 'theme.css')) ?? '',
    excludeRestricted: !o.allowRestricted,
  })
  const files = codeOnlyFiles(result)
  const src = fp.srcDir === '.' ? '' : fp.srcDir
  const written: string[] = []
  const existing: string[] = []
  const put = (rel: string, content: string, overwrite = false) => {
    const abs = safeTarget(fp.dir, rel)
    if (existsSync(abs) && !overwrite) {
      existing.push(rel)
      return
    }
    if (write) {
      mkdirSync(dirname(abs), { recursive: true })
      safeTarget(fp.dir, rel) // otra vez: mkdir pudo atravesar algo creado entretanto
      writeFileSync(abs, content, { flag: existsSync(abs) ? 'w' : 'wx' })
    }
    written.push(rel)
  }
  for (const [path, content] of Object.entries(files)) {
    if (!path.startsWith('src/components/') && !path.startsWith('src/lib/')) continue
    const rel = posix.join(src, path.slice('src/'.length))
    const code = fp.alias || !/\.(tsx?|jsx?)$/.test(rel) ? content : relativizeImports(content, rel, src || '.')
    // cabecera de origen: autor, licencia y enlace de la pieza a la que pertenece el archivo
    const owner = byId.get(pieceOfPath(path) ?? '')
    put(rel, owner ? withOrigin(rel, code, owner, libs.get(owner.library)) : code)
  }
  // CSS: con tema shadcn propio, solo el CSS de las piezas; si no, el tema de tgh completo
  const css = files['src/tgh-styles.css'] ?? ''
  const pieceCss = css.split('\n').filter((l) => l.startsWith('@import "./components/')).join('\n')
  const cssRel = posix.join(src, 'puzel.css')
  const cssContent = fp.shadcn ? pieceCss : css.replace(/^@import "tailwindcss";\n?/m, fp.tailwind ? '' : '@import "tailwindcss";\n')
  let cssOut: AddResult['css'] = null
  if (cssContent.trim()) {
    put(cssRel, cssContent + '\n', true)
    cssOut = { file: cssRel, hint: `importa "${cssRel}" en tu CSS principal (después de @import "tailwindcss")` }
  }
  // créditos acumulativos: todas las piezas instaladas con Puzel (también las de antes), con la fecha en que llegaron
  const today = new Date().toISOString().slice(0, 10)
  const added = Object.fromEntries(all.map((id) => [id, saved.added?.[id] ?? today]))
  const credits = creditsMd(all.map((id) => ({ id, addedAt: added[id]! })), manifest, (lib) => readOr(join(REGISTRY_DIR, 'items', lib, 'LICENSE')))
  put(CREDITS_FILE, credits + '\n', true)
  const warnings = result.warnings.slice(0, 8)
  if (existsSync(join(fp.dir, LEGACY_NOTICES_FILE))) warnings.push(`${LEGACY_NOTICES_FILE} quedó reemplazado por ${CREDITS_FILE}; puedes borrarlo.`)
  // se conserva lo demás de puzel.json (agente y modelos elegidos con `puzel open`)
  if (write) writeFileSync(safeTarget(fp.dir, MANIFEST_FILE), JSON.stringify({ ...saved, pieces: all, added, note: 'Piezas instaladas con Puzel (tgh). Créditos en CREDITS.md' }, null, 2) + '\n')

  const have = new Set(fp.deps)
  const missing = Object.entries(result.dependencies).filter(([k]) => !have.has(k) && k !== 'react' && k !== 'react-dom')
  const install = missing.length ? `npm install ${missing.map(([k, v]) => (v === 'latest' ? k : `${k}@${v}`)).join(' ')}` : null
  const direct = new Set(chosen.map((c) => c.id))
  // sin alias `@/`: la ruta queda relativa a la carpeta de código (src/ o la raíz)
  const usage = chosen.map((it) => (fp.alias ? usageSnippet(it as never) : usageSnippet(it as never).replace('"@/components/', '"./components/')))
  return {
    added: chosen.map((c) => c.id),
    transitive: result.items.map((i) => i.id).filter((id) => !direct.has(id) && !prev.includes(id)),
    skipped,
    written,
    existing,
    install,
    css: cssOut,
    usage,
    warnings,
  }
}


/**
 * `puzel credits`: regenera CREDITS.md desde puzel.json (piezas instaladas y fecha de cada una) y devuelve su texto.
 * Sirve si el archivo se borró o quedó de una versión anterior de Puzel.
 */
export function regenerateCredits(projectDir: string, o: { write?: boolean } = {}, manifest: ManifestLike = loadManifest()): string {
  const raw = readOr(join(projectDir, MANIFEST_FILE))
  if (!raw) throw new Error(`No hay ${MANIFEST_FILE} en ${projectDir}: todavía no agregaste piezas con Puzel.`)
  const saved = JSON.parse(raw) as { pieces: string[]; added?: Record<string, string> }
  const today = new Date().toISOString().slice(0, 10)
  const md = creditsMd(saved.pieces.map((id) => ({ id, addedAt: saved.added?.[id] ?? today })), manifest, (lib) => readOr(join(REGISTRY_DIR, 'items', lib, 'LICENSE')))
  if (o.write ?? true) writeFileSync(safeTarget(projectDir, CREDITS_FILE), md + '\n')
  return md
}
