/** Exportación del canvas: page.tsx y proyecto Vite en ZIP (usa @puzel/exporter en el navegador). */
import { useCallback, useState } from 'react'
import { exportProject, generatePage, zipFiles, type ExportResult, type PuckData } from '@puzel/exporter'
import themeCss from '@/styles/theme.css?raw'
import { loadSource, manifest } from '@/lib/registry-full'

const libSources = import.meta.glob<string>('../../../../../packages/registry/lib/*', { query: '?raw', import: 'default' })
const licenses = import.meta.glob<string>('../../../../../packages/registry/items/*/LICENSE', { query: '?raw', import: 'default' })
const REG = '../../../../../packages/registry/'

const manifestLike = manifest as unknown as Parameters<typeof generatePage>[1]

export const pageSource = (data: PuckData) => generatePage(data, manifestLike)

export async function buildProject(data: PuckData, projectName: string, opts: { excludeRestricted?: boolean } = {}): Promise<ExportResult> {
  return exportProject({
    excludeRestricted: opts.excludeRestricted ?? false,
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

/* ── preferencia "Excluir componentes con licencia restringida" (compartida por los export Vite y Expo) ── */

const EXCLUDE_KEY = 'puzel:export:excludeRestricted'

export function readExcludeRestricted(): boolean {
  try {
    // por defecto se excluyen (solo se incluyen si el usuario lo desmarcó: '0')
    return localStorage.getItem(EXCLUDE_KEY) !== '0'
  } catch {
    return true
  }
}

export function useExcludeRestricted(): [boolean, (v: boolean) => void] {
  const [value, setValue] = useState(readExcludeRestricted)
  const set = useCallback((v: boolean) => {
    setValue(v)
    try {
      localStorage.setItem(EXCLUDE_KEY, v ? '1' : '0')
    } catch {
      /* sin almacenamiento: queda solo en memoria */
    }
  }, [])
  return [value, set]
}
