/**
 * @puzel/exporter — Data de Puck → page.tsx + proyecto Vite/React/TS/Tailwind v4 descargable,
 * o App.tsx + proyecto Expo (React Native) con `exportExpoProject`.
 * TypeScript puro (sin React DOM): corre en el navegador (Studio) y en Node (vitest).
 */
export * from './types'
export * from './primitives'
export * from './registry-node'
export * from './imports'
export { generatePageSource, normalizeCustomCode, componentImportPath, type PageSource, type CustomComponentFile } from './page'
export { exportProject, codeOnlyFiles, slugify, type ExportInput, type ExportResult, type RestrictedUse } from './project'
export * from './shadcn'
export { formatTsx, formatCss, tryFormatTsx, PRETTIER_OPTIONS } from './format'
export { zipFiles, unzipFiles } from './zip'
export { REGISTRY_VERSIONS, TOOLING_VERSIONS, BASE_RUNTIME_DEPS } from './versions'
export * from './expo'

/** Destino del export: proyecto web (Vite) o app móvil (Expo). */
export type ExportTarget = 'vite' | 'expo'
export * from './icons'

import { tryFormatTsx } from './format'
import { generatePageSource } from './page'
import type { ManifestLike, PuckData } from './types'

/** Solo el page.tsx formateado (pestaña "page.tsx" del modal de export). */
export async function generatePage(data: PuckData, manifest: ManifestLike): Promise<{ code: string; warnings: string[] }> {
  const src = generatePageSource(data, manifest)
  const f = await tryFormatTsx(src.code, 'src/page.tsx')
  return { code: f.code, warnings: f.error ? [...src.warnings, f.error] : src.warnings }
}
