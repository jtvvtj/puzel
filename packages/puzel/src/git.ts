/**
 * Git de la carpeta de la app, el de verdad (el mismo que usa VS Code). La IA escribe en esa carpeta, así que también
 * puede escribir en su `.git`: antes de cada uso se revisa la configuración del repositorio y, si trae algo que pueda
 * ejecutar programas, no se usa. Los ganchos (hooks) y el fsmonitor van siempre apagados.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync } from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'
import { t as tr } from './idioma'

export class GitError extends Error {}

/**
 * Lo de Puzel y de las IA que no es de la app (en la raíz de la carpeta): el panel de Git los marca «internos» y los
 * oculta por defecto, nunca entran en «todo» (almacenar, confirmar, descartar, stash) ni en los puntos de regreso.
 */
export const INTERNOS = ['.puzel', '.opencode', '.claude', '.codex', 'opencode.json', '.mcp.json'] as const
export const esInterno = (r: string) => /^(\.puzel|\.opencode|\.claude|\.codex)(\/|$)|^(opencode\.json|\.mcp\.json)$/.test(r)
/** Para pathspecs de git: todo menos los internos. */
export const SIN_INTERNOS = INTERNOS.map((x) => `:(exclude,literal)${x}`)
export const ARBOL_VACIO = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'

/** La carpeta `.git` de la app (o null si no tiene). Sigue un `.git` archivo («gitdir: …») de worktrees. */
export function gitDirDe(dir: string): { gitDir: string; comun: string } | null {
  const g = join(dir, '.git')
  let st
  try {
    st = lstatSync(g)
  } catch {
    return null
  }
  if (st.isSymbolicLink()) throw new GitError(tr('motor-barrido.git.enlace'))
  let gitDir = g
  if (st.isFile()) {
    const m = /^gitdir:\s*(.+?)\s*$/m.exec(readFileSync(g, 'utf8'))
    if (!m) return null
    gitDir = isAbsolute(m[1]!) ? m[1]! : resolve(dir, m[1]!)
  }
  if (!existsSync(join(gitDir, 'HEAD'))) return null
  let comun = gitDir
  try {
    const c = readFileSync(join(gitDir, 'commondir'), 'utf8').trim()
    comun = isAbsolute(c) ? c : resolve(gitDir, c)
  } catch (e) {
    // lo normal es que no esté; y el encierro lo puede quitar en cualquier momento, así que no se pregunta antes
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
  }
  return { gitDir, comun }
}

/** Claves de configuración que no ejecutan nada. Todo lo demás (filtros, credenciales, ssh, editores…) se rechaza. */
const PERMITIDAS = [
  /^core\.(repositoryformatversion|filemode|bare|logallrefupdates|ignorecase|precomposeunicode|symlinks|autocrlf|eol|safecrlf|quotepath|longpaths|checkstat|trustctime|untrackedcache|splitindex|commitgraph|multipackindex|sparsecheckout|sparsecheckoutcone|worktree|abbrev|compression|preloadindex|whitespace)$/,
  /^remote\.[^\s]+\.(url|pushurl|fetch|push|tagopt|prune|prunetags|mirror|skipdefaultupdate|promisor|partialclonefilter|gh-resolved)$/,
  /^branch\.[^\s]+\.[\w-]+$/,
  /^user\.(name|email|signingkey|usecconfigonly|useconfigonly)$/,
  /^init\.[\w]+$/,
  /^pull\.(rebase|ff)$/,
  /^push\.(default|autosetupremote|followtags)$/,
  /^fetch\.(prune|prunetags|writecommitgraph|recursesubmodules)$/,
  /^gc\.(auto|autodetach|reflogexpire|reflogexpireunreachable)$/,
  /^extensions\.(objectformat|worktreeconfig|preciousobjects|partialclone|refstorage)$/,
  // de git-lfs solo lo que no corre programas (lfs.extension.*, lfs.customtransfer.* y standalonetransferagent quedan fuera)
  /^lfs\.(url|pushurl|locksverify|fetchinclude|fetchexclude|setlockablereadonly|concurrenttransfers|activitytimeout|dialtimeout|tlstimeout)$/,
  /^lfs\.[^\s]+\.(locksverify|access)$/,
  /^submodule\.[^\s]+\.(url|active|branch|ignore)$/,
  /^(color|advice|column|status|gui|rerere|index|pack|feature|checkout|help|log|format)\.[\w.-]+$/,
  /^diff\.(renames|algorithm|indentheuristic|mnemonicprefix|colormoved|submodule|statgraphwidth|context)$/,
  /^merge\.(ff|conflictstyle|renames|renamelimit|log)$/,
  /^rebase\.(autosquash|autostash|updaterefs|abbreviatecommands)$/,
  /^(commit|tag)\.gpgsign$/,
  /^url\.[^\s]+\.(insteadof|pushinsteadof)$/,
  /^credential\.[^\s]*\.?username$/,
  /^maintenance\.(auto|strategy)$/,
]
const LFS = /^git-lfs (clean|smudge|filter-process)( -- %f)?$/
export function revisarConfig(gitDir: string, comun = gitDir) {
  for (const f of new Set([join(comun, 'config'), join(gitDir, 'config.worktree'), join(comun, 'config.worktree')])) {
    if (!existsSync(f)) continue
    if (lstatSync(f).isSymbolicLink()) throw new GitError(tr('motor-barrido.git.config_enlace'))
    const r = spawnSync('git', ['config', '--file', f, '--no-includes', '--list', '-z'], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: '/nonexistent', GIT_CONFIG_NOSYSTEM: '1', LC_ALL: 'C' } as NodeJS.ProcessEnv })
    if (r.status !== 0) throw new GitError(tr('motor-barrido.git.config_ilegible'))
    for (const par of r.stdout.split('\0').filter(Boolean)) {
      const [k, ...v] = par.split('\n')
      const clave = k!.toLowerCase()
      const valor = v.join('\n')
      // un remoto o rama llamado «--upload-pack=./x» llega a `git fetch <remoto>` como opción y corre ese programa
      if (/^[^.]+\.-/.test(clave) || (/^branch\..+\.(remote|pushremote)$/.test(clave) && valor.startsWith('-'))) throw new GitError(tr('motor-barrido.git.config_orden', { clave: k!.slice(0, 60) }))
      if (/^filter\.lfs\.(clean|smudge|process)$/.test(clave) && LFS.test(valor)) continue
      if (clave === 'filter.lfs.required') continue
      if (!PERMITIDAS.some((re) => re.test(clave))) throw new GitError(tr('motor-barrido.git.config_programas', { clave: k!.slice(0, 60) }))
    }
  }
}

