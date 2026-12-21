/**
 * «Guardar una copia»: sube la app a la cuenta de GitHub de la persona. Parte privada, se pregunta antes, y no salen ni
 * las claves ni los datos de la clientela. Usa el programa oficial de GitHub (`gh`), donde la persona ya inició sesión.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { carpetaDe } from './abiertas'
import { estado, revisarSubida, subir } from './cambios'
import { correr, gitDirDe } from './git'
import { guardarVersion } from './versiones'

export class NoCopia extends Error {}
export interface Cuenta { usuario: string; activa: boolean }
export interface Copia { cuenta: string; repo: string; url: string; publica: boolean; commit: string; cuando: string }

const gh = (args: string[], token?: string) => spawnSync('gh', args, { encoding: 'utf8', timeout: 60_000, env: { ...process.env, GH_PROMPT_DISABLED: '1', NO_COLOR: '1', ...(token ? { GH_TOKEN: token } : {}) } })
/** Las cuentas con sesión abierta en este computador (null: falta instalar `gh`). */
export function cuentas(): Cuenta[] | null {
  const r = gh(['auth', 'status', '--hostname', 'github.com'])
  if (r.error) return null
  const t = `${r.stdout}\n${r.stderr}`
  return [...t.matchAll(/Logged in to github\.com (?:account|as) ([\w-]+)[\s\S]*?(?:Active account: (true|false)|(?=✓|X |$))/g)].map((m) => ({ usuario: m[1]!, activa: m[2] !== 'false' }))
}
function tokenDe(usuario: string): string {
  const r = gh(['auth', 'token', '--hostname', 'github.com', '--user', usuario])
  if (r.status !== 0 || !r.stdout.trim()) throw new NoCopia('No pude usar esa cuenta de GitHub. Vuelve a iniciar sesión con «gh auth login».')
  return r.stdout.trim()
}

export const CLAVES: [RegExp, string][] = [
  [/gh[opsu]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/, 'una clave de GitHub'], [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'una llave privada'], [/sk_live_[A-Za-z0-9]{16,}|rk_live_[A-Za-z0-9]{16,}/, 'una clave de Stripe'],
  [/APP_USR-\d{10,}-/, 'una clave de Mercado Pago'], [/\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{16,}/, 'una clave de Resend'], [/sk-(ant|proj|or)-[A-Za-z0-9_-]{20,}/, 'una clave de una IA'], [/(AKIA|ASIA)[0-9A-Z]{16}/, 'una clave de Amazon'], [/AIza[0-9A-Za-z_-]{35}/, 'una clave de Google'], [/xox[abprs]-\d{6,}/, 'una clave de Slack'],
]

export function nombreLibre(x: string): string {
  return x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 80) || 'mi-app'
}

