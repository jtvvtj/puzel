/**
 * Data de Puck → proyecto Expo (React Native) completo.
 * - App.tsx con los componentes `runtime: "react-native"` (ver ./app.ts); los solo-web se omiten con comentario.
 * - Copia las fuentes de esos items (y sus registryDependencies / imports @reg/* transitivos) a
 *   `src/components/<lib>/<name>/`, reescribiendo `@reg/*` → `@/…` y `react-native-web` → `react-native`.
 * - package.json (expo + deps), app.json, index.ts, babel.config.js, tsconfig.json, README y THIRD_PARTY_NOTICES.
 */
import { tryFormatTsx } from '../format'
import { depName, importSpecifiers, packageName, parseRegSpecifier, rewriteRegistryImports } from '../imports'
import { exclusionMessage, isRestricted, restrictedClosure } from '../registry-node'
import { slugify, type RestrictedUse } from '../project'
import type { FileMap, LibraryInfo, ManifestEntry, ManifestLike, PuckData } from '../types'
import { REGISTRY_VERSIONS } from '../versions'
import { generateExpoAppSource, isNativeItem, type ExpoTheme, type OmittedNode } from './app'
import {
  EXPO_DEV_VERSIONS,
  EXPO_IGNORED_DEPS,
  EXPO_LIBRARY_VERSIONS,
  EXPO_NATIVE_HINTS,
  EXPO_PEER_DEPENDENCIES,
  EXPO_RUNTIME_VERSIONS,
  EXPO_SDK,
} from './versions'

export interface ExpoExportInput {
  data: PuckData
  manifest: ManifestLike
  /** Fuente cruda de un archivo de un item (`item.dir/file`). */
  loadSource: (item: ManifestEntry, file: string) => Promise<string>
  /** Fuente cruda de `packages/registry/lib/<path>`. null si no existe. */
  loadLibSource?: (path: string) => Promise<string | null>
  /** Texto de `items/<library>/LICENSE`. */
  loadLicense?: (library: string) => Promise<string | null>
  /** Versiones npm de respaldo (por defecto las de packages/registry/package.json). */
  registryVersions?: Record<string, string>
  projectName?: string
  theme?: ExpoTheme
  /** Omite los items con licencia `restricted` (y los que dependen de ellos). Por defecto false. */
  excludeRestricted?: boolean
}

export interface ExpoExportResult {
  target: 'expo'
  /** nombre del paquete / carpeta raíz del ZIP */
  name: string
  /** App.tsx formateado */
  app: string
  files: FileMap
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
  /** items incluidos (directos + transitivos) */
  items: ManifestEntry[]
  libraries: (LibraryInfo & { items: string[] })[]
  restricted: RestrictedUse[]
  /** items excluidos por `excludeRestricted` */
  excluded: RestrictedUse[]
  /** nodos del canvas que no se exportaron (solo-web, JSX personalizado, íconos, desconocidos) */
  omitted: OmittedNode[]
  warnings: string[]
  commands: { label: string; command: string }[]
}

const sortObj = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)))
const isCode = (f: string) => /\.(tsx|ts|jsx|js|mjs)$/.test(f)

