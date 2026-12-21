/**
 * Descarga con reintentos: en GitHub Actions (y en redes inestables) a veces el servidor corta la conexión a la mitad
 * («other side closed»). Reintenta hasta 4 veces con espera creciente y falla si la respuesta no es 2xx. La huella de lo
 * bajado se sigue comprobando donde se usa.
 */
export async function bajar(url: string, intentos = 4): Promise<Response> {
  let ultimo: unknown
  for (let i = 1; i <= intentos; i++) {
    try {
      const r = await fetch(url)
      if (r.ok) return r
      ultimo = new Error(`${url} respondió ${r.status}`)
      if (r.status < 500 && r.status !== 429) break
    } catch (e) {
      ultimo = e
    }
    if (i < intentos) await new Promise((s) => setTimeout(s, 2000 * 2 ** (i - 1)))
  }
  throw new Error(`No pude bajar ${url} después de ${intentos} intentos: ${ultimo instanceof Error ? ultimo.message : String(ultimo)}`)
}
