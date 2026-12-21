/**
 * El servidor de prueba de una app web «tal como viene»: qué la hizo (Next, Nuxt, Astro, SvelteKit o Vite con Vue,
 * Svelte, React…), con qué comando se enciende y en qué puerto. Solo lee: quien la enciende es taller.ts, encerrada y
 * sin internet. El programa se busca en su propio node_modules (nunca se baja nada) y no se siguen rutas que salgan
 * de la carpeta del paquete.
 */
import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, join, normalize, sep } from 'node:path'

export type Marco = 'next' | 'nuxt' | 'astro' | 'sveltekit' | 'vite'

interface Paquete { scripts?: Record<string, string>; dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
export interface Servidor {
  marco: Marco
  /** en palabras simples, para la pantalla: «Vue con Vite», «Astro»… */
  nombre: string
  /** el comando, desde la carpeta de la app; null si faltan sus paquetes (no se instaló) */
  cmd: string[] | null
  /** lo que el servidor necesita para no preguntar ni mandar datos afuera */
  env: Record<string, string>
}

/** Cada marco: el paquete que lo delata, el programa dentro de ese paquete y cómo se le pide el puerto. */
const MARCOS: { marco: Marco; paquete: string; bin: string; programa: string; args: (p: number) => string[]; env?: Record<string, string> }[] = [
  { marco: 'next', paquete: 'next', bin: 'next', programa: 'dist/bin/next', args: (p) => ['dev', '-H', '127.0.0.1', '-p', String(p)], env: { NEXT_TELEMETRY_DISABLED: '1' } },
  { marco: 'nuxt', paquete: 'nuxt', bin: 'nuxt', programa: 'bin/nuxt.mjs', args: (p) => ['dev', '--host', '127.0.0.1', '--port', String(p)], env: { NUXT_TELEMETRY_DISABLED: '1' } },
  { marco: 'astro', paquete: 'astro', bin: 'astro', programa: 'astro.js', args: (p) => ['dev', '--host', '127.0.0.1', '--port', String(p)], env: { ASTRO_TELEMETRY_DISABLED: '1' } },
  // SvelteKit y las demás con Vite se encienden con el mismo Vite
  { marco: 'sveltekit', paquete: '@sveltejs/kit', bin: 'vite', programa: 'bin/vite.js', args: (p) => ['--host', '127.0.0.1', '--port', String(p), '--strictPort'] },
  { marco: 'vite', paquete: 'vite', bin: 'vite', programa: 'bin/vite.js', args: (p) => ['--host', '127.0.0.1', '--port', String(p), '--strictPort'] },
]
/** el paquete que trae el programa (SvelteKit usa el de Vite) */
const dueno = (m: (typeof MARCOS)[number]) => (m.marco === 'sveltekit' ? 'vite' : m.paquete)

function leerPaquete(dir: string): Paquete | null {
  try {
    const p = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as unknown
    return p && typeof p === 'object' && !Array.isArray(p) ? (p as Paquete) : null
  } catch {
    return null
  }
}

function nombreDe(marco: Marco, deps: Record<string, string>): string {
  if (marco === 'next') return 'Next (React)'
  if (marco === 'nuxt') return 'Nuxt (Vue)'
  if (marco === 'astro') return 'Astro'
  if (marco === 'sveltekit') return 'SvelteKit'
  const con = deps.vue ? 'Vue' : deps.svelte ? 'Svelte' : deps.react ? 'React' : deps['solid-js'] ? 'Solid' : deps.preact ? 'Preact' : deps.lit ? 'Lit' : ''
  return con ? `${con} con Vite` : 'Vite'
}

/**
 * El programa del paquete, como lo anuncia su package.json («bin»), o el de siempre. Solo si queda dentro de la
 * carpeta del paquete y existe; si no, null (faltan sus paquetes).
 */
function programaDe(dir: string, paquete: string, bin: string, siempre: string): string | null {
  const base = join(dir, 'node_modules', ...paquete.split('/'))
  const dentro = (rel: unknown): string | null => {
    if (typeof rel !== 'string' || !rel || isAbsolute(rel)) return null
    const r = normalize(rel)
    if (r === '..' || r.startsWith(`..${sep}`)) return null
    return existsSync(join(base, r)) ? ['node_modules', ...paquete.split('/'), ...r.split(sep)].join('/') : null
  }
  let anunciado: unknown
  try {
    const p = JSON.parse(readFileSync(join(base, 'package.json'), 'utf8')) as { bin?: unknown }
    anunciado = typeof p.bin === 'string' ? p.bin : p.bin && typeof p.bin === 'object' ? (p.bin as Record<string, unknown>)[bin] : undefined
  } catch {
    anunciado = undefined
  }
  return dentro(anunciado) ?? dentro(siempre)
}

/** Qué la hizo, sin mirar si están sus paquetes. null si no es una app web que Puzel sepa encender. */
export function marcoDe(dir: string): { marco: Marco; nombre: string } | null {
  const p = leerPaquete(dir)
  if (!p) return null
  const deps = { ...(p.dependencies ?? {}), ...(p.devDependencies ?? {}) }
  const m = MARCOS.find((x) => typeof deps[x.paquete] === 'string')
  return m ? { marco: m.marco, nombre: nombreDe(m.marco, deps) } : null
}

/** Cómo se enciende su servidor de prueba en `puerto`, solo en esta computadora (127.0.0.1). */
export function servidorDe(dir: string, puerto: number): Servidor | null {
  const que = marcoDe(dir)
  if (!que) return null
  const m = MARCOS.find((x) => x.marco === que.marco)!
  const programa = programaDe(dir, dueno(m), m.bin, m.programa)
  return { ...que, cmd: programa ? ['node', programa, ...m.args(puerto)] : null, env: { ...m.env } }
}