const RNW_RE = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*|\bexport\s+\*\s+from\s*)(['"])react-native-web(\/[^'"\n]*)?\2/g

/** `react-native-web` (y subrutas) → `react-native`. Devuelve también si hubo subrutas internas. */
export function rewriteReactNativeWeb(code: string): { code: string; deepImports: string[] } {
  const deepImports: string[] = []
  const out = code.replace(RNW_RE, (_full, pre: string, q: string, sub?: string) => {
    if (sub) deepImports.push(`react-native-web${sub}`)
    return `${pre}${q}react-native${q}`
  })
  return { code: out, deepImports }
}

/** Archivos que solo existen para el Studio (tipos de react-native-web) y no van al proyecto Expo. */
const isStudioOnlyFile = (file: string, src: string) => /\.d\.ts$/.test(file) && /declare\s+module\s+['"]react-native-web['"]/.test(src)

export async function exportExpoProject(input: ExpoExportInput): Promise<ExpoExportResult> {
  const { data, manifest, loadSource } = input
  const registryVersions = input.registryVersions ?? REGISTRY_VERSIONS
  const itemsById = new Map(manifest.items.map((i) => [i.id, i]))
  const libsById = new Map(manifest.libraries.map((l) => [l.library, l]))
  const title = (typeof data.root?.props?.title === 'string' && data.root.props.title.trim()) || input.projectName || 'Mi app'
  const name = slugify(input.projectName || title)
  const theme: ExpoTheme = input.theme ?? 'light'

  const exclude = input.excludeRestricted ? restrictedClosure(manifest) : undefined
  const app = generateExpoAppSource(data, manifest, { theme, title, exclude })
  const excludedIds = new Set<string>(app.omitted.filter((o) => o.reason === 'restricted').map((o) => o.type))
  const warnings = [...app.warnings]
  const files: FileMap = {}
  const npm = new Set<string>()
  const libFiles = new Set<string>()

  /* ── 1. items + registryDependencies / imports @reg transitivos ── */
  const included = new Map<string, { item: ManifestEntry; demo: boolean }>()
  const queue: { item: ManifestEntry; demo: boolean }[] = app.items.map(({ item, view }) => ({ item, demo: view === 'demo' }))
  const scanRefs = (code: string, from: string) => {
    for (const spec of importSpecifiers(code)) {
      const pkg = packageName(spec)
      if (pkg) {
        if (!EXPO_IGNORED_DEPS.has(pkg)) npm.add(pkg)
        continue
      }
      if (spec.startsWith('@/lib/')) libFiles.add(spec.slice('@/lib/'.length))
      const ref = parseRegSpecifier(spec) ?? (spec.startsWith('@/components/') ? parseRegSpecifier(`@reg/${spec.slice('@/components/'.length)}`) : null)
      if (!ref) continue
      if (ref.kind === 'lib') libFiles.add(ref.path)
      else {
        const dep = itemsById.get(ref.id)
        if (dep) queue.push({ item: dep, demo: false })
        else warnings.push(`${from} importa "${spec}", que no existe en el registry.`)
      }
    }
  }

  while (queue.length) {
    const { item, demo } = queue.shift()!
    const ex = exclude?.get(item.id)
    if (ex) {
      if (!excludedIds.has(item.id)) warnings.push(`${exclusionMessage(item.id, ex)} Revisa los imports que lo usan.`)
      excludedIds.add(item.id)
      continue
    }
    const prev = included.get(item.id)
    if (prev && (prev.demo || !demo)) continue
    const needFiles = prev ? (demo && item.demo ? [item.demo] : []) : [...item.files, ...(demo && item.demo ? [item.demo] : [])]
    included.set(item.id, { item, demo: demo || !!prev?.demo })
    if (!prev) {
      if (!isNativeItem(item)) warnings.push(`${item.id} (runtime ${item.runtime}) es una dependencia de un componente móvil pero no es React Native; revisa que funcione en Expo.`)
      for (const dep of item.registryDependencies) {
        const d = itemsById.get(dep)
        if (d) queue.push({ item: d, demo: false })
        else warnings.push(`${item.id}: registryDependency inexistente ${dep}`)
      }
      for (const dep of item.dependencies) {
        const pkg = depName(dep)
        if (!EXPO_IGNORED_DEPS.has(pkg)) npm.add(pkg)
      }
      for (const css of [item.tailwindCss, item.css].filter(Boolean) as string[])
        warnings.push(`${item.id}: el CSS "${css}" es solo web y no se copió al proyecto Expo.`)
    }
    for (const file of needFiles) {
      let src: string
      try {
        src = await loadSource(item, file)
      } catch (e) {
        warnings.push(`No se pudo leer ${item.id}/${file}: ${e instanceof Error ? e.message : String(e)}`)
        continue
      }
      if (isStudioOnlyFile(file, src)) continue
      if (isCode(file)) {
        scanRefs(src, `${item.id}/${file}`)
        const rn = rewriteReactNativeWeb(rewriteRegistryImports(src))
        for (const d of rn.deepImports) warnings.push(`${item.id}/${file} importa "${d}" (interno de react-native-web); se reescribió a "react-native", revísalo.`)
        src = rn.code
      }
      files[`src/components/${item.library}/${item.name}/${file}`] = src
    }
  }

  /* ── 2. lib/ (cn y helpers compartidos, si algún item los usa) ── */
  for (const p of libFiles) {
    const candidates = /\.(tsx?|jsx?)$/.test(p) ? [p] : [`${p}.ts`, `${p}.tsx`, `${p}/index.ts`]
    let done = false
    for (const c of candidates) {
      const src = input.loadLibSource ? await input.loadLibSource(c).catch(() => null) : null
      if (src != null) {
        scanRefs(src, `lib/${c}`)
        files[`src/lib/${c}`] = rewriteReactNativeWeb(rewriteRegistryImports(src)).code
        done = true
        break
      }
    }
    if (!done) warnings.push(`No se encontró @reg/lib/${p}; agrégalo a src/lib/ a mano.`)
  }
  if (queue.length) warnings.push('Hay dependencias de lib/ hacia items que no se copiaron; revisa los imports.')

  /* ── 3. dependencias npm ── */
  const dependencies: Record<string, string> = { ...EXPO_RUNTIME_VERSIONS }
  const expoInstall: string[] = []
  // peers de librerías RN (react-native-paper, tamagui…)
  for (const pkg of [...npm]) for (const peer of EXPO_PEER_DEPENDENCIES[pkg] ?? []) if (!EXPO_IGNORED_DEPS.has(peer)) npm.add(peer)
  for (const pkg of npm) {
    if (pkg in dependencies) continue
    const v = (EXPO_RUNTIME_VERSIONS as Record<string, string>)[pkg] ?? EXPO_LIBRARY_VERSIONS[pkg] ?? registryVersions[pkg]
    if (EXPO_NATIVE_HINTS.has(pkg)) expoInstall.push(pkg)
    if (v) dependencies[pkg] = v
    else {
      dependencies[pkg] = 'latest'
      warnings.push(`No hay versión registrada para "${pkg}"; se usó "latest" (corre \`npx expo install --fix\`).`)
    }
  }
  const devDependencies: Record<string, string> = { ...EXPO_DEV_VERSIONS }

  /* ── 4. librerías, licencias, restringidos ── */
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
    .flatMap((id) => (itemsById.get(id) ? [itemsById.get(id)!] : []))
    .map((it) => ({ id: it.id, title: it.title, license: it.source.license, library: it.library }))
  const licenseTexts = new Map<string, string | null>()
  for (const l of libraries) licenseTexts.set(l.library, input.loadLicense ? await input.loadLicense(l.library).catch(() => null) : null)

  /* ── 5. App.tsx + boilerplate ── */
  const formatted = await tryFormatTsx(app.code, 'App.tsx')
  if (formatted.error) warnings.push(`No se pudo formatear App.tsx: ${formatted.error}`)
  files['App.tsx'] = formatted.code
  files['index.ts'] = INDEX_TS
  files['babel.config.js'] = BABEL_CONFIG
  files['tsconfig.json'] = JSON.stringify(TSCONFIG, null, 2) + '\n'
  files['app.json'] = JSON.stringify(appJson(title, name, theme), null, 2) + '\n'
  files['.gitignore'] = GITIGNORE
  files['package.json'] =
    JSON.stringify(
      {
        name,
        version: '1.0.0',
        private: true,
        main: 'index.ts',
        scripts: {
          start: 'expo start',
          android: 'expo start --android',
          ios: 'expo start --ios',
          web: 'expo start --web',
          typecheck: 'tsc --noEmit',
        },
        dependencies: sortObj(dependencies),
        devDependencies: sortObj(devDependencies),
      },
      null,
      2,
    ) + '\n'
  files['THIRD_PARTY_NOTICES.md'] = noticesMd(libraries, licenseTexts, restricted)

  const commands = [
    { label: 'Instalar dependencias', command: 'npm install' },
    { label: `Alinear versiones con Expo SDK ${EXPO_SDK}`, command: 'npx expo install --fix' },
    ...(expoInstall.length ? [{ label: 'Módulos nativos', command: `npx expo install ${expoInstall.sort().join(' ')}` }] : []),
    { label: 'Abrir en Expo Go / emulador', command: 'npx expo start' },
    { label: 'Versión web', command: 'npx expo start --web' },
  ]
  files['README.md'] = readmeMd({ title, libraries, restricted, commands, dependencies, omitted: app.omitted })

  return {
    target: 'expo',
    name,
    app: formatted.code,
    files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))),
    dependencies: sortObj(dependencies),
    devDependencies: sortObj(devDependencies),
    items: includedItems,
    libraries,
    restricted,
    excluded,
    omitted: app.omitted,
    warnings: [...new Set(warnings)],
    commands,
  }
}

