/**
 * `add`: encaja piezas en un proyecto sin que su código pase por el modelo. Usa el exportador de Puzel (las mismas
 * reglas que «Exportar» del canvas: dependencias transitivas, imports reescritos, CSS y licencias) y escribe solo
 * lo que falta. Nunca pisa archivos existentes. Devuelve lo mínimo para usarlas: rutas, comando de instalación y uso.
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, resolve, sep } from 'node:path'
import { codeOnlyFiles, exportProject, type ManifestLike, type ManifestEntry } from '@puzel/exporter'
import { VIEW_PROP, idNuevo } from '@puzel/exporter/registry-node'
import { REGISTRY_DIR, PUZEL_ROOT } from './paths'
import { t } from './idioma'
import { propSummary, usageSnippet } from './build'
import { CREDITS_FILE, LEGACY_NOTICES_FILE, creditsMd, pieceOfPath, withOrigin } from './credits'
import { saveOriginal, sha, updateEstado } from './estado'
import type { Fingerprint } from './types'

export interface AddOptions {
  /** escribir archivos (false = solo describir qué haría: clientes sin acceso al disco) */
  write?: boolean
  /** permitir piezas con licencia restringida (por defecto no) */
  allowRestricted?: boolean
  /**
   * Carpeta sin proyecto: crear también la base (Vite + React + TypeScript + Tailwind v4, alias `@/` → src,
   * `src/page.tsx` con las piezas) en el mismo paso. Ahorra al agente crear y configurar el proyecto turno a turno.
   */
  scaffold?: boolean
  /** con scaffold: la app tiene varias páginas → React Router instalado y `<BrowserRouter>` en main.tsx */
  router?: boolean
}

export interface AddResult {
  added: string[]
  /** piezas que vinieron como dependencia de otras */
  transitive: string[]
  skipped: { id: string; reason: string }[]
  written: string[]
  existing: string[]
  /** dependencias npm que el proyecto no tiene (comando) */
  install: string | null
  /** las mismas, como especificadores «paquete@versión» */
  installPkgs: string[]
  /** se creó la base del proyecto (scaffold) */
  scaffolded: boolean
  /** la base trae React Router */
  router: boolean
  css: { file: string; hint: string; imported?: string } | null
  usage: string[]
  warnings: string[]
}

const MANIFEST_FILE = 'puzel.json'
const ROUTER_PKG = 'react-router-dom'
const ROUTER_VERSION = '^7.18.7'

