/** Una copia chica de la imagen, para verla en el chat: es la única que se guarda con la conversación. */
const LADO = 320
export async function miniatura(datos: string): Promise<string | undefined> {
  try {
    const i = new Image()
    i.src = datos
    await i.decode()
    const z = Math.min(1, LADO / Math.max(i.naturalWidth, i.naturalHeight, 1))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(i.naturalWidth * z))
    c.height = Math.max(1, Math.round(i.naturalHeight * z))
    c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height)
    const m = c.toDataURL('image/webp', 0.75)
    return m.length <= 80_000 ? m : undefined
  } catch {
    return undefined
  }
}
