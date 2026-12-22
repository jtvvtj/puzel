/**
 * Data de Puck → proyecto Vite + React + TS + Tailwind v4 completo.
 * Copia los componentes usados (y sus registryDependencies transitivas) con los imports
 * reescritos, arma package.json con versiones exactas del registry, CSS, avisos de licencia y README.
 */
import { tryFormatTsx } from './format'
import { depName, importSpecifiers, packageName, parseRegSpecifier, rewriteRegistryImports } from './imports'
import { generatePageSource, type CustomComponentFile } from './page'
import { exclusionMessage, isRestricted, restrictedClosure } from './registry-node'
import { shadcnCommands as buildShadcnCommands } from './shadcn'
import { PERMISSIVE_ICON_SETS } from './icons'
import type { FileMap, LibraryInfo, ManifestEntry, ManifestLike, PuckData } from './types'
import { BASE_RUNTIME_DEPS, FALLBACK_VERSIONS, REGISTRY_VERSIONS, TOOLING_VERSIONS } from './versions'

export interface ExportInput {
  data: PuckData
  manifest: ManifestLike
  /** Fuente cruda de un archivo de un item (`item.dir/file`). */
  loadSource: (item: ManifestEntry, file: string) => Promise<string>
  /** Fuente cruda de `packages/registry/lib/<path>` (p. ej. "utils.ts"). null si no existe. */
  loadLibSource?: (path: string) => Promise<string | null>
  /** Texto de `items/<library>/LICENSE`. */
  loadLicense?: (library: string) => Promise<string | null>
  /** Tokens del tema shadcn (apps/studio/src/styles/theme.css). */
  themeCss: string
  /** Versiones npm (por defecto las de packages/registry/package.json). */
  registryVersions?: Record<string, string>
  projectName?: string
  theme?: 'light' | 'dark'
  /**
   * Omite los items con licencia `restricted` (y los que dependen de ellos): en page.tsx quedan como
   * comentario, no se copian, no suman dependencias ni avisos de licencia. Por defecto false.
   */
  excludeRestricted?: boolean
}

export interface RestrictedUse {
  id: string
  title: string
  license: string
  library: string
}

export interface ExportResult {
  /** nombre del paquete / carpeta raíz del ZIP */
  name: string
  /** page.tsx formateado */
  page: string
  files: FileMap
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
  /** items incluidos (directos + transitivos) */
  items: ManifestEntry[]
  libraries: (LibraryInfo & { items: string[] })[]
  restricted: RestrictedUse[]
  /** items excluidos por `excludeRestricted` (los del canvas y los arrastrados por dependencias) */
  excluded: RestrictedUse[]
  warnings: string[]
  commands: { label: string; command: string }[]
  /** comandos `npx shadcn add` alternativos para items que vienen de registries shadcn */
  shadcnCommands: string[]
  /** `pnpm add …` con las dependencias npm de runtime (para la opción "solo código") */
  installCommand: string
}

const DEFAULT_UTILS = `import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
`

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'mi-proyecto'

const sortObj = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)))
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const isCode = (f: string) => /\.(tsx|ts|jsx|js|mjs)$/.test(f)