/** Sube lo que hay ahora. La primera vez crea el repositorio; después, solo si es el mismo de antes. */
export function copiarAGitHub(raiz: string, id: string, o: { usuario: string; nombre: string; publica?: boolean; antes?: Copia | null; remoto?: string }): Copia {
  if (!cuentas()?.some((c) => c.usuario === o.usuario)) throw new NoCopia('Esa cuenta de GitHub no está conectada en este computador.')
  const nombre = nombreLibre(o.nombre)
  const repo = `${o.usuario}/${nombre}`
  const token = tokenDe(o.usuario)
  const v = guardarVersion(raiz, id, 'Copia en GitHub')
  const tmp = mkdtempSync(join(tmpdir(), 'puzel-copia-'))
  const dirGit = gitDirDe(carpetaDe(raiz, id))!.gitDir
  // la clave va por el entorno: en los argumentos la vería cualquier programa del computador
  const env = { PATH: process.env.PATH, HOME: '/nonexistent', GIT_CONFIG_NOSYSTEM: '1', GIT_DIR: dirGit, GIT_INDEX_FILE: join(tmp, 'index'), GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C', GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader', GIT_CONFIG_VALUE_0: `Authorization: Basic ${Buffer.from(`x-access-token:${token}`).toString('base64')}` } as NodeJS.ProcessEnv
  const git = (args: string[], entrada?: string) => {
    const r = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-c', 'user.name=Puzel', '-c', 'user.email=puzel@localhost', '-c', 'commit.gpgsign=false', ...args], { env, cwd: tmp, encoding: 'utf8', input: entrada, maxBuffer: 256 * 1024 * 1024 })
    if (r.status !== 0) throw new NoCopia(`No pude subir la copia: ${r.stderr.replaceAll(token, '***').trim().split('\n').pop()?.slice(0, 160) ?? ''}`)
    return r.stdout.trim()
  }
  try {
    git(['read-tree', v.id])
    git(['rm', '-r', '-q', '--cached', '--ignore-unmatch', '--', '.puzel', '.opencode', '.claude', '.mcp.json', 'opencode.json'])
    const arbol = git(['write-tree'])
    for (const [re, que] of CLAVES) {
      const r = spawnSync('git', ['grep', '-a', '-l', '-E', '-e', re.source.replace(/\\d/g, '[0-9]').replace(/\\b/g, ''), arbol], { env, cwd: tmp, encoding: 'utf8' })
      if (r.status === 0) throw new NoCopia(`No subí nada: en la app hay ${que} escrita (${r.stdout.trim().split('\n')[0]!.split(':').pop()}). Pídeme que la saque de ahí.`)
      if (r.status !== 1) throw new NoCopia('No pude revisar si había claves, así que no subí nada.')
    }
    const datos = git(['ls-tree', '-r', '--name-only', arbol]).split('\n').filter((f) => /(^|\/)(\.env($|\.(?!ejemplo|example))|datos\/|.*\.(db|sqlite3?)(-\w+)?$)/.test(f))
    if (datos.length) throw new NoCopia(`No subí nada: iban datos o claves (${datos[0]}).`)
    // los ejemplos de configuración van vacíos: si alguien escribió ahí una clave de verdad, no sale
    for (const f of ['.env.ejemplo', '.env.example']) {
      const t = spawnSync('git', ['show', `${arbol}:${f}`], { env, cwd: tmp, encoding: 'utf8' })
      if (t.status !== 0) {
        const esta = spawnSync('git', ['ls-tree', '--name-only', arbol, '--', f], { env, cwd: tmp, encoding: 'utf8' })
        if (esta.status !== 0 || esta.stdout.trim()) throw new NoCopia(`No subí nada: no pude revisar si ${f} tiene claves.`)
      }
      const con = t.status === 0 ? /^\s*(?:export\s+)?(\w*(?:SECRET|CLAVE|TOKEN|KEY|PASSW|PRIVATE|CREDENTIAL|DSN)\w*)\s*=\s*["']?[^\s"'#]{6,}|^\s*(?:export\s+)?\w+\s*=\s*["']?[a-z][a-z0-9+.-]*:\/\/[^\s:@/]*:[^\s@]+@/im.exec(t.stdout) : null
      if (con) throw new NoCopia(`No subí nada: en ${f} hay algo que parece una clave de verdad${con[1] ? ` (${con[1]})` : ''}. Bórrala de ahí.`)
    }
    const mia = o.antes?.repo === repo
    if (!mia) {
      if (gh(['repo', 'view', repo, '--json', 'name'], token).status === 0) throw new NoCopia(`Ya tienes algo con el nombre «${nombre}» en GitHub. Elige otro nombre.`)
      const c = gh(['repo', 'create', repo, o.publica ? '--public' : '--private', '--description', 'Hecha con Puzel'], token)
      if (c.status !== 0) throw new NoCopia('GitHub no dejó crear la copia. Intenta de nuevo en un momento.')
    }
    // antes de subir: que de verdad sea privada (alguien pudo cambiarla)
    const ver = (JSON.parse(gh(['repo', 'view', repo, '--json', 'visibility,defaultBranchRef'], token).stdout || '{}') as { visibility?: string; defaultBranchRef?: { name?: string } })
    if (!ver.visibility) throw new NoCopia('No pude comprobar quién puede ver la copia, así que no subí nada.')
    if (ver.visibility !== 'PRIVATE' && !o.publica) throw new NoCopia('Esa copia está a la vista de todos, y pediste que solo la veas tú. No subí nada.')
    const commit = git(['commit-tree', arbol, ...(mia && o.antes ? ['-p', o.antes.commit] : []), '-F', '-'], v.texto === 'Copia en GitHub' ? 'Copia de Puzel' : v.texto)
    git(['push', '--quiet', o.remoto ?? `https://github.com/${repo}.git`, `${commit}:refs/heads/${ver.defaultBranchRef?.name || 'main'}`])
    git(['update-ref', 'refs/puzel/copia', commit])
    return { cuenta: o.usuario, repo, url: `https://github.com/${repo}`, publica: ver.visibility !== 'PRIVATE', commit, cuando: new Date().toISOString() }
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}
export function leerCopia(raiz: string, id: string): Copia | null {
  const f = join(raiz, '.puzel', 'versiones', id, 'copia.json')
  return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Copia) : null
}
export const anotarCopia = (raiz: string, id: string, c: Copia) => writeFileSync(join(raiz, '.puzel', 'versiones', id, 'copia.json'), JSON.stringify(c))

