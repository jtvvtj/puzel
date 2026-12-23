/**
 * La única salida a internet de un agente de ataque: los servidores de su modelo. La lista es fija y vive aquí; el
 * catálogo que OpenCode baja de internet solo se contrasta con ella, nunca la agranda. Observado con OpenCode de verdad:
 * además del modelo pide models.opencode.ai (el catálogo) y registry.npmjs.org (su paquete para complementos). Ninguno
 * hace falta: el catálogo se le presta ya bajado y el paquete se da por instalado, así que ni siquiera los pide.
 */
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { t as tr } from '../idioma'
import { nombreServidor } from '../salida-red'

const SERVIDORES = new Map<string, string[]>([
  ['opencode', ['opencode.ai']],
  ['opencode-go', ['opencode.ai']],
])

const PAQUETE = { dependencies: { '@opencode-ai/plugin': '*' } }
/** OpenCode instala su paquete de complementos solo si falta node_modules o no figura en el candado: así ni lo pide. */
export const SIN_COMPLEMENTOS: Record<string, string> = {
  '.config/opencode/package.json': JSON.stringify(PAQUETE),
  '.config/opencode/package-lock.json': JSON.stringify({ lockfileVersion: 3, packages: { '': PAQUETE } }),
  '.config/opencode/node_modules/.package-lock.json': '{}',
}

export interface RedModelo {
  /** los únicos servidores a los que puede llegar */
  solo: string[]
  /** archivos para su carpeta personal: el catálogo con su modelo y nada más */
  archivos: Record<string, string>
  env: Record<string, string>
}

interface ProveedorCatalogo {
  api?: string
  models?: Record<string, { provider?: { api?: string } }>
}

/** La red de este modelo. Si no se sabe con certeza a qué servidor va, falla con un aviso: la red no se abre «por si acaso». */
export function redDelModelo(modelo: string, env: NodeJS.ProcessEnv = process.env): RedModelo {
  const [servicio = '', nombre = ''] = modelo.split('/')
  const solo = SERVIDORES.get(servicio)
  if (!solo) throw new Error(tr('ciber.red.sin_servidor', { modelo }))
  let p: ProveedorCatalogo | undefined
  try {
    p = (JSON.parse(readFileSync(join(env.XDG_CACHE_HOME || join(env.HOME ?? homedir(), '.cache'), 'opencode', 'models.json'), 'utf8')) as Record<string, ProveedorCatalogo>)[servicio]
  } catch {}
  const m = p?.models && Object.hasOwn(p.models, nombre) ? p.models[nombre] : undefined
  if (!p || !m) throw new Error(tr('ciber.red.sin_catalogo', { modelo }))
  let servidor: string | null = null
  try {
    const u = new URL(m.provider?.api ?? p.api ?? '')
    if (u.protocol === 'https:' && !u.port) servidor = nombreServidor(u.hostname)
  } catch {}
  if (!servidor || !solo.includes(servidor)) throw new Error(tr('ciber.red.sin_servidor', { modelo }))
  return {
    solo: [...solo],
    archivos: {
      '.cache/opencode/models.json': JSON.stringify({ [servicio]: { ...p, models: { [nombre]: m } } }),
      ...SIN_COMPLEMENTOS,
    },
    env: { OPENCODE_DISABLE_MODELS_FETCH: '1', OPENCODE_DISABLE_LSP_DOWNLOAD: '1', OPENCODE_DISABLE_SHARE: '1' },
  }
}
