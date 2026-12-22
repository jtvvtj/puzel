/**
 * Dónde vive la biblioteca. Puzel lee el registry local de este mismo repo.
 * `PUZEL_ROOT` permite apuntar a otra copia (`PUZEL_TGH_ROOT`, el nombre de antes, sigue valiendo).
 */
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const PUZEL_ROOT = resolve(process.env.PUZEL_ROOT || process.env.PUZEL_TGH_ROOT || join(here, '..', '..', '..'))
export const REGISTRY_DIR = join(PUZEL_ROOT, 'packages', 'registry')
export const MANIFEST_PATH = join(REGISTRY_DIR, 'dist', 'manifest.json')
export const INDEX_PATH = join(PUZEL_ROOT, 'packages', 'puzel', 'dist', 'index.json')
export const BASES_PATH = join(PUZEL_ROOT, 'data', 'apps', 'bases.json')
export const APPS_INDEX_PATH = join(PUZEL_ROOT, 'data', 'apps', 'index.json')

export function assertLibrary() {
  if (!existsSync(MANIFEST_PATH)) throw new Error(`No encuentro la biblioteca de Puzel en ${REGISTRY_DIR} (falta dist/manifest.json: corre pnpm registry:build o define PUZEL_ROOT).`)
}