/** Base con React Router: la dependencia en package.json y la página envuelta en `<BrowserRouter>`. */
export function withRouter(files: Record<string, string>): Record<string, string> {
  const out = { ...files }
  if (out['package.json']) {
    const pkg = JSON.parse(out['package.json']) as { dependencies?: Record<string, string> }
    pkg.dependencies = Object.fromEntries(Object.entries({ ...pkg.dependencies, [ROUTER_PKG]: ROUTER_VERSION }).sort(([a], [b]) => a.localeCompare(b)))
    out['package.json'] = JSON.stringify(pkg, null, 2) + '\n'
  }
  const main = out['src/main.tsx']
  if (main && !main.includes('BrowserRouter'))
    out['src/main.tsx'] = main
      .replace('import Page from "./page"', `import { BrowserRouter } from "${ROUTER_PKG}"\nimport Page from "./page"`)
      .replace('<Page />', '<BrowserRouter>\n      <Page />\n    </BrowserRouter>')
  return out
}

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
  if (abs !== root && !abs.startsWith(root + sep)) throw new Error(t('cli-2.add.ruta_fuera', { ruta: rel }))
  let p = abs
  while (p !== root) {
    if (existsSync(p) || isLink(p)) {
      if (isLink(p)) throw new Error(`No escribo a través de un enlace simbólico: ${posix.relative(root, p) || rel}`)
      const real = realpathSync(p)
      if (real !== root && !real.startsWith(root + sep)) throw new Error(t('cli-2.add.ruta_fuera', { ruta: rel }))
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
    if (!it) skipped.push({ id, reason: t('cli-2.add.no_existe') })
    else if (it.status === 'broken') skipped.push({ id, reason: t('cli-2.add.rota') })
    else if (!o.allowRestricted && (it.source.licenseKind === 'restricted' || libs.get(it.library)?.licenseKind === 'restricted')) skipped.push({ id, reason: t('cli-2.add.licencia_restringida', { licencia: it.source.license }) })
    else if ((it as { remote?: true }).remote) skipped.push({ id, reason: t('cli-2.add.descarga_autor', { lib: it.library }) })
    else chosen.push(it)
  }
  const empty: AddResult = { added: [], transitive: [], skipped, written: [], existing: [], install: null, installPkgs: [], scaffolded: false, router: false, css: null, usage: [], warnings: [] }
  // base sola (sin piezas): el agente encaja después solo las que va a usar
  if (!chosen.length && !o.scaffold) return empty

  // piezas ya instaladas con Puzel antes: se incluyen para regenerar los avisos de licencia completos
  const manifestPath = join(fp.dir, MANIFEST_FILE)
  const saved = JSON.parse(readOr(manifestPath) ?? '{"pieces":[]}') as { pieces: string[]; added?: Record<string, string> }
  const prev = saved.pieces.map(idNuevo) // tgh-mobile/… de antes de llamarse Puzel
  const all = [...new Set([...prev, ...chosen.map((c) => c.id)])].filter((id) => byId.has(id))

  const result = await exportProject({
    // base nueva: la página inicial usa las demos (datos de ejemplo, compilan y se ven bien solas); el agente la reescribe
    data: { root: { props: {} }, content: all.map((id, k) => ({ type: id, props: { id: `puzel-${k}`, [VIEW_PROP]: o.scaffold && byId.get(id)?.demo ? 'demo' : 'component' } })) },
    manifest,
    loadSource: async (item, file) => readFileSync(join(REGISTRY_DIR, item.dir, file), 'utf8'),
    loadLibSource: async (p) => readOr(join(REGISTRY_DIR, 'lib', p)),
    loadLicense: async (lib) => readOr(join(REGISTRY_DIR, 'items', lib, 'LICENSE')),
    themeCss: readOr(join(PUZEL_ROOT, 'apps', 'studio', 'src', 'styles', 'theme.css')) ?? '',
    excludeRestricted: !o.allowRestricted,
  })
  const scaffold = !!o.scaffold
  if (scaffold && write) mkdirSync(fp.dir, { recursive: true })
  const router = scaffold && !!o.router
  const files = scaffold ? (router ? withRouter(result.files) : result.files) : codeOnlyFiles(result)
  const src = scaffold ? 'src' : fp.srcDir === '.' ? '' : fp.srcDir
  const alias = scaffold ? 'src' : fp.alias
  const written: string[] = []
  const existing: string[] = []
  // archivos de pieza escritos ahora → sha256, para que `puzel mapa` sepa después qué cambió
  const hashes: Record<string, { pieza: string; sha: string; content: string }> = {}
  const put = (rel: string, content: string, overwrite = false, pieza?: string) => {
    const abs = safeTarget(fp.dir, rel)
    if (existsSync(abs) && !overwrite) {
      existing.push(rel)
      return
    }
    if (pieza) hashes[rel] = { pieza, sha: sha(content), content }
    if (write) {
      mkdirSync(dirname(abs), { recursive: true })
      safeTarget(fp.dir, rel) // otra vez: mkdir pudo atravesar algo creado entretanto
      writeFileSync(abs, content, { flag: existsSync(abs) ? 'w' : 'wx' })
    }
    written.push(rel)
  }
  // base del proyecto: todo lo del exportador menos sus avisos (los reemplaza CREDITS.md)
  if (scaffold) for (const [path, content] of Object.entries(files)) if (!path.startsWith('src/components/') && !path.startsWith('src/lib/') && path !== 'THIRD_PARTY_NOTICES.md') put(path, content)
  for (const [path, content] of Object.entries(files)) {
    if (!path.startsWith('src/components/') && !path.startsWith('src/lib/')) continue
    const rel = posix.join(src, path.slice('src/'.length))
    const code = alias || !/\.(tsx?|jsx?)$/.test(rel) ? content : relativizeImports(content, rel, src || '.')
    // cabecera de origen: autor, licencia y enlace de la pieza a la que pertenece el archivo
    const owner = byId.get(pieceOfPath(path) ?? '')
    put(rel, owner ? withOrigin(rel, code, owner, libs.get(owner.library)) : code, false, owner?.id)
  }
  // CSS: con tema shadcn propio, solo el CSS de las piezas; si no, el tema de Puzel completo
  const css = files['src/puzel-styles.css'] ?? ''
  const pieceCss = css.split('\n').filter((l) => l.startsWith('@import "./components/')).join('\n')
  const cssRel = posix.join(src, 'puzel.css')
  // tema propio (shadcn) o la base que creó Puzel (su index.css ya trae el tema de Puzel): solo el CSS de las piezas
  const themed = fp.shadcn || hasPuzelTheme(fp.dir, src)
  const cssContent = themed ? pieceCss : css.replace(/^@import "tailwindcss";\n?/m, fp.tailwind ? '' : '@import "tailwindcss";\n')
  let cssOut: AddResult['css'] = null
  // en la base nueva, src/index.css del exportador ya trae el tema y el CSS de las piezas
  // React Native no usa CSS: ni puzel.css ni el aviso de importarlo (el agente lo intentaba en una app Expo)
  if (!scaffold && cssContent.trim() && fp.runtime !== 'react-native') {
    put(cssRel, cssContent + '\n', true)
    const imported = write ? importCss(fp.dir, src, cssRel) : null
    cssOut = { file: cssRel, hint: t('cli-2.add.css.importa', { archivo: cssRel }), ...(imported ? { imported } : {}) }
  }
  // créditos acumulativos: todas las piezas instaladas con Puzel (también las de antes), con la fecha en que llegaron
  const today = new Date().toISOString().slice(0, 10)
  const added = Object.fromEntries(all.map((id) => [id, saved.added?.[id] ?? today]))
  const credits = creditsMd(all.map((id) => ({ id, addedAt: added[id]! })), manifest, (lib) => readOr(join(REGISTRY_DIR, 'items', lib, 'LICENSE')))
  put(CREDITS_FILE, credits + '\n', true)
  const warnings = result.warnings.slice(0, 8)
  if (existsSync(join(fp.dir, LEGACY_NOTICES_FILE))) warnings.push(t('cli-2.add.notices_reemplazado', { archivo: LEGACY_NOTICES_FILE, nuevo: CREDITS_FILE }))
  // se conserva lo demás de puzel.json (agente y modelos elegidos con `puzel open`)
  if (write) writeFileSync(safeTarget(fp.dir, MANIFEST_FILE), JSON.stringify({ ...saved, pieces: all, added, note: 'Piezas instaladas con Puzel. Créditos en CREDITS.md' }, null, 2) + '\n')
  if (write && Object.keys(hashes).length) {
    for (const h of Object.values(hashes)) saveOriginal(fp.dir, h.content)
    updateEstado(fp.dir, (e) => {
      for (const [rel, h] of Object.entries(hashes)) e.archivos[rel] = { pieza: h.pieza, sha: h.sha }
    })
  }

  const have = new Set(fp.deps)
  const missing = scaffold ? [] : Object.entries(result.dependencies).filter(([k]) => !have.has(k) && k !== 'react' && k !== 'react-dom')
  const installPkgs = missing.map(([k, v]) => (v === 'latest' ? k : `${k}@${v}`))
  const install = installPkgs.length ? `npm install ${installPkgs.join(' ')}` : null
  const direct = new Set(chosen.map((c) => c.id))
  // sin alias `@/`: la ruta queda relativa a la carpeta de código (src/ o la raíz). Con las props a la vista, el
  // agente no necesita abrir el archivo de la pieza para saber cómo usarla.
  const usage = chosen.map((it) => {
    const snip = alias ? usageSnippet(it as never) : usageSnippet(it as never).replace('"@/components/', '"./components/')
    const props = Object.entries(it.props ?? {}).map(([k, p]) => propSummary(k, p as never))
    return props.length ? `${snip}\n  props: ${props.slice(0, 8).join(', ')}${props.length > 8 ? ', …' : ''}` : snip
  })
  return {
    added: chosen.map((c) => c.id),
    transitive: result.items.map((i) => i.id).filter((id) => !direct.has(id) && !prev.includes(id)),
    skipped,
    written,
    existing,
    install,
    installPkgs,
    scaffolded: scaffold,
    router,
    css: cssOut,
    usage,
    warnings,
  }
}


