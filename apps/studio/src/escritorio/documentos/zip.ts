/** Word y Excel son un zip por dentro. Se abren contando lo que sale: uno hecho con mala intención ocupa toda la memoria. */
import JSZip from 'jszip'

export class MuyGrande extends Error {}
const TOPE = 60_000_000
/** Un XML chico puede traer millones de etiquetas vacías, y cada una ocupa mucho más ya abierta. */
export function pocasEtiquetas<T extends string | Uint8Array>(xml: T, tope: number): T {
  const buscar = (desde: number) => (typeof xml === 'string' ? xml.indexOf('<', desde) : xml.indexOf(0x3c, desde))
  let n = 0
  for (let i = buscar(0); i >= 0; i = buscar(i + 1)) if (++n > tope) throw new MuyGrande()
  return xml
}

/** Abre el zip y lee sus partes de a una; entre todas no pueden pasar del tope. Si no es un zip, falla. */
export async function abrirZip(datos: Uint8Array, tope = TOPE) {
  const zip = await JSZip.loadAsync(datos)
  let queda = tope
  const leer = (ruta: string) =>
    new Promise<Uint8Array | null>((ok, no) => {
      const f = zip.file(ruta)
      if (!f) return ok(null)
      const partes: Uint8Array[] = []
      // internalStream es de JSZip, aunque sus tipos no lo digan: es la única forma de parar a la mitad
      const s = (f as unknown as { internalStream(t: 'uint8array'): { on(e: string, f: (x: never) => void): unknown; resume(): void; pause(): void } }).internalStream('uint8array')
      s.on('data', ((x: Uint8Array) => {
        queda -= x.length
        if (queda < 0) return s.pause(), no(new MuyGrande())
        partes.push(x)
      }) as (x: never) => void)
      s.on('error', no as (x: never) => void)
      s.on('end', () => {
        const r = new Uint8Array(partes.reduce((n, p) => n + p.length, 0))
        partes.reduce((n, p) => (r.set(p, n), n + p.length), 0)
        ok(r)
      })
      s.resume()
    })
  return { rutas: Object.keys(zip.files).filter((r) => !zip.files[r]!.dir), leer, texto: async (ruta: string) => { const b = await leer(ruta); return b && new TextDecoder().decode(b) } }
}
