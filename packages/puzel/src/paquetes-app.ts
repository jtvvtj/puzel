/** Las piezas (paquetes de npm) de una app hecha con Puzel: cuáles nombra y no están instaladas, y cuál le faltó al arrancar. */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const NOMBRE = /^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/i

/** Lo que package.json nombra (dependencias y las de desarrollo, que también se usan para armarla). */
export function paquetesDeclarados(dir: string): string[] {
  try {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Record<string, unknown>
    const nombres = ['dependencies', 'devDependencies'].flatMap((k) => Object.keys((pkg[k] ?? {}) as Record<string, unknown>))
    return [...new Set(nombres)].filter((n) => NOMBRE.test(n))
  } catch {
    return []
  }
}

/**
 * Las que package.json nombra y no están en node_modules: pasa cuando la carpeta llegó sin sus paquetes (copiada, bajada
 * de Git o con node_modules borrado), o cuando la IA agregó una pieza a la lista sin instalarla.
 */
export function paquetesSinInstalar(dir: string): string[] {
  return paquetesDeclarados(dir).filter((n) => !existsSync(join(dir, 'node_modules', n, 'package.json')))
}

/** De lo que dijo Node al no arrancar: el paquete que no encontró (o null si el problema es otro). */
export function paqueteQueFalta(salida: string): string | null {
  const m = /Cannot find (?:package|module) '([^']+)'/.exec(salida)
  if (!m || /^[./]/.test(m[1]!) || /^node:/.test(m[1]!)) return null
  // «@hono/node-server/serve-static» → «@hono/node-server»
  const partes = m[1]!.split('/')
  const nombre = m[1]!.startsWith('@') ? partes.slice(0, 2).join('/') : partes[0]!
  return NOMBRE.test(nombre) ? nombre : null
}