export async function exportProject(input: ExportInput): Promise<ExportResult> {
  const { data, manifest, loadSource } = input
  const versions = { ...FALLBACK_VERSIONS, ...(input.registryVersions ?? REGISTRY_VERSIONS) }
  const itemsById = new Map(manifest.items.map((i) => [i.id, i]))
  const libsById = new Map(manifest.libraries.map((l) => [l.library, l]))
  const title = (typeof data.root?.props?.title === 'string' && data.root.props.title.trim()) || input.projectName || 'Mi proyecto'
  const name = slugify(input.projectName || title)

  const exclude = input.excludeRestricted ? restrictedClosure(manifest) : undefined
  const excludedIds = new Set<string>()
  const page = generatePageSource(data, manifest, { exclude })
  for (const id of page.excluded) excludedIds.add(id)
  const warnings = [...page.warnings]
  const files: FileMap = {}
  const npm = new Set<string>(BASE_RUNTIME_DEPS)
  const libFiles = new Set<string>(['utils.ts'])

  /* ── 1. items + registryDependencies transitivas ── */
  const included = new Map<string, { item: ManifestEntry; demo: boolean }>()
  const queue: { item: ManifestEntry; demo: boolean }[] = page.items.map(({ item, view }) => ({ item, demo: view === 'demo' }))
  const scanRefs = (code: string, from: string) => {
    for (const spec of importSpecifiers(code)) {
      const pkg = packageName(spec)
      if (pkg) {
        if (pkg !== 'react' && pkg !== 'react-dom') npm.add(pkg)
        continue
      }
      const ref = parseRegSpecifier(spec) ?? (spec.startsWith('@/components/') ? parseRegSpecifier(`@reg/${spec.slice('@/components/'.length)}`) : null)
      if (spec.startsWith('@/lib/')) libFiles.add(spec.slice('@/lib/'.length))
      if (!ref) continue
      if (ref.kind === 'lib') libFiles.add(ref.path)
      else {
        const dep = itemsById.get(ref.id)
        if (dep) queue.push({ item: dep, demo: false })
        else warnings.push(`${from} importa "${spec}", que no existe en el registry.`)
      }
    }
  }

  /* ── 1b. Custom JSX: sus imports (@reg/..., npm) también cuentan ── */
  const customFiles: CustomComponentFile[] = page.customComponents
  for (const c of customFiles) scanRefs(c.code, c.path)

  while (queue.length) {
    const { item, demo } = queue.shift()!
    const ex = exclude?.get(item.id)
    if (ex) {
      // un import directo (no declarado en registryDependencies) hacia un item excluido: queda roto
      if (!excludedIds.has(item.id)) warnings.push(`${exclusionMessage(item.id, ex)} Revisa los imports que lo usan.`)
      excludedIds.add(item.id)
      continue
    }
    const prev = included.get(item.id)
    if (prev && (prev.demo || !demo)) continue
    const needFiles = prev ? (demo && item.demo ? [item.demo] : []) : [...item.files, ...(demo && item.demo ? [item.demo] : [])]
    included.set(item.id, { item, demo: demo || !!prev?.demo })
    for (const dep of item.registryDependencies) {
      const d = itemsById.get(dep)
      if (d) queue.push({ item: d, demo: false })
      else warnings.push(`${item.id}: registryDependency inexistente ${dep}`)
    }
    if (!prev) for (const dep of item.dependencies) npm.add(depName(dep))
    const extra = prev ? [] : ([item.tailwindCss, item.css].filter(Boolean) as string[])
    for (const file of [...needFiles, ...extra]) {
      let src: string
      try {
        src = await loadSource(item, file)
      } catch (e) {
        warnings.push(`No se pudo leer ${item.id}/${file}: ${e instanceof Error ? e.message : String(e)}`)
        continue
      }
      if (isCode(file)) {
        scanRefs(src, `${item.id}/${file}`)
        src = rewriteRegistryImports(src)
      }
      files[`src/components/${item.library}/${item.name}/${file}`] = src
    }
  }

  /* ── 2. Custom JSX ── */
  for (const c of customFiles) {
    const formatted = await tryFormatTsx(rewriteRegistryImports(c.code), c.path)
    if (formatted.error) warnings.push(`El bloque ${c.name} tiene errores de sintaxis: ${formatted.error}`)
    files[c.path] = formatted.code
  }
  if (page.usesIconify) npm.add('@iconify/react')

  /* ── 3. lib/ (cn, hooks compartidos) ── */
  for (const p of libFiles) {
    const candidates = /\.(tsx?|jsx?)$/.test(p) ? [p] : [`${p}.ts`, `${p}.tsx`, `${p}/index.ts`]
    let done = false
    for (const c of candidates) {
      const src = input.loadLibSource ? await input.loadLibSource(c).catch(() => null) : c === 'utils.ts' ? DEFAULT_UTILS : null
      if (src != null) {
        scanRefs(src, `lib/${c}`)
        files[`src/lib/${c}`] = rewriteRegistryImports(src)
        done = true
        break
      }
    }
    if (!done) {
      if (p === 'utils.ts' || p === 'utils') files['src/lib/utils.ts'] = DEFAULT_UTILS
      else warnings.push(`No se encontró @reg/lib/${p}`)
    }
  }
  // scanRefs de lib/ puede haber agregado items nuevos (raro): se avisa en vez de iterar de nuevo.
  if (queue.length) warnings.push('Hay dependencias de lib/ hacia items que no se copiaron; revisa los imports.')

  /* ── 4. dependencias npm ── */
  const dependencies: Record<string, string> = {}
  for (const pkg of npm) {
    const v = versions[pkg]
    if (v) dependencies[pkg] = v
    else {
      dependencies[pkg] = 'latest'
      warnings.push(`No hay versión registrada para "${pkg}"; se usó "latest".`)
    }
  }
  const devDependencies: Record<string, string> = { ...TOOLING_VERSIONS }

  /* ── 5. librerías, licencias, restringidos ── */
  const includedItems = [...included.values()].map((v) => v.item).sort((a, b) => a.id.localeCompare(b.id))
  const libItems = new Map<string, string[]>()
  for (const it of includedItems) libItems.set(it.library, [...(libItems.get(it.library) ?? []), it.id])
  const libraries = [...libItems.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([lib, ids]) => ({
      ...(libsById.get(lib) ?? { library: lib, title: lib, url: 'https://example.invalid', license: 'desconocida', licenseKind: 'restricted' as const }),
      items: ids,
    }))
  for (const l of libraries) if (!libsById.has(l.library)) warnings.push(`La librería ${l.library} no tiene library.json: licencia desconocida.`)
  const restricted: RestrictedUse[] = includedItems
    .filter((it) => isRestricted(it, libsById.get(it.library)?.licenseKind))
    .map((it) => ({ id: it.id, title: it.title, license: it.source.license, library: it.library }))
  const excluded: RestrictedUse[] = [...excludedIds]
    .sort()
    .map((id) => itemsById.get(id)!)
    .map((it) => ({ id: it.id, title: it.title, license: it.source.license, library: it.library }))
  const licenseTexts = new Map<string, string | null>()
  for (const l of libraries) licenseTexts.set(l.library, input.loadLicense ? await input.loadLicense(l.library).catch(() => null) : null)

  /* ── 6. CSS ── */
  const cssImports: string[] = []
  for (const it of includedItems) {
    for (const f of [it.tailwindCss, it.css].filter(Boolean) as string[]) {
      const p = `src/components/${it.library}/${it.name}/${f}`
      if (files[p] !== undefined) cssImports.push(`@import "./components/${it.library}/${it.name}/${f}";`)
    }
  }
  files['src/index.css'] = buildIndexCss(input.themeCss, cssImports)

  /* ── 7. página + boilerplate ── */
  const formattedPage = await tryFormatTsx(page.code, 'src/page.tsx')
  if (formattedPage.error) warnings.push(`No se pudo formatear page.tsx: ${formattedPage.error}`)
  files['src/page.tsx'] = formattedPage.code
  files['src/main.tsx'] = MAIN_TSX
  files['src/vite-env.d.ts'] = '/// <reference types="vite/client" />\n'
  files['index.html'] = indexHtml(title, input.theme)
  files['vite.config.ts'] = VITE_CONFIG
  files['tsconfig.json'] = JSON.stringify(TSCONFIG, null, 2) + '\n'
  files['.gitignore'] = 'node_modules\ndist\n*.local\n.DS_Store\n'
  files['package.json'] =
    JSON.stringify(
      {
        name,
        private: true,
        version: '0.1.0',
        type: 'module',
        scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview', typecheck: 'tsc --noEmit' },
        dependencies: sortObj(dependencies),
        devDependencies: sortObj(devDependencies),
      },
      null,
      2,
    ) + '\n'
  files['THIRD_PARTY_NOTICES.md'] = noticesMd(libraries, licenseTexts, restricted, page.icons)

  const commands = [
    { label: 'Instalar dependencias', command: 'pnpm install' },
    { label: 'Servidor de desarrollo', command: 'pnpm dev' },
    { label: 'Build de producción', command: 'pnpm build' },
    { label: 'Con npm', command: 'npm install && npm run dev' },
  ]
  // solo los items usados directamente (los transitivos los trae el propio CLI de shadcn)
  const directIds = new Set(page.items.map((p) => p.item.id))
  const shadcnCommands = buildShadcnCommands(includedItems.filter((it) => directIds.has(it.id))).map((c) => c.command)
  const installCommand = `pnpm add ${Object.entries(sortObj(dependencies))
    .filter(([k]) => k !== 'react' && k !== 'react-dom')
    .map(([k, v]) => (v === 'latest' ? k : `${k}@${v}`))
    .map((s) => (/^[\w@/.^~-]+$/.test(s) ? s : `"${s}"`))
    .join(' ')}`
  files['README.md'] = readmeMd({ title, name, libraries, restricted, excluded, commands, dependencies })

  return {
    name,
    page: formattedPage.code,
    files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))),
    dependencies: sortObj(dependencies),
    devDependencies: sortObj(devDependencies),
    items: includedItems,
    libraries,
    restricted,
    excluded,
    warnings: [...new Set(warnings)],
    commands,
    shadcnCommands,
    installCommand,
  }
}