/**
 * «Guardar en GitHub» desde el panel Cambios, cuando la carpeta no tiene a dónde subir: crea el repositorio privado con
 * `gh`, deja que `gh` se encargue de las credenciales de Git (gh auth setup-git), lo conecta como origin y sube la rama.
 */
export function crearRepositorio(dir: string, o: { usuario: string; nombre: string; remoto?: string }): { repo: string; url: string } {
  if (!cuentas()?.some((c) => c.usuario === o.usuario)) throw new NoCopia('Esa cuenta de GitHub no está conectada en este computador.')
  const e = estado(dir)
  if (!e.repo || !e.rama) throw new NoCopia('No estás en ninguna rama.')
  if (e.remoto) throw new NoCopia('Esta app ya está conectada con un repositorio.')
  const nombre = nombreLibre(o.nombre)
  const repo = `${o.usuario}/${nombre}`
  const token = tokenDe(o.usuario)
  try {
    revisarSubida(dir, e)
  } catch (x) {
    throw new NoCopia(x instanceof Error ? x.message : 'No pude revisar si había claves.')
  }
  if (gh(['repo', 'view', repo, '--json', 'name'], token).status === 0) throw new NoCopia(`Ya tienes algo con el nombre «${nombre}» en GitHub. Elige otro nombre.`)
  if (gh(['repo', 'create', repo, '--private', '--description', 'Hecha con Puzel'], token).status !== 0) throw new NoCopia('GitHub no dejó crear el repositorio. Intenta de nuevo en un momento.')
  const ver = JSON.parse(gh(['repo', 'view', repo, '--json', 'visibility'], token).stdout || '{}') as { visibility?: string }
  if (ver.visibility !== 'PRIVATE') throw new NoCopia('No pude comprobar que el repositorio sea privado, así que no subí nada.')
  // las credenciales las guarda gh, en la configuración de Git de la persona; Puzel no las ve después
  gh(['auth', 'setup-git', '--hostname', 'github.com'])
  const url = o.remoto ?? `https://github.com/${repo}.git`
  const r = correr(dir, ['remote', 'add', 'origin', url], { persona: true, aunqueFalle: true })
  if (!r.ok) throw new NoCopia('No pude conectar el repositorio.')
  try {
    subir(dir)
  } catch (x) {
    throw new NoCopia(`El repositorio quedó creado, pero no pude subir: ${x instanceof Error ? x.message : ''}`)
  }
  return { repo, url: `https://github.com/${repo}` }
}
