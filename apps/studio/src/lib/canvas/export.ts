/** Exportación del canvas: page.tsx y proyecto Vite en ZIP (usa @tgh/exporter en el navegador). */
import { exportProject, generatePage, zipFiles, type ExportResult, type PuckData } from '@tgh/exporter'
import themeCss from '@/styles/theme.css?raw'
import { loadSource, manifest } from '@/lib/registry'

const libSources = import.meta.glob<string>('../../../../../packages/registry/lib/*', { query: '?raw', import: 'default' })
const licenses = import.meta.glob<string>('../../../../../packages/registry/items/*/LICENSE', { query: '?raw', import: 'default' })
const REG = '../../../../../packages/registry/'

const manifestLike = manifest as unknown as Parameters<typeof generatePage>[1]

export const pageSource = (data: PuckData) => generatePage(data, manifestLike)

export async function buildProject(data: PuckData, projectName: string): Promise<ExportResult> {
  return exportProject({
    data,
    manifest: manifestLike,
    loadSource,
    loadLibSource: async (path) => (await libSources[`${REG}lib/${path}`]?.()) ?? null,
    loadLicense: async (library) => (await licenses[`${REG}items/${library}/LICENSE`]?.()) ?? null,
    themeCss,
    projectName,
  })
}

export async function downloadZip(result: ExportResult) {
  const bytes = await zipFiles(result.files, result.name)
  downloadBlob(new Blob([bytes as BlobPart], { type: 'application/zip' }), `${result.name}.zip`)
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
