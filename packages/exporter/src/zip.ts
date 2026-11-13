import JSZip from 'jszip'
import type { FileMap } from './types'

/** Empaqueta los archivos en un ZIP (Uint8Array). `rootDir` agrega una carpeta raíz. */
export async function zipFiles(files: FileMap, rootDir?: string): Promise<Uint8Array> {
  const zip = new JSZip()
  const base = rootDir ? zip.folder(rootDir)! : zip
  for (const path of Object.keys(files).sort()) base.file(path, files[path]!)
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } })
}

/** Lee un ZIP a FileMap (útil para tests y para importar). */
export async function unzipFiles(data: Uint8Array | ArrayBuffer): Promise<FileMap> {
  const zip = await JSZip.loadAsync(data)
  const out: FileMap = {}
  await Promise.all(
    Object.values(zip.files)
      .filter((f) => !f.dir)
      .map(async (f) => {
        out[f.name] = await f.async('string')
      }),
  )
  return out
}