/**
 * Opción "solo código": los archivos para pegar en un proyecto existente (Vite/Next con
 * Tailwind v4 y alias `@/` → `src/`), sin boilerplate. Incluye un LEEME con los pasos.
 */
export function codeOnlyFiles(result: ExportResult): FileMap {
  const out: FileMap = {}
  for (const [path, content] of Object.entries(result.files)) {
    if (path.startsWith('src/components/') || path.startsWith('src/lib/') || path === 'src/page.tsx' || path === 'THIRD_PARTY_NOTICES.md') out[path] = content
  }
  out['src/puzel-styles.css'] = result.files['src/index.css'] ?? ''
  out['LEEME.md'] = [
    `# ${result.name} — solo código`,
    '',
    'Archivos para copiar en un proyecto React que ya tenga **Tailwind CSS v4** y el alias `@/` apuntando a `src/`.',
    '',
    '## Pasos',
    '',
    '1. Copia la carpeta `src/` sobre la de tu proyecto (no pisa nada fuera de `components/`, `lib/` y `page.tsx`).',
    '2. Instala las dependencias:',
    '',
    '```bash',
    result.installCommand,
    '```',
    '',
    '3. Importa `src/puzel-styles.css` en tu CSS principal (o copia su contenido): trae los tokens del tema shadcn y el CSS de los componentes.',
    '   Si tu CSS ya tiene `@import "tailwindcss";`, quita esa línea de `puzel-styles.css` para no importarlo dos veces.',
    '4. Renderiza `src/page.tsx` (export default) donde quieras.',
    '',
    ...(result.shadcnCommands.length
      ? [
          '## Alternativa: traer los componentes con el CLI de shadcn',
          '',
          'En vez de copiar `src/components/`, puedes instalar cada componente desde su registry original:',
          '',
          '```bash',
          ...result.shadcnCommands,
          '```',
          '',
          '> Los imports de `page.tsx` apuntan a `@/components/<librería>/<componente>/…`; si usas el CLI, ajústalos a donde shadcn deje cada archivo (normalmente `@/components/ui/…`).',
          '',
        ]
      : []),
    '## Licencias',
    '',
    'Mantén `THIRD_PARTY_NOTICES.md` junto al código copiado.',
    ...(result.restricted.length ? ['', `> **Atención:** ${result.restricted.map((r) => `\`${r.id}\``).join(', ')} tienen licencia restringida: solo uso privado.`] : []),
    '',
  ].join('\n')
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
}

/* ───────────────────────── plantillas ───────────────────────── */

function buildIndexCss(themeCss: string, itemImports: string[]): string {
  // El theme.css del Studio no trae @import; se antepone Tailwind + animaciones + CSS de cada item.
  const theme = themeCss.replace(/^\s*@import[^;]+;\s*$/gm, '').trim()
  return [
    '@import "tailwindcss";',
    '@import "tw-animate-css";',
    ...(itemImports.length ? ['', '/* CSS de los componentes usados (animaciones, @theme, estilos aislados) */', ...itemImports] : []),
    '',
    theme,
    '',
    'html, body, #root { min-height: 100%; }',
    'body { margin: 0; -webkit-font-smoothing: antialiased; }',
    '',
  ].join('\n')
}

const MAIN_TSX = `import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import Page from "./page"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
`

const VITE_CONFIG = `import { fileURLToPath, URL } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    dedupe: ["react", "react-dom"],
  },
})
`

const TSCONFIG = {
  compilerOptions: {
    target: 'ES2022',
    lib: ['ES2023', 'DOM', 'DOM.Iterable'],
    module: 'ESNext',
    moduleResolution: 'Bundler',
    jsx: 'react-jsx',
    strict: true,
    skipLibCheck: true,
    resolveJsonModule: true,
    isolatedModules: true,
    noEmit: true,
    types: ['vite/client', 'node'],
    paths: { '@/*': ['./src/*'] },
  },
  include: ['src', 'vite.config.ts'],
}

function indexHtml(title: string, theme?: 'light' | 'dark') {
  return `<!doctype html>