export interface Opciones {
  /** usa la configuración global de la persona (su nombre, sus credenciales). Si no, una configuración vacía. */
  persona?: boolean
  entrada?: string
  indice?: string
  aunqueFalle?: boolean
  timeout?: number
  env?: Record<string, string>
  /** la salida tal cual (bytes), en `bytes`: para leer archivos que pueden no ser UTF-8 */
  bytes?: boolean
}
export interface Salida { ok: boolean; out: string; err: string; bytes?: Buffer }

/** Corre git en la carpeta de la app, sin shell, con su `.git` revisado. */
export function correr(dir: string, args: string[], o: Opciones = {}): Salida {
  const g = gitDirDe(dir)
  if (!g) throw new GitError(tr('motor-barrido.git.sin_git'))
  revisarConfig(g.gitDir, g.comun)
  return correrEn(dir, g.gitDir, args, o)
}
export function correrEn(dir: string, gitDir: string, args: string[], o: Opciones = {}): Salida {
  const base = ['-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-c', 'protocol.ext.allow=never', '-c', 'core.pager=cat', '-c', 'submodule.recurse=false', '-c', 'diff.ignoreSubmodules=all', '-c', 'advice.graftFileDeprecated=false', '-c', `safe.directory=${dir}`]
  const sinPersona = ['-c', 'core.symlinks=false', '-c', 'core.autocrlf=false', '-c', 'gc.auto=0', '-c', 'core.attributesFile=/dev/null', '-c', 'commit.gpgsign=false', '-c', 'user.name=Puzel', '-c', 'user.email=puzel@localhost']
  const env: Record<string, string | undefined> = o.persona
    ? { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: dir, GIT_TERMINAL_PROMPT: '0', GIT_PAGER: 'cat', LC_ALL: 'C', GIT_EDITOR: 'true', GIT_ASKPASS: '', SSH_ASKPASS: '' }
    : { PATH: process.env.PATH, HOME: '/nonexistent', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_DIR: gitDir, GIT_WORK_TREE: dir, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' }
  for (const k of ['GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_NAMESPACE', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_PARAMETERS']) delete env[k]
  if (!o.persona) delete env.GIT_ASKPASS
  // una IA puede dejar en el Git de la app un «usa este objeto en vez de aquel», y lo que se compara no sería lo que hay
  Object.assign(env, { GIT_NO_REPLACE_OBJECTS: '1', GIT_GRAFT_FILE: '/dev/null' })
  if (o.indice) env.GIT_INDEX_FILE = o.indice
  Object.assign(env, o.env)
  const pide = () => spawnSync('git', [...base, ...(o.persona ? [] : sinPersona), ...args], { cwd: dir, input: o.entrada === undefined ? undefined : Buffer.from(o.entrada, 'utf8'), encoding: 'buffer', maxBuffer: 256 * 1024 * 1024, timeout: o.timeout ?? 120_000, env: env as NodeJS.ProcessEnv })
  let r = pide()
  // mientras trabaja una IA o se compila, el encierro pone y quita .git/commondir (git-encierro.ts). Si Git lo ve justo al irse,
  // no alcanza a hacer nada y falla: se pide de nuevo
  for (let i = 0; i < 4 && r.status !== 0 && /^fatal: failed to read \S.*\/commondir\b/m.test(r.stderr?.toString('utf8') ?? ''); i++) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25)
    r = pide()
  }
  const s: Salida = { ok: r.status === 0, out: o.bytes ? '' : (r.stdout?.toString('utf8') ?? ''), err: (r.stderr?.toString('utf8') || r.error?.message || '').trim(), ...(o.bytes ? { bytes: r.stdout ?? Buffer.alloc(0) } : {}) }
  if (!s.ok && !o.aunqueFalle) throw new GitError(tr('motor-barrido.git.no_pudo', { error: s.err.split('\n').filter(Boolean).pop()?.slice(0, 200) ?? '' }))
  return s
}

/** Nombre y correo de la persona en su Git, si los configuró. */
export function identidad(dir: string): { nombre: string; correo: string } | null {
  const env = { ...process.env, GIT_DIR: '/nonexistent', LC_ALL: 'C' } as NodeJS.ProcessEnv
  const leer = (k: string) => spawnSync('git', ['config', '--global', '--get', k], { cwd: dir, encoding: 'utf8', env }).stdout?.trim() ?? ''
  const nombre = leer('user.name')
  const correo = leer('user.email')
  return nombre && correo ? { nombre, correo } : null
}
