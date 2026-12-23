/**
 * Git corre programas que están escritos en la propia carpeta (.git/hooks, .git/config), y los corre en la terminal de la
 * persona, fuera del encierro. Mientras la IA trabaja, encierro-agente.sh deja eso solo para leer en los repositorios que
 * ya existen (`gits`). Los que ella cree adentro no se pueden proteger de antemano: al terminar se les quita lo que
 * correría solo. Nada se borra: queda al lado con «retirado» en el nombre, y las versiones guardadas no se tocan.
 */
import { execFile, spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { promisify } from 'node:util'
import { t as tr } from './idioma'

/** «.» en commondir es «este mismo repositorio»: ocupa el lugar para que nadie apunte Git a otra configuración. */
const PUESTO = '.\n'
const MAXIMO = 200
const TOPE = { encoding: 'utf8', timeout: 60_000, maxBuffer: 64_000_000 } as const
const FIND = (dir: string, todo = false) => [dir, ...(todo ? [] : ['-name', 'node_modules', '-prune', '-o']), '-name', '.git', '-prune', '-printf', '%P\\0']

/** El índice dice en qué subcarpetas entra Git solo. Se lee desde un repositorio vacío: la configuración de la app no se usa. */
function entorno(dir: string): { vacio: string; env: NodeJS.ProcessEnv } {
  const vacio = mkdtempSync(join(tmpdir(), 'puzel-git-'))
  for (const x of ['objects', 'refs']) mkdirSync(join(vacio, x))
  writeFileSync(join(vacio, 'HEAD'), 'ref: refs/heads/x\n')
  return { vacio, env: { PATH: process.env.PATH, GIT_DIR: vacio, GIT_INDEX_FILE: join(dir, '.git', 'index'), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } }
}
const INDICE = ['ls-files', '-s', '-z']
const enlacesDe = (salida: string) => salida.split('\0').filter((l) => l.startsWith('160000 ')).map((l) => `${l.slice(l.indexOf('\t') + 1)}/.git`)

/** Cada .git con qué es y su número: si cambia, es otro. Los que quedan fuera de la carpeta, o detrás de un enlace, no cuentan. */
function conocer(dir: string, rutas: string[]): Map<string, string> {
  const raiz = realpathSync(dir)
  const r = new Map<string, string>()
  for (const x of new Set(rutas.filter(Boolean))) {
    try {
      const f = resolve(raiz, x)
      if (f === raiz || relative(raiz, f).startsWith('..') || realpathSync(dirname(f)) !== dirname(f)) continue
      const s = lstatSync(f)
      r.set(relative(raiz, f), `${s.isDirectory() ? 'carpeta' : s.isSymbolicLink() ? 'enlace' : 'archivo'}:${s.ino}`)
    } catch {}
  }
  return r
}
/** Antes de empezar: si no se pueden conocer todos, no se empieza. */
async function reposAntes(dir: string): Promise<Map<string, string>> {
  const corre = promisify(execFile)
  const { stdout } = await corre('find', FIND(dir), TOPE)
  let enlaces: string[] = []
  if (existsSync(join(dir, '.git', 'index'))) {
    const { vacio, env } = entorno(dir)
    try {
      enlaces = enlacesDe((await corre('git', INDICE, { ...TOPE, env })).stdout)
    } finally {
      rmSync(vacio, { recursive: true, force: true })
    }
  }
  return conocer(dir, [...stdout.split('\0'), ...enlaces])
}
/** Al terminar: si algo no se puede leer, se busca en toda la carpeta, node_modules incluido. */
function reposAhora(dir: string): Map<string, string> {
  const { vacio, env } = entorno(dir)
  const i = existsSync(join(dir, '.git', 'index')) ? spawnSync('git', INDICE, { ...TOPE, env }) : null
  rmSync(vacio, { recursive: true, force: true })
  // find devuelve 1 si una carpeta no se deja leer, pero igual da las demás
  const f = spawnSync('find', FIND(dir, !!i && i.status !== 0), TOPE)
  return conocer(dir, [...(f.stdout ?? '').split('\0'), ...enlacesDe(i?.stdout ?? '')])
}

const SECCION = /^\[(core|user|init|pull|(?:remote|branch) "[^"\\]*")\]$/
const CLAVES: Record<string, RegExp> = {
  core: /^(repositoryformatversion|filemode|bare|logallrefupdates|ignorecase|precomposeunicode|symlinks|autocrlf|eol)$/i,
  user: /^(name|email)$/i,
  init: /^defaultbranch$/i,
  pull: /^(rebase|ff)$/i,
  remote: /^(url|fetch)$/i,
  branch: /^(remote|merge|rebase)$/i,
}
/** La configuración con solo lo que no corre programas; lo que no se entiende, afuera. */
export function configSana(texto: string): string {
  let seccion = ''
  return texto
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => {
      const s = SECCION.exec(l)
      if (l.startsWith('[')) return !!(seccion = s ? s[1]!.split(' ')[0]! : '')
      const m = /^([\w-]+)\s*=\s*([^\\"]*)$/.exec(l)
      return !!m && !!CLAVES[seccion]?.test(m[1]!) && !/^\s*ext::|^-/.test(m[2]!)
    })
    .map((l) => (l.startsWith('[') ? l : `\t${l}`))
    .join('\n')
    .concat('\n')
}
/** Quita de un repositorio lo que Git correría solo. Devuelve si había algo. Si no se puede, retira el repositorio entero. */
function sanar(git: string): boolean {
  let habia = false
  const retira = (f: string) => {
    if (!lstatSync(f, { throwIfNoEntry: false })) return
    renameSync(f, `${f}.retirado-${Date.now()}`)
    habia = true
  }
  try {
    // un .git que es un archivo o un enlace manda a otra parte, con otra configuración
    if (!lstatSync(git).isDirectory()) return retira(git), habia
    chmodSync(git, 0o755)
    const ganchos = join(git, 'hooks')
    const s = lstatSync(ganchos, { throwIfNoEntry: false })
    if (s?.isDirectory()) chmodSync(ganchos, 0o755)
    if (s && (!s.isDirectory() || readdirSync(ganchos).some((x) => !x.endsWith('.sample')))) retira(ganchos)
    for (const x of ['config.worktree', 'modules', 'worktrees']) retira(join(git, x))
    sanarDesvio(git, retira)
    const conf = join(git, 'config')
    const c = lstatSync(conf, { throwIfNoEntry: false })
    if (!c) return habia
    if (c.isFile()) chmodSync(conf, 0o644)
    const texto = c.isFile() ? readFileSync(conf, 'utf8') : ''
    const sana = configSana(texto)
    const limpia = (x: string) => x.replace(/\s+/g, '')
    if (!c.isFile() || limpia(sana) !== limpia(texto)) {
      retira(conf)
      writeFileSync(conf, sana, { flag: 'wx' })
    }
    return habia
  } catch {
    chmodSync(dirname(git), 0o755)
    retira(git)
    return true
  }
}
/** commondir: el puesto por Puzel se quita; cualquier otro manda a otra configuración y se retira. */
function sanarDesvio(git: string, retira: (f: string) => void) {
  const f = join(git, 'commondir')
  const s = lstatSync(f, { throwIfNoEntry: false })
  if (!s) return
  if (s.isFile() && s.size === PUESTO.length && readFileSync(f, 'utf8') === PUESTO) rmSync(f)
  else retira(f)
}

// Cada IA que trabaja deja anotado, fuera de la app, lo que había al empezar. Sirve para dos cosas: que el chat y la
// terminal (otro programa) no se quiten la protección entre ellos, y que un corte de luz no deje nada sin revisar.
interface Nota { quien: string; antes: [string, string][]; gits: string[] }
const carpetaDe = (dir: string) => join(process.env.XDG_CACHE_HOME ?? join(homedir(), '.cache'), 'puzel', 'git-encierro', createHash('sha256').update(realpathSync(dir)).digest('hex').slice(0, 32))
/** El proceso y cuándo partió: un número de proceso se repite. */
function proceso(pid: number | string): string {
  try {
    const s = readFileSync(`/proc/${pid}/stat`, 'utf8')
    return `${readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim()}:${pid}:${s.slice(s.lastIndexOf(')') + 2).split(' ')[19]}`
  } catch {
    return ''
  }
}
const notas = (c: string) =>
  (existsSync(c) ? readdirSync(c) : []).filter((x) => x.endsWith('.json')).map((x): { f: string; n: Nota | null; viva: boolean } => {
    const f = join(c, x)
    try {
      const n = JSON.parse(readFileSync(f, 'utf8')) as Nota
      return { f, n, viva: n.quien === proceso(n.quien.split(':')[1]!) }
    } catch {
      return { f, n: null, viva: false }
    }
  })
function revisar(dir: string, antes: Map<string, string>): string[] {
  const sanados: string[] = []
  for (const [x, t] of reposAhora(dir)) if (antes.get(x) !== t && sanar(join(realpathSync(dir), x))) sanados.push(x)
  return sanados
}

const pendientes = new Set<() => void>()
process.on('exit', () => pendientes.forEach((f) => f()))

export async function cuidarGit(dir: string): Promise<{ gits: string[]; soltar: () => string[] }> {
  const c = carpetaDe(dir)
  mkdirSync(c, { recursive: true, mode: 0o700 })
  // las que se cortaron sin terminar: primero se revisa lo que dejaron
  for (const { f, n, viva } of notas(c)) {
    if (viva) continue
    if (n) revisar(dir, new Map(n.antes))
    rmSync(f)
  }
  const antes = await reposAntes(dir)
  const raiz = realpathSync(dir)
  const gits = [...antes.keys()].filter((x) => !antes.get(x)!.startsWith('enlace'))
  const raro =
    gits.length > MAXIMO ||
    [...antes].some(([x, t]) => {
      if (/[\n\r]/.test(x)) return true
      if (t.startsWith('carpeta')) return false
      // uno que manda a otra carpeta de la misma app: ahí la IA sí puede escribir (los de .git/modules ya van protegidos)
      try {
        const f = join(raiz, x)
        const a = relative(raiz, t.startsWith('enlace') ? realpathSync(f) : realpathSync(resolve(dirname(f), /^gitdir: (.+)$/m.exec(readFileSync(f, 'utf8'))?.[1] ?? '.')))
        return !a.startsWith('..') && !gits.some((g) => a.startsWith(`${g}/modules/`) || a.startsWith(`${g}/worktrees/`))
      } catch {
        return true
      }
    })
  if (raro) throw new Error(tr('motor-barrido.encierro.git_raro'))
  const mia = join(c, `${randomUUID()}.json`)
  writeFileSync(mia, JSON.stringify({ quien: proceso(process.pid), antes: [...antes], gits } satisfies Nota), { mode: 0o600 })
  let suelto = false
  const soltar = () => {
    if (suelto) return []
    suelto = true
    pendientes.delete(soltar)
    if (!existsSync(dir)) return rmSync(c, { recursive: true, force: true }), []
    const sanados = revisar(dir, antes)
    rmSync(mia, { force: true })
    const vivas = notas(c).filter((x) => x.viva).flatMap((x) => x.n!.gits)
    for (const g of gits) {
      if (vivas.includes(g) || !antes.get(g)!.startsWith('carpeta')) continue
      sanarDesvio(join(raiz, g), (f) => (renameSync(f, `${f}.retirado-${Date.now()}`), sanados.push(g)))
    }
    return sanados
  }
  pendientes.add(soltar)
  return { gits, soltar }
}