<html lang="es"${theme === 'dark' ? ' class="dark"' : ''}>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`
}

function noticesMd(libraries: ExportResult['libraries'], texts: Map<string, string | null>, restricted: RestrictedUse[], icons: string[] = []) {
  const out = [
    '# Avisos de terceros (THIRD_PARTY_NOTICES)',
    '',
    'Este proyecto incluye código fuente copiado de las siguientes librerías de componentes.',
    'Cada una conserva su licencia original, reproducida abajo. Las dependencias npm',
    '(listadas en package.json) se distribuyen con sus propias licencias dentro de node_modules.',
    '',
  ]
  if (restricted.length) {
    out.push(
      '> **Atención:** este proyecto contiene componentes con licencia **restringida**',
      '> (p. ej. MIT + Commons Clause o "no redistribuir"). Úsalos solo en proyectos privados',
      '> y revisa la licencia antes de publicar o vender el resultado:',
      ...restricted.map((r) => `> - \`${r.id}\` (${r.license})`),
      '',
    )
  }
  for (const l of libraries) {
    out.push(`## ${l.title}`, '', `- Sitio: ${l.url}`)
    if (l.repo) out.push(`- Repositorio: ${l.repo}`)
    out.push(`- Licencia: ${l.license} (${l.licenseKind})`, `- Componentes: ${l.items.map((i) => `\`${i}\``).join(', ')}`, '')
    if (l.notes) out.push(`> ${l.notes}`, '')
    const t = texts.get(l.library)
    out.push(t ? '```text\n' + t.trim() + '\n```' : '_No se encontró el texto de la licencia; consulta el repositorio original._', '')
  }
  const sets = [...new Set(icons.map((i) => i.split(':')[0]!))].sort()
  if (sets.length) {
    out.push(
      '## Íconos (Iconify)',
      '',
      'Los íconos se cargan en tiempo de ejecución desde la API pública de Iconify con `@iconify/react` (MIT).',
      'Solo se usan sets con licencia permisiva:',
      '',
      ...sets.map((s) => {
        const info = PERMISSIVE_ICON_SETS[s]
        return `- \`${s}\` — ${info ? `${info.name} (${info.license})` : 'licencia no verificada'}: ${icons.filter((i) => i.startsWith(s + ':')).map((i) => `\`${i}\``).join(', ')}`
      }),
      '',
    )
  }
  if (!libraries.length && !sets.length) out.push('_Este proyecto solo usa primitivas propias del canvas: no incluye código de terceros._', '')
  return out.join('\n')
}

function readmeMd(o: {
  title: string
  name: string
  libraries: ExportResult['libraries']
  restricted: RestrictedUse[]
  excluded?: RestrictedUse[]
  commands: ExportResult['commands']
  dependencies: Record<string, string>
}) {
  return [
    `# ${o.title}`,
    '',
    'Proyecto generado con el **Canvas de Puzel**: Vite + React 19 + TypeScript + Tailwind CSS v4 (tema shadcn/ui).',
    '',
    '## Empezar',
    '',
    '```bash',
    'pnpm install   # o: npm install',
    'pnpm dev       # http://localhost:5173',
    'pnpm build     # genera dist/',
    '```',
    '',
    '## Estructura',
    '',
    '```text',
    'src/',
    '  page.tsx                 # la página que armaste en el canvas',
    '  main.tsx                 # punto de entrada',
    '  index.css                # Tailwind v4 + tokens del tema (claro/oscuro con la clase .dark)',
    '  lib/utils.ts             # helper cn()',
    '  components/<lib>/<name>/ # código fuente copiado de cada componente (es tuyo: edítalo)',
    '```',
    '',
    '## Componentes y licencias',
    '',
    ...(o.libraries.length ? o.libraries.map((l) => `- **${l.title}** (${l.license}): ${l.items.map((i) => `\`${i}\``).join(', ')}`) : ['- Solo primitivas propias (sin código de terceros).']),
    '',
    'Los textos completos de las licencias están en `THIRD_PARTY_NOTICES.md`. Si redistribuyes este proyecto, mantén ese archivo.',
    '',
    ...(o.restricted.length
      ? [
          '> **Atención, licencias restringidas:** ' + o.restricted.map((r) => `\`${r.id}\``).join(', ') + ' no se pueden redistribuir libremente. Úsalos solo en privado o reemplázalos antes de publicar.',
          '',
        ]
      : []),
    ...(o.excluded?.length
      ? [
          '## Componentes excluidos',
          '',
          'Se exportó con la opción «Excluir componentes con licencia restringida». Estos componentes no se copiaron',
          '(en `src/page.tsx` quedan como comentario `Componente omitido`); reemplázalos por alternativas con licencia permisiva:',
          '',
          ...o.excluded.map((r) => `- \`${r.id}\``),
          '',
        ]
      : []),
    '## Dependencias',
    '',
    ...Object.entries(o.dependencies).map(([k, v]) => `- \`${k}\` ${v}`),
    '',
  ].join('\n')
}
