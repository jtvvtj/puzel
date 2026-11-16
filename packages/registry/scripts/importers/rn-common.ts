/**
 * Utilidades compartidas por los importers de librerías React Native (rn-reusables, gluestack).
 *
 * Estas librerías dependen de NativeWind (className) + paquetes nativos (@rn-primitives/*,
 * @gluestack-ui/core, reanimated) que no están instalados ni funcionan bajo react-native-web
 * sin NativeWind. Por eso cada componente se PORTA a mano a StyleSheet (los archivos .tsx viven en
 * items/<lib>/<name>/) y el importer:
 *   1. descubre la lista completa de componentes del repo (GitHub API vía `gh api`)
 *   2. escribe/actualiza item.json de los portados (metadatos de la tabla del importer)
 *   3. informa los componentes no portados y por qué
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Category, ItemInput, PropField } from '../../src/schema'
import { ITEMS_DIR } from './shadcn-registry'

export type RnMeta = {
  title: string
  description: string
  categories: Category[]
  tags?: string[]
  exportName: string
  files?: string[]
  props?: Record<string, PropField>
  defaultProps?: Record<string, unknown>
  preview?: Partial<NonNullable<ItemInput['preview']>>
  registryDependencies?: string[]
}

export function ghTree(repo: string, branch = 'main'): string[] {
  const out = execFileSync('gh', ['api', `repos/${repo}/git/trees/${branch}?recursive=1`, '--jq', '.tree[].path'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  return out.split('\n').filter(Boolean)
}

export function writeRnItem(library: string, name: string, meta: RnMeta, source: { url: string; repo: string; license: string; author: string }) {
  const dir = join(ITEMS_DIR, library, name)
  const file = join(dir, 'item.json')
  const prev = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Partial<ItemInput>) : {}
  const files = meta.files ?? [`${name}.tsx`, ...(name === 'text' && library === 'rn-reusables' ? ['theme.ts', 'rnw-env.d.ts'] : [])]
  for (const f of files) if (!existsSync(join(dir, f))) throw new Error(`${library}/${name}: falta ${f}`)
  const item: ItemInput = {
    name,
    title: meta.title,
    description: meta.description,
    library,
    categories: meta.categories,
    tags: ['react-native', 'expo', 'stylesheet', ...(meta.tags ?? [])],
    platforms: ['mobile'],
    runtime: 'react-native',
    exportName: meta.exportName,
    files,
    ...(existsSync(join(dir, 'demo.tsx')) ? { demo: 'demo.tsx' } : {}),
    dependencies: ['react-native-web'],
    registryDependencies: meta.registryDependencies ?? detectRegDeps(library, name, files),
    props: meta.props ?? {},
    defaultProps: meta.defaultProps ?? {},
    preview: { height: 320, layout: 'centered', theme: 'both', ...meta.preview },
    source: {
      url: source.url,
      repo: source.repo,
      license: source.license,
      licenseKind: 'permissive',
      author: source.author,
      attribution: `Port a StyleSheet (sin NativeWind) de ${source.author}, licencia ${source.license}.`,
    },
    // conserva el resultado del smoke test si el item ya existía
    status: prev.status ?? 'untested',
    ...(prev.smokeError ? { smokeError: prev.smokeError } : {}),
    addedAt: prev.addedAt ?? new Date().toISOString().slice(0, 10),
  }
  writeFileSync(file, JSON.stringify(item, null, 2) + '\n')
}

/** Detecta registryDependencies leyendo los imports @reg/<library>/<x>/... de los archivos del item. */
export function detectRegDeps(library: string, name: string, files: string[]): string[] {
  const deps = new Set<string>()
  for (const f of files) {
    const p = join(ITEMS_DIR, library, name, f)
    if (!existsSync(p)) continue
    for (const m of readFileSync(p, 'utf8').matchAll(/@reg\/([a-z0-9-]+)\/([a-z0-9-]+)\//g)) {
      const id = `${m[1]}/${m[2]}`
      if (id !== `${library}/${name}`) deps.add(id)
    }
  }
  return [...deps].sort()
}
