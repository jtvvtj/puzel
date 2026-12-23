/** Abre un PDF con pdf.js y sus archivos propios (letras, tablas de caracteres, imágenes escaneadas): nada sale a internet. */
// la versión «legacy» es la misma, para navegadores que no están al día
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url&no-inline'

GlobalWorkerOptions.workerSrc = worker

// no-inline: los chicos quedarían como data:, y la política de Puzel no deja leerlos. Sin quickjs: aquí no se ejecuta nada del PDF
const URLS = import.meta.glob(
  ['../../../node_modules/pdfjs-dist/cmaps/*.bcmap', '../../../node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}', '../../../node_modules/pdfjs-dist/wasm/{jbig2,openjpeg}.wasm'],
  { eager: true, query: '?url&no-inline', import: 'default' },
) as Record<string, string>
const ARCHIVOS = new Map(Object.entries(URLS).map(([ruta, url]) => [ruta.split('/').pop()!, url]))

/** pdf.js pide aquí cada archivo por su nombre. */
class Propios {
  async fetch({ filename }: { kind: string; filename: string }) {
    const url = ARCHIVOS.get(filename)
    const r = url ? await fetch(url) : null
    if (!r?.ok) throw new Error(`Falta ${filename}`)
    return new Uint8Array(await r.arrayBuffer())
  }
}

export const abrirPdf = (datos: Uint8Array) =>
  getDocument({
    data: datos.slice(), // pdf.js se queda con lo que recibe
    BinaryDataFactory: Propios,
    useWorkerFetch: false,
    enableXfa: false,
    maxImageSize: 150_000_000, // un plano A0 escaneado cabe; una imagen hecha para agotar la memoria, no
    verbosity: 0,
  })
