/**
 * Firma de las versiones de Puzel (cosign con par de llaves).
 * Al publicar una versión, GitHub Actions firma SHA256SUMS.txt con la llave privada (secreto COSIGN_PRIVATE_KEY).
 * Aquí va la llave pública: Puzel solo instala una versión nueva si esa lista viene firmada por esta llave,
 * dice la misma versión que se está bajando y trae la huella exacta del instalador.
 * Formato de cosign sign-blob: base64 de una firma ECDSA P-256 (DER) sobre el SHA-256 del archivo.
 */
import { createPublicKey, verify } from 'node:crypto'

/**
 * El contenido de cosign.pub (de «-----BEGIN PUBLIC KEY-----» a «-----END PUBLIC KEY-----»).
 * Vacía = todavía no se firma: la actualización se comprueba solo con la huella de GitHub (y se avisa en el registro).
 * Ver docs/escritorio.md, «Firma de las descargas».
 */
export const LLAVE_PUBLICA = `-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEHZt2eMz5KBE/r5Zm3SSOWW3wAEFb
yu+OJS+uJxddEaNx8ldcSNV82ibyUH26AeHl+0IHldfLjsFs8Ub0tE5xig==
-----END PUBLIC KEY-----`

/** Nombres de los archivos que acompañan a cada versión. */
export const LISTA = 'SHA256SUMS.txt'
export const FIRMA = 'SHA256SUMS.txt.sig'

/** ¿La firma (base64 de DER, como la deja cosign) es de esta llave pública (P-256) sobre estos datos? */
export function firmaBuena(datos: Buffer | string, firma: string, pem: string): boolean {
  try {
    const llave = createPublicKey(pem)
    if (llave.asymmetricKeyType !== 'ec' || llave.asymmetricKeyDetails?.namedCurve !== 'prime256v1') return false
    const t = firma.trim()
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(t)) return false
    return verify('sha256', Buffer.from(datos), { key: llave, dsaEncoding: 'der' }, Buffer.from(t, 'base64'))
  } catch {
    return false
  }
}

/** Lee SHA256SUMS.txt: «# Puzel v0.6.0» en la primera línea y «<huella>  <archivo>» en las demás. */
export function leerLista(t: string): { version: string | null; huellas: Map<string, string> } {
  let version: string | null = null
  const huellas = new Map<string, string>()
  for (const l of t.replace(/\r\n/g, '\n').split('\n')) {
    const v = /^# Puzel (v?[\w.-]{1,40})$/.exec(l)
    if (v) version = v[1]!.replace(/^v/, '')
    const h = /^([0-9a-f]{64}) [ *](\S.*)$/.exec(l)
    if (h) huellas.set(h[2]!, h[1]!)
  }
  return { version, huellas }
}

/** Comprueba la versión bajada contra la lista firmada. Devuelve null si está todo bien o el motivo si no. */
export function comprobarFirma(o: { lista: Buffer; firma: string; pem: string; etiqueta: string; nombre: string; huella: string }): string | null {
  if (!firmaBuena(o.lista, o.firma, o.pem)) return 'la firma de SHA256SUMS.txt no es de la llave de Puzel'
  const { version, huellas } = leerLista(o.lista.toString('utf8'))
  if (version !== o.etiqueta.replace(/^v/, '')) return `la lista firmada es de otra versión (${version ?? 'sin versión'})`
  if (huellas.get(o.nombre) !== o.huella) return `la huella de ${o.nombre} no está en la lista firmada`
  return null
}
