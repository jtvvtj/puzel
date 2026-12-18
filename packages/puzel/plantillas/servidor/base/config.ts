/** Configuración: todo llega por variables de entorno; ninguna clave va en el código. */
import { randomBytes } from 'node:crypto'

const de = (k: string, def = '') => process.env[k]?.trim() || def
export const produccion = de('NODE_ENV') === 'production'

export const config = {
  puerto: Number(de('PORT', '3000')),
  anfitrion: de('HOST', '0.0.0.0'),
  url: de('APP_URL', `http://localhost:${de('PORT', '3000')}`),
  db: de('DB_PATH', 'datos/app.db'),
  archivos: de('ARCHIVOS_PATH', 'datos/archivos'),
  secreto: de('APP_SECRETO') || randomBytes(32).toString('hex'),
  /** clave anterior, mientras se cambia por una nueva (ver README: cómo rotar) */
  secretoAnterior: de('APP_SECRETO_ANTERIOR'),
  correoUrl: de('CORREO_URL'),
  adminEmail: de('ADMIN_EMAIL'),
  adminClave: de('ADMIN_CLAVE'),
}
if (produccion && !de('APP_SECRETO')) throw new Error('Falta APP_SECRETO: en producción la app no arranca con una clave inventada.')
