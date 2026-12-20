/** ¿Se parece la app terminada a la copia que la persona eligió? Compara las dos fotos en chico y en gris. 0 a 100. */
import sharp from 'sharp'

const LADO = 64
async function gris(png: Buffer): Promise<Uint8Array> {
  const { data } = await sharp(png).resize(LADO, LADO, { fit: 'fill' }).greyscale().blur(1.2).raw().toBuffer({ resolveWithObject: true })
  return new Uint8Array(data)
}
export async function parecido(a: Buffer, b: Buffer): Promise<number> {
  const [x, y] = await Promise.all([gris(a), gris(b)])
  // cuántos cuadritos quedaron casi iguales: los colores pueden cambiar un poco, la forma de la página no
  let iguales = 0
  for (let i = 0; i < x.length; i++) if (Math.abs(x[i]! - y[i]!) < 28) iguales++
  return Math.round((iguales / x.length) * 100)
}
/** Por debajo de esto se avisa: la app terminada ya no se ve como la que eligió. */
export const POCO_PARECIDA = 60