/* ───────────────────────── plantillas ───────────────────────── */

// Igual que expo-template-blank-typescript.
const INDEX_TS = `import { registerRootComponent } from "expo"

import App from "./App"

// registerRootComponent llama a AppRegistry.registerComponent("main", () => App)
// y prepara el entorno tanto en Expo Go como en un build nativo.
registerRootComponent(App)
`

const BABEL_CONFIG = `module.exports = function (api) {
  api.cache(true)
  return {
    presets: ["babel-preset-expo"],
  }
}
`

// Expo resuelve los alias de `paths` del tsconfig (activado por defecto desde el SDK 50).
const TSCONFIG = {
  extends: 'expo/tsconfig.base',
  compilerOptions: {
    strict: true,
    paths: { '@/*': ['./src/*'] },
  },
  include: ['**/*.ts', '**/*.tsx'],
}

const GITIGNORE = `node_modules/
.expo/
dist/
web-build/
expo-env.d.ts

# nativo
*.orig.*
*.jks
*.p8
*.p12
*.key
*.mobileprovision
/ios
/android

# varios
.DS_Store
*.pem
npm-debug.*
yarn-debug.*
yarn-error.*
.env*.local
`

function appJson(title: string, slug: string, theme: ExpoTheme) {
  return {
    expo: {
      name: title,
      slug,
      version: '1.0.0',
      orientation: 'portrait',
      userInterfaceStyle: theme,
      ios: { supportsTablet: true },
      android: { predictiveBackGestureEnabled: false },
      web: { bundler: 'metro' },
    },
  }
}

