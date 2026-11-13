/// <reference lib="webworker" />
/**
 * Web Worker del editor en vivo: transpila TSX → JS (CommonJS) con sucrase fuera del hilo principal.
 * Entrada:  { id, files: { "demo.tsx": "…", … } }
 * Salida:   { id, ok: true, files: { "demo.tsx": "…js" } } | { id, ok: false, file, message, line?, column? }
 */
import { transform } from 'sucrase'

type In = { id: number; files: Record<string, string> }

self.onmessage = (e: MessageEvent<In>) => {
  const { id, files } = e.data
  const out: Record<string, string> = {}
  for (const [file, code] of Object.entries(files)) {
    try {
      const isTs = /\.tsx?$/.test(file)
      out[file] = transform(code, {
        transforms: isTs ? ['typescript', 'jsx', 'imports'] : ['jsx', 'imports'],
        jsxRuntime: 'automatic',
        production: true,
        filePath: file,
      }).code
    } catch (err) {
      const er = err as Error & { loc?: { line: number; column: number } }
      ;(self as unknown as Worker).postMessage({ id, ok: false, file, message: er.message, line: er.loc?.line, column: er.loc?.column })
      return
    }
  }
  ;(self as unknown as Worker).postMessage({ id, ok: true, files: out })
}
