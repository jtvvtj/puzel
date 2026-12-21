/**
 * Qué sistema de empresa es una carpeta (para elegir receta y adaptador). Solo lee nombres y algunos archivos chicos.
 * Liviano a propósito: lo usa detectar.ts.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export type Sistema = 'dolibarr' | 'inventree' | 'odoo' | 'twenty' | 'erpnext'
export interface SistemaVisto {
  sistema: Sistema
  /** Si la app es un módulo del sistema, su carpeta y nombre (se monta en solo lectura en la instalación oficial). */
  modulo?: { dir: string; nombre: string }
  /** En simple, qué se vio. */
  motivo: string
}

function leerChico(dir: string, rel: string): string {
  try {
    return readFileSync(join(dir, rel), 'utf8').slice(0, 64 * 1024)
  } catch {
    return ''
  }
}

/** La carpeta va en `docker run -v <dir>:<destino>:ro`: con «:» o «,» Docker la leería como otro destino u otras opciones. */
export const seMontaSegura = (dir: string) => dir.startsWith('/') && !/[:,\n\r\0]/.test(dir)

export function sistemaDe(dir: string, lista: string[]): SistemaVisto | null {
  const hay = (f: string) => lista.includes(f)
  const segura = seMontaSegura(dir)
  // módulo de Dolibarr: core/modules/modX.class.php en la raíz
  const modDoli = lista.map((f) => /^core\/modules\/mod(\w+)\.class\.php$/.exec(f)?.[1]).find(Boolean)
  if (modDoli && segura) return { sistema: 'dolibarr', modulo: { dir, nombre: modDoli.toLowerCase() }, motivo: `es el módulo «${modDoli}» de Dolibarr` }
  if (hay('htdocs/main.inc.php') && hay('htdocs/master.inc.php')) return { sistema: 'dolibarr', motivo: 'es Dolibarr' }
  // módulo de Odoo: __manifest__.py en la raíz
  if (hay('__manifest__.py')) {
    const nombre = dir.split('/').filter(Boolean).pop() ?? 'modulo'
    return { sistema: 'odoo', ...(segura && /^[a-z0-9_]+$/.test(nombre) ? { modulo: { dir, nombre } } : {}), motivo: 'es un módulo de Odoo' }
  }
  if (hay('odoo-bin') || hay('odoo/release.py')) return { sistema: 'odoo', motivo: 'es Odoo' }
  if (lista.some((f) => /^(src\/backend\/)?InvenTree\/InvenTree\/settings\.py$/.test(f))) return { sistema: 'inventree', motivo: 'es InvenTree' }
  if (lista.some((f) => f.startsWith('packages/twenty-server/')) && /"name":\s*"twenty"/.test(leerChico(dir, 'package.json'))) return { sistema: 'twenty', motivo: 'es Twenty' }
  if (hay('erpnext/hooks.py') || (hay('hooks.py') && /app_name\s*=\s*["']erpnext["']/.test(leerChico(dir, 'hooks.py')))) return { sistema: 'erpnext', motivo: 'es ERPNext' }
  return null
}
