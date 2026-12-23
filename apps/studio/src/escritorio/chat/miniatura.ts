/** Una copia liviana de la imagen: es la única que se guarda con la conversación. Se ve en un recuadro y, al ampliarla, nítida. */
const TOPE = 200_000
export async function miniatura(datos: string): Promise<string | undefined> {
  try {
    const i = new Image()
    i.src = datos
    await i.decode()
    const c = document.createElement('canvas')
    // la más grande que quepa: una foto con mucho detalle pesa más
    for (const lado of [1000, 700, 450, 250]) {
      const z = Math.min(1, lado / Math.max(i.naturalWidth, i.naturalHeight, 1))
      c.width = Math.max(1, Math.round(i.naturalWidth * z))
      c.height = Math.max(1, Math.round(i.naturalHeight * z))
      c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height)
      const m = c.toDataURL('image/webp', 0.75)
      if (m.length <= TOPE) return m
    }
  } catch {
    // sin copia, el chat muestra el nombre
  }
  return undefined
}
