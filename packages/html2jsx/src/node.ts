/**
 * Parte de Node (usa `node:fs`): escribe un item construido con `buildHtmlItem` en
 * `<registryRoot>/items/<lib>/<name>` sin pisar items existentes.
 * Importar como `@puzel/html2jsx/node` (no desde el navegador).
 */
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { buildHtmlItem, type HtmlItemBuild, type HtmlItemInput } from './importer'

export * from './index'

export interface WriteItemOptions {
  /** Sobrescribir si la carpeta ya existe (por defecto `false`: se salta). */
  overwrite?: boolean
  /** No escribe nada, solo informa qué haría. */
  dryRun?: boolean
}

export interface WriteItemResult {
  status: 'written' | 'skipped' | 'dry-run'
  /** Ruta absoluta de la carpeta del item. */
  dir: string
  files: string[]
  reason?: string
  build: HtmlItemBuild
}

/**
 * Escribe un item en el registry.
 * @param registryRoot carpeta de `packages/registry`
 * @param input snippet + metadatos, o un `HtmlItemBuild` ya construido
 */
export function writeRegistryItem(
  registryRoot: string,
  input: HtmlItemInput | HtmlItemBuild,
  options: WriteItemOptions = {},
): WriteItemResult {
  const build = 'files' in input && 'item' in input && 'dir' in input ? input : buildHtmlItem(input)
  const dir = resolve(registryRoot, build.dir)
  const files = Object.keys(build.files)
  for (const f of files) {
    if (f.includes('..') || f.startsWith('/')) throw new Error(`nombre de archivo inválido: ${f}`)
  }
  if (existsSync(dir) && !options.overwrite) {
    return { status: 'skipped', dir, files, reason: 'ya existe (usa overwrite para reemplazarlo)', build }
  }
  if (options.dryRun) return { status: 'dry-run', dir, files, build }

  // Escribe en una carpeta temporal hermana y renombra: nunca deja un item a medias.
  const tmp = `${dir}.tmp-${process.pid}-${Date.now()}`
  mkdirSync(tmp, { recursive: true })
  try {
    for (const f of files) {
      const p = join(tmp, f)
      mkdirSync(dirname(p), { recursive: true })
      writeFileSync(p, build.files[f]!)
    }
    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true })
    renameSync(tmp, dir)
  } catch (e) {
    rmSync(tmp, { recursive: true, force: true })
    throw e
  }
  return { status: 'written', dir, files, build }
}
