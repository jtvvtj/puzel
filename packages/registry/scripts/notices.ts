/**
 * Genera THIRD_PARTY_NOTICES.md (raíz del repo) con los avisos de licencia de todo lo vendorizado
 * en packages/registry/items y de las dependencias npm del registry.
 *
 *   pnpm --filter @puzel/registry notices           → escribe THIRD_PARTY_NOTICES.md
 *   pnpm --filter @puzel/registry notices -- --check → exit 1 si el archivo no está al día (para CI)
 *   ... -- --out <ruta>                           → escribe en otra ruta
 *
 * También regenera la tabla de docs/licencias.md (entre marcadores) y `--check` la verifica.
 * La salida es determinista (sin fechas ni rutas absolutas) para que `--check` sea estable.
 * Fuentes de verdad: items/<lib>/library.json, items/<lib>/LICENSE y el campo `source` de cada item.json.
 */
import { existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

type LicenseKind = 'permissive' | 'attribution' | 'restricted'

type LibraryJson = {
  library: string
  title: string
  url: string
  repo?: string
  license: string
  licenseKind: LicenseKind
  notes?: string
}

type ItemSource = {
  url: string
  repo?: string
  license: string
  licenseKind: LicenseKind
  author?: string
  attribution?: string
}

type LibraryReport = {
  info: LibraryJson
  licenseText: string | null
  itemCount: number
  /** items cuya licencia difiere de la de la librería: licencia → nombres */
  divergent: Map<string, string[]>
  authors: Set<string>
  attributions: Set<string>
}

const registryRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const repoRoot = resolve(registryRoot, '..', '..')
const itemsDir = join(registryRoot, 'items')

const args = process.argv.slice(2)
const check = args.includes('--check')
const outIdx = args.indexOf('--out')
const outPath = outIdx >= 0 && args[outIdx + 1] ? resolve(process.cwd(), args[outIdx + 1]!) : join(repoRoot, 'THIRD_PARTY_NOTICES.md')

const isDir = (p: string) => existsSync(p) && statSync(p).isDirectory()
const readJson = <T>(p: string): T | null => {
  try {
    return JSON.parse(readFileSync(p, 'utf8')) as T
  } catch {
    return null
  }
}

const KIND_LABEL: Record<LicenseKind, string> = {
  permissive: 'Permisiva',
  attribution: 'Requiere atribución',
  restricted: 'Restringida (uso privado, no redistribuir)',
}

// ───────────────────────── Librerías vendorizadas ─────────────────────────
const warnings: string[] = []
const libraries: LibraryReport[] = []

for (const lib of readdirSync(itemsDir).sort()) {
  const libDir = join(itemsDir, lib)
  if (!isDir(libDir)) continue
  const info = readJson<LibraryJson>(join(libDir, 'library.json'))
  if (!info) {
    warnings.push(`${lib}: sin library.json válido (omitida)`)
    continue
  }
  const licensePath = join(libDir, 'LICENSE')
  const licenseText = existsSync(licensePath) ? readFileSync(licensePath, 'utf8').replace(/\r\n/g, '\n').trim() : null
  if (!licenseText) warnings.push(`${lib}: falta items/${lib}/LICENSE`)

  const report: LibraryReport = { info, licenseText, itemCount: 0, divergent: new Map(), authors: new Set(), attributions: new Set() }
  for (const name of readdirSync(libDir).sort()) {
    const itemJson = join(libDir, name, 'item.json')
    if (!existsSync(itemJson)) continue
    const item = readJson<{ source?: ItemSource }>(itemJson)
    if (!item?.source) {
      warnings.push(`${lib}/${name}: item.json sin "source"`)
      continue
    }
    report.itemCount++
    const s = item.source
    if (s.author) report.authors.add(s.author.trim())
    if (s.attribution) report.attributions.add(s.attribution.trim())
    if (normLicense(s.license) !== normLicense(info.license)) {
      const list = report.divergent.get(s.license) ?? []
      list.push(name)
      report.divergent.set(s.license, list)
    }
  }
  if (report.itemCount > 0) libraries.push(report)
}

function normLicense(l: string) {
  return l.toLowerCase().replace(/[\s_]+/g, '').replace(/license$/, '')
}

// ───────────────────────── Dependencias npm del registry ─────────────────────────
type NpmDep = { name: string; version: string; license: string; repo?: string }
const npmDeps: NpmDep[] = []
{
  const pkg = readJson<{ dependencies?: Record<string, string> }>(join(registryRoot, 'package.json'))
  const require = createRequire(join(registryRoot, 'package.json'))
  for (const name of Object.keys(pkg?.dependencies ?? {}).sort()) {
    const meta = findPackageJson(require, name)
    if (!meta) {
      npmDeps.push({ name, version: '?', license: 'desconocida (no instalada)' })
      continue
    }
    const license =
      typeof meta.license === 'string'
        ? meta.license
        : Array.isArray(meta.licenses)
          ? meta.licenses.map((l) => (typeof l === 'string' ? l : l.type)).join(' OR ')
          : 'desconocida'
    const repoRaw = typeof meta.repository === 'string' ? meta.repository : meta.repository?.url
    npmDeps.push({ name, version: meta.version ?? '?', license, repo: repoRaw ? cleanRepo(repoRaw) : undefined })
  }
}

type PkgMeta = {
  version?: string
  license?: string
  licenses?: (string | { type: string })[]
  repository?: string | { url?: string }
}

function findPackageJson(require: NodeRequire, name: string): PkgMeta | null {
  try {
    return readJson<PkgMeta>(require.resolve(`${name}/package.json`))
  } catch {
    // paquetes con "exports" que no exponen package.json: subir desde el entry point
    try {
      let dir = dirname(require.resolve(name))
      for (let i = 0; i < 6; i++) {
        const p = join(dir, 'package.json')
        const meta = readJson<PkgMeta & { name?: string }>(p)
        if (meta?.name === name) return meta
        dir = dirname(dir)
      }
    } catch {
      /* no instalado */
    }
    return null
  }
}

function cleanRepo(url: string) {
  return url
    .replace(/^git\+/, '')
    .replace(/^git:\/\//, 'https://')
    .replace(/^github:/, 'https://github.com/')
    .replace(/^ssh:\/\/git@github\.com\//, 'https://github.com/')
    .replace(/\.git$/, '')
}

// ───────────────────────── Render ─────────────────────────
const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')
const totalItems = libraries.reduce((n, l) => n + l.itemCount, 0)
const restricted = libraries.filter((l) => l.info.licenseKind === 'restricted')

const lines: string[] = []
lines.push('# Avisos de terceros (THIRD_PARTY_NOTICES)')
lines.push('')
lines.push('<!-- Archivo generado por packages/registry/scripts/notices.ts — no editar a mano. -->')
lines.push('<!-- Regenerar: pnpm --filter @puzel/registry notices -->')
lines.push('')
lines.push(
  `Este repositorio incluye código de **${libraries.length} librerías de terceros** (${totalItems.toLocaleString('es-CL')} componentes en \`packages/registry/items\`). ` +
    'Cada una conserva su licencia original, reproducida íntegra más abajo. Las licencias permisivas (MIT, Apache-2.0, ISC, BSD) exigen mantener este aviso al redistribuir el código.',
)
lines.push('')
if (restricted.length) {
  lines.push('> [!WARNING]')
  lines.push(
    `> ${restricted.map((l) => `**${l.info.title}**`).join(', ')} ${restricted.length === 1 ? 'tiene' : 'tienen'} licencias **restringidas**: se pueden usar dentro de aplicaciones, ` +
      'pero no redistribuir ni vender los componentes en sí. Por eso el Studio los marca como «Uso privado» y el exportador del canvas advierte y los señala en el README y THIRD_PARTY_NOTICES del proyecto exportado.',
  )
  lines.push('')
}
lines.push('Tabla de licencias explicada en español: [`docs/licencias.md`](docs/licencias.md).')
lines.push('')
lines.push('## Resumen')
lines.push('')
lines.push('| Librería | Componentes | Licencia | Tipo | Fuente |')
lines.push('| --- | ---: | --- | --- | --- |')
for (const l of libraries) {
  const src = l.info.repo ?? l.info.url
  lines.push(`| [${esc(l.info.title)}](#${anchor(l.info.title)}) | ${l.itemCount} | ${esc(l.info.license)} | ${KIND_LABEL[l.info.licenseKind]} | <${src}> |`)
}
lines.push('')

lines.push('## Librerías vendorizadas')
lines.push('')
for (const l of libraries) {
  lines.push(`### ${l.info.title}`)
  lines.push('')
  lines.push(`- **Carpeta:** \`packages/registry/items/${l.info.library}/\` (${l.itemCount} componentes)`)
  lines.push(`- **Sitio:** <${l.info.url}>`)
  if (l.info.repo) lines.push(`- **Repositorio:** <${l.info.repo}>`)
  lines.push(`- **Licencia:** ${l.info.license} — ${KIND_LABEL[l.info.licenseKind]}`)
  if (l.info.notes) lines.push(`- **Notas:** ${l.info.notes.replace(/\n/g, ' ')}`)
  const authors = [...l.authors].sort()
  if (authors.length) lines.push(`- **Autores:** ${authors.slice(0, 12).join(', ')}${authors.length > 12 ? ` y ${authors.length - 12} más` : ''}`)
  for (const a of [...l.attributions].sort().slice(0, 5)) lines.push(`- **Atribución:** ${a.replace(/\n/g, ' ')}`)
  for (const [lic, names] of [...l.divergent.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(`- **Con licencia distinta (${lic}):** ${names.length} componente(s): ${names.slice(0, 10).join(', ')}${names.length > 10 ? '…' : ''}`)
  }
  lines.push('')
  if (l.licenseText) {
    lines.push('<details>')
    lines.push(`<summary>Texto de la licencia (${esc(l.info.license)})</summary>`)
    lines.push('')
    lines.push('```text')
    lines.push(l.licenseText.replace(/```/g, "'''"))
    lines.push('```')
    lines.push('')
    lines.push('</details>')
  } else {
    lines.push('_Falta el archivo LICENSE de esta librería._')
  }
  lines.push('')
}

// Código que Puzel copia fuera del registry: su licencia pide incluir el aviso y el texto completo.
const vscodeLicense = join(repoRoot, 'apps', 'studio', 'src', 'escritorio', 'scm', 'LICENSE-vscode.txt')
if (!existsSync(vscodeLicense)) throw new Error(`falta ${vscodeLicense}: el código copiado de VS Code exige su licencia`)
lines.push('## Código copiado en el programa', '')
lines.push('### Visual Studio Code (Code - OSS)', '')
lines.push('- **Archivos:** `apps/studio/src/escritorio/scm/quick-diff.ts` y `apps/studio/src/escritorio/scm/grafico-carriles.ts`, adaptados de VS Code.')
lines.push('- **Repositorio:** <https://github.com/microsoft/vscode>')
lines.push('- **Licencia:** MIT — Permisiva', '')
lines.push('<details>', '<summary>Texto de la licencia (MIT)</summary>', '', '```text')
lines.push(readFileSync(vscodeLicense, 'utf8').replace(/\r\n/g, '\n').trim(), '```', '', '</details>', '')
lines.push('### Codicons', '')
lines.push('- **Uso:** íconos del Control de código, del paquete `@vscode/codicons`. © Microsoft Corporation, sin cambios.')
lines.push('- **Repositorio:** <https://github.com/microsoft/vscode-codicons>')
lines.push('- **Licencia:** íconos [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) y código MIT. Los textos completos vienen dentro del paquete.', '')

lines.push('## Dependencias npm del registry')
lines.push('')
lines.push('Paquetes que los componentes importan en tiempo de ejecución (`packages/registry/package.json`). Sus licencias viajan dentro de cada paquete en `node_modules`.')
lines.push('')
lines.push('| Paquete | Versión | Licencia | Repositorio |')
lines.push('| --- | --- | --- | --- |')
for (const d of npmDeps) lines.push(`| \`${d.name}\` | ${d.version} | ${esc(d.license)} | ${d.repo ? `<${d.repo}>` : '—'} |`)
lines.push('')

function anchor(title: string) {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s/g, '-')
}

const output = lines.join('\n')

// ───────────────────────── Tabla de docs/licencias.md ─────────────────────────
// Se reemplaza solo el bloque entre los marcadores; el resto del documento se edita a mano.
const DOC_START = '<!-- tabla-licencias:inicio (generado por packages/registry/scripts/notices.ts) -->'
const DOC_END = '<!-- tabla-licencias:fin -->'
const docPath = join(repoRoot, 'docs', 'licencias.md')
const EXPORT_LABEL: Record<LicenseKind, string> = { permissive: 'Sí', attribution: 'Sí, con crédito', restricted: 'No (uso privado)' }
const docTable = [
  DOC_START,
  '',
  `${libraries.length} librerías · ${totalItems.toLocaleString('es-CL')} componentes.`,
  '',
  '| Librería | Carpeta | Componentes | Licencia | Tipo | ¿Export público? | Fuente |',
  '| --- | --- | ---: | --- | --- | --- | --- |',
  ...libraries.map((l) => {
    const div = l.divergent.size ? ` (+${[...l.divergent.values()].reduce((n, x) => n + x.length, 0)} con otra licencia)` : ''
    return `| ${esc(l.info.title)} | \`${l.info.library}\` | ${l.itemCount}${div} | ${esc(l.info.license)} | ${KIND_LABEL[l.info.licenseKind]} | ${EXPORT_LABEL[l.info.licenseKind]} | <${l.info.repo ?? l.info.url}> |`
  }),
  '',
  DOC_END,
].join('\n')
let docCurrent: string | null = null
let docNext: string | null = null
if (outIdx < 0 && existsSync(docPath)) {
  docCurrent = readFileSync(docPath, 'utf8')
  const a = docCurrent.indexOf(DOC_START)
  const b = docCurrent.indexOf(DOC_END)
  if (a >= 0 && b > a) docNext = docCurrent.slice(0, a) + docTable + docCurrent.slice(b + DOC_END.length)
  else warnings.push('docs/licencias.md sin marcadores de tabla (no se actualizó)')
}

for (const w of warnings) console.warn(`⚠ ${w}`)

if (check) {
  const current = existsSync(outPath) ? readFileSync(outPath, 'utf8') : ''
  let ok = true
  if (current !== output) {
    console.error(`✗ ${outPath} no está al día. Corre: pnpm --filter @puzel/registry notices`)
    ok = false
  }
  if (docNext !== null && docNext !== docCurrent) {
    console.error('✗ docs/licencias.md (tabla) no está al día. Corre: pnpm --filter @puzel/registry notices')
    ok = false
  }
  if (!ok) process.exit(1)
  console.log(`✓ THIRD_PARTY_NOTICES al día (${libraries.length} librerías, ${totalItems} componentes, ${npmDeps.length} paquetes npm)`)
} else {
  const write = (path: string, text: string) => {
    const tmp = `${path}.${process.pid}.tmp`
    writeFileSync(tmp, text)
    renameSync(tmp, path)
  }
  write(outPath, output)
  if (docNext !== null && docNext !== docCurrent) write(docPath, docNext)
  console.log(`✓ ${outPath} (${libraries.length} librerías, ${totalItems} componentes, ${npmDeps.length} paquetes npm)`)
  if (docNext !== null) console.log('✓ docs/licencias.md (tabla)')
}