/** CSS principal habitual de un proyecto (Vite, Next, Remix). */
const MAIN_CSS = ['index.css', 'main.css', 'globals.css', 'app/globals.css', 'styles/globals.css', 'app.css', 'App.css', 'styles.css']

/**
 * Importa el CSS de las piezas en el CSS principal del proyecto (una sola vez). Va después de `@import "tailwindcss"`
 * (o al principio: los @import deben ir antes que cualquier regla). Devuelve el archivo tocado, o null si no lo hay.
 */
/** ¿El CSS principal ya trae el tema de Puzel? (la base que crea Puzel lo incluye en src/index.css) */
function hasPuzelTheme(dir: string, src: string): boolean {
  for (const r of src ? [src, ''] : ['']) for (const c of MAIN_CSS) if (readOr(join(dir, r, c))?.includes(PUZEL_THEME_MARK)) return true
  return false
}
const PUZEL_THEME_MARK = 'Compartidos por el Studio y el runtime de preview'

export function importCss(dir: string, src: string, cssRel: string): string | null {
  const roots = src ? [src, ''] : ['']
  for (const r of roots)
    for (const c of MAIN_CSS) {
      const rel = posix.join(r, c)
      if (rel === cssRel) continue
      const abs = join(dir, rel)
      if (!existsSync(abs)) continue
      const css = readFileSync(abs, 'utf8')
      let spec = posix.relative(posix.dirname(rel), cssRel)
      if (!spec.startsWith('.')) spec = `./${spec}`
      if (css.includes(posix.basename(cssRel))) return rel
      const line = `@import "${spec}";`
      const tw = /^@import\s+["']tailwindcss["'][^\n]*\n?/m.exec(css)
      const next = tw ? css.slice(0, tw.index + tw[0].length) + (tw[0].endsWith('\n') ? '' : '\n') + line + '\n' + css.slice(tw.index + tw[0].length) : `${line}\n${css}`
      writeFileSync(safeTarget(dir, rel), next)
      return rel
    }
  return null
}

/**
 * `puzel credits`: regenera CREDITS.md desde puzel.json (piezas instaladas y fecha de cada una) y devuelve su texto.
 * Sirve si el archivo se borró o quedó de una versión anterior de Puzel.
 */
export function regenerateCredits(projectDir: string, o: { write?: boolean } = {}, manifest: ManifestLike = loadManifest()): string {
  const raw = readOr(join(projectDir, MANIFEST_FILE))
  if (!raw) throw new Error(t('cli-2.add.credits.sin_manifiesto', { archivo: MANIFEST_FILE, dir: projectDir }))
  const saved = JSON.parse(raw) as { pieces: string[]; added?: Record<string, string> }
  const today = new Date().toISOString().slice(0, 10)
  const md = creditsMd(saved.pieces.map((id) => ({ id: idNuevo(id), addedAt: saved.added?.[id] ?? today })), manifest, (lib) => readOr(join(REGISTRY_DIR, 'items', lib, 'LICENSE')))
  if (o.write ?? true) writeFileSync(safeTarget(projectDir, CREDITS_FILE), md + '\n')
  return md
}
