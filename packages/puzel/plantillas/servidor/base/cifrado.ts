/** Cifra datos delicados antes de guardarlos (AES-256-GCM con APP_SECRETO). Lee también lo cifrado con la clave anterior. */
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto'
import { config } from './config.ts'

const llave = (secreto: string) => Buffer.from(hkdfSync('sha256', secreto, '', 'datos', 32))
const llaves = [config.secreto, config.secretoAnterior].filter(Boolean).map(llave)
export function cifrar(texto: string): string {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', llaves[0]!, iv)
  return Buffer.concat([iv, c.update(texto, 'utf8'), c.final(), c.getAuthTag()]).toString('base64url')
}
export function descifrar(dato: string): string {
  const b = Buffer.from(dato, 'base64url')
  for (const k of llaves) {
    try {
      const d = createDecipheriv('aes-256-gcm', k, b.subarray(0, 12)).setAuthTag(b.subarray(-16))
      return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString('utf8')
    } catch {}
  }
  throw new Error('no se pudo descifrar: ¿cambió APP_SECRETO sin dejar la anterior en APP_SECRETO_ANTERIOR?')
}