function noticesMd(libraries: ExpoExportResult['libraries'], texts: Map<string, string | null>, restricted: RestrictedUse[]) {
  const out = [
    '# Avisos de terceros (THIRD_PARTY_NOTICES)',
    '',
    'Esta app incluye código fuente copiado (y adaptado a React Native) de las siguientes librerías de componentes.',
    'Cada una conserva su licencia original, reproducida abajo. Las dependencias npm',
    '(listadas en package.json) se distribuyen con sus propias licencias dentro de node_modules.',
    '',
  ]
  if (restricted.length) {
    out.push(
      '> **Atención:** esta app contiene componentes con licencia **restringida**',
      '> (p. ej. MIT + Commons Clause o "no redistribuir"). Úsalos solo en proyectos privados',
      '> y revisa la licencia antes de publicar en las tiendas o vender el resultado:',
      ...restricted.map((r) => `> - \`${r.id}\` (${r.license})`),
      '',
    )
  }
  if (!libraries.length) out.push('_La app solo usa primitivas propias del Canvas de Puzel (sin código de terceros)._', '')
  for (const l of libraries) {
    out.push(`## ${l.title}`, '', `- Sitio: ${l.url}`)
    if (l.repo) out.push(`- Repositorio: ${l.repo}`)
    out.push(`- Licencia: ${l.license} (${l.licenseKind})`, `- Componentes: ${l.items.map((i) => `\`${i}\``).join(', ')}`, '')
    if (l.notes) out.push(`> ${l.notes}`, '')
    const t = texts.get(l.library)
    out.push(t ? '```text\n' + t.trim() + '\n```' : '_No se encontró el texto de la licencia; consulta el repositorio original._', '')
  }
  return out.join('\n')
}

const OMIT_REASON: Record<OmittedNode['reason'], string> = {
  'web-only': 'componente solo web',
  'custom-jsx': 'JSX personalizado (HTML + Tailwind)',
  icon: 'ícono de Iconify',
  unknown: 'componente desconocido',
  restricted: 'licencia restringida (excluido a pedido)',
}

function readmeMd(o: {
  title: string
  libraries: ExpoExportResult['libraries']
  restricted: RestrictedUse[]
  commands: ExpoExportResult['commands']
  dependencies: Record<string, string>
  omitted: OmittedNode[]
}) {
  return [
    `# ${o.title}`,
    '',
    `App generada con el **Canvas de Puzel**: Expo SDK ${EXPO_SDK} + React Native + TypeScript (estilos con \`StyleSheet\`, sin NativeWind).`,
    '',
    '## Empezar',
    '',
    '```bash',
    ...o.commands.map((c) => `${c.command.padEnd(40)} # ${c.label}`),
    '```',
    '',
    'Escanea el código QR con **Expo Go** (Android/iOS) o presiona `a` / `i` / `w` en la terminal para abrir el emulador o la web.',
    'La app usa el ícono y el splash por defecto de Expo: agrega los tuyos en `assets/` y en `app.json`.',
    '',
    '## Estructura',
    '',
    '```text',
    'App.tsx                  # la pantalla que armaste en el canvas',
    'index.ts                 # punto de entrada (registerRootComponent)',
    'app.json                 # configuración de Expo (nombre, slug, tema)',
    'src/components/<lib>/<name>/ # código fuente copiado de cada componente (es tuyo: edítalo)',
    '```',
    '',
    ...(o.omitted.length
      ? [
          '## Bloques omitidos',
          '',
          'Estos bloques del canvas son solo web y no se incluyeron (quedó un comentario en `App.tsx` donde estaban):',
          '',
          ...o.omitted.map((n) => `- \`${n.type}\`${n.title ? ` (${n.title})` : ''}: ${OMIT_REASON[n.reason]}`),
          '',
        ]
      : []),
    '## Componentes y licencias',
    '',
    ...(o.libraries.length ? o.libraries.map((l) => `- **${l.title}** (${l.license}): ${l.items.map((i) => `\`${i}\``).join(', ')}`) : ['- Solo primitivas propias (sin código de terceros).']),
    '',
    'Los textos completos de las licencias están en `THIRD_PARTY_NOTICES.md`. Si redistribuyes esta app, mantén ese archivo.',
    '',
    ...(o.restricted.length
      ? [
          '> **Atención, licencias restringidas:** ' + o.restricted.map((r) => `\`${r.id}\``).join(', ') + ' no se pueden redistribuir libremente. Úsalos solo en privado o reemplázalos antes de publicar.',
          '',
        ]
      : []),
    '## Dependencias',
    '',
    ...Object.entries(o.dependencies).map(([k, v]) => `- \`${k}\` ${v}`),
    '',
  ].join('\n')
}
