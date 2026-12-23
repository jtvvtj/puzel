/**
 * Git corre programas que están escritos en la propia carpeta (.git/hooks, .git/config), y los corre en la terminal de la
 * persona, fuera del encierro. Mientras la IA trabaja, encierro-agente.sh deja eso solo para leer en los repositorios que
 * ya existen (`gits`). Los que ella cree adentro no se pueden proteger de antemano: al terminar se les quita lo que
 * correría solo. Nada se borra: queda al lado con «retirado» en el nombre, y las versiones guardadas no se tocan.
 *
 * Los nombres se manejan como bytes (latin1): uno que no es texto válido también tiene que encontrarse.
 */
import { spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { chmodSync, closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, readlinkSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { t as tr } from './idioma'

/** «.» en commondir es «este mismo repositorio»: ocupa el lugar para que nadie apunte Git a otra configuración. */
const PUESTO = '.\n'
const MAXIMO = 200
const B = (x: string) => Buffer.from(x, 'latin1')
const crudo = (x: string) => Buffer.from(x).toString('latin1')
const texto = (x: string) => B(x).toString('utf8')
const estado = (f: string) => lstatSync(B(f), { throwIfNoEntry: false })
const raizDe = (dir: string) => crudo(realpathSync(dir))
/** Permiso para la persona, y para nadie más que antes: una carpeta privada sigue privada. */
function abrir(f: Buffer) {
  const s = lstatSync(f)
  const modo = s.mode & 0o777
  const con = modo | (s.isDirectory() ? 0o700 : 0o600)
  if (!s.isSymbolicLink() && con !== modo) chmodSync(f, con)
}
const hijos = (f: string) => readdirSync(B(f), { encoding: 'latin1' as BufferEncoding })

/** Git toma por repositorio cualquier carpeta con esto, aunque no se llame .git. En Windows y Mac da igual la mayúscula. */
const nombres = (xs: string[]) => new Set(xs.map((x) => x.toLowerCase()))
const esPelado = (hay: Set<string>) => hay.has('head') && (hay.has('commondir') || (hay.has('objects') && hay.has('refs')))
interface Busca { abre: boolean; /** algo no se pudo mirar */ mal: boolean }
/**
 * Todos los .git de la carpeta, sin seguir enlaces, y las carpetas que son un repositorio aunque no se llamen así. `abre`:
 * a las que no se dejan leer se les da permiso; si ni así, se anota y se sigue con las demás.
 */
function buscar(raiz: string, o: Busca, paquetes: boolean): string[] {
  const r: string[] = []
  const quedan = ['']
  const lista = (d: string) => readdirSync(B(`${raiz}/${d}`), { encoding: 'latin1' as BufferEncoding, withFileTypes: true })
  while (quedan.length) {
    const d = quedan.pop()!
    let xs: ReturnType<typeof lista>
    try {
      try {
        xs = lista(d)
      } catch (e) {
        if (!o.abre) throw e
        abrir(B(`${raiz}/${d}`))
        xs = lista(d)
      }
    } catch (e) {
      if (!o.abre) throw e
      o.mal = true
      continue
    }
    const hay = nombres(xs.map((x) => x.name))
    if (d && esPelado(hay)) r.push(d.slice(0, -1))
    for (const x of xs) {
      const rel = `${d}${x.name}`
      if (x.name.toLowerCase() === '.git') r.push(rel)
      else if (x.isDirectory() && (paquetes || x.name !== 'node_modules')) quedan.push(`${rel}/`)
    }
  }
  return r
}
/** Las subcarpetas que el índice de un repositorio da por repositorios: Git entra solo a esas. null: no se pudo leer. */
function enlazados(git: string): string[] | null {
  const s = estado(`${git}/index`)
  if (!s) return []
  // una tubería en su lugar dejaría a Puzel esperando para siempre
  if (!s.isFile() || s.size > 256_000_000) return null
  // se lee desde un repositorio vacío: la configuración de la app no se usa
  const vacio = mkdtempSync(join(tmpdir(), 'puzel-git-'))
  try {
    for (const x of ['objects', 'refs']) mkdirSync(join(vacio, x))
    writeFileSync(join(vacio, 'HEAD'), 'ref: refs/heads/x\n')
    writeFileSync(join(vacio, 'index'), readFileSync(B(`${git}/index`)))
    const h = spawnSync('git', ['ls-files', '-s', '-z'], { encoding: 'latin1', timeout: 60_000, maxBuffer: 256_000_000, env: { PATH: process.env.PATH, GIT_DIR: vacio, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } })
    if (h.status !== 0) return null
    return h.stdout.split('\0').filter((l) => l.startsWith('160000 ')).map((l) => l.slice(l.indexOf('\t') + 1))
  } catch {
    return null
  } finally {
    rmSync(vacio, { recursive: true, force: true })
  }
}
/** Cada .git con qué es: si cambia, es otro. (Una carpeta o un archivo protegidos no se pueden borrar: su número no se repite.) */
type Repos = Map<string, string>
function repos(raiz: string, o: Busca): Repos {
  const r: Repos = new Map()
  let paquetes = false
  const quedan = buscar(raiz, o, paquetes)
  while (quedan.length) {
    const x = quedan.pop()!
    if (r.has(x)) continue
    try {
      const s = estado(`${raiz}/${x}`)
      if (!s) continue
      r.set(x, s.isDirectory() ? `carpeta:${s.ino}` : s.isSymbolicLink() ? `enlace:${readlinkSync(B(`${raiz}/${x}`), 'latin1' as BufferEncoding)}` : `archivo:${s.ino}`)
      if (!s.isDirectory() || !/(^|\/)\.git$/i.test(x)) continue
      if (o.abre) abrir(B(`${raiz}/${x}`))
      const suyos = enlazados(`${raiz}/${x}`)
      if (suyos) quedan.push(...suyos.filter((y) => adentro(raiz, x.slice(0, -4) + y)).map((y) => `${x.slice(0, -4)}${y}/.git`))
      else if (!o.abre) throw new Error('índice')
      else if (!paquetes) quedan.push(...buscar(raiz, o, (paquetes = true)))
    } catch (e) {
      if (!o.abre) throw e
      o.mal = true
    }
  }
  return r
}
/** Una subcarpeta de verdad de la app: ni sale de ella ni pasa por un enlace. */
function adentro(raiz: string, rel: string): boolean {
  const partes = rel.split('/')
  return partes.every((p, i) => p !== '' && p !== '.' && p !== '..' && !!estado(`${raiz}/${partes.slice(0, i + 1).join('/')}`)?.isDirectory())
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
let cuenta = 0
/** Quita de un repositorio lo que Git correría solo. Devuelve si había algo. Si no se puede, retira el repositorio entero. */
function sanar(git: string): boolean {
  let habia = false
  const retira = (f: string) => {
    if (!estado(f)) return
    renameSync(B(f), B(`${f}.retirado-${Date.now()}-${++cuenta}`))
    habia = true
  }
  try {
    // un .git que es un archivo o un enlace manda a otra parte, con otra configuración
    if (!estado(git)!.isDirectory()) return retira(git), habia
    abrir(B(git))
    const s = estado(`${git}/hooks`)
    if (s?.isDirectory()) abrir(B(`${git}/hooks`))
    if (s && (!s.isDirectory() || hijos(`${git}/hooks`).some((x) => !x.endsWith('.sample')))) retira(`${git}/hooks`)
    for (const x of ['config.worktree', 'modules', 'worktrees']) retira(`${git}/${x}`)
    quitarDesvio(git, retira)
    const conf = `${git}/config`
    const c = estado(conf)
    if (!c) return habia
    if (c.isFile()) abrir(B(conf))
    const dice = c.isFile() ? readFileSync(B(conf), 'utf8') : ''
    const sana = configSana(dice)
    const junto = (x: string) => x.replace(/\s+/g, '')
    if (!c.isFile() || junto(sana) !== junto(dice)) {
      retira(conf)
      writeFileSync(B(conf), sana, { flag: 'wx' })
    }
    return habia
  } catch {
    abrir(B(git.slice(0, git.lastIndexOf('/'))))
    retira(git)
    return true
  }
}
/** commondir: el puesto por Puzel se quita; cualquier otro manda a otra configuración y se retira. */
function quitarDesvio(git: string, retira: (f: string) => void) {
  const f = `${git}/commondir`
  const s = estado(f)
  if (!s) return
  if (s.isFile() && s.size === PUESTO.length && readFileSync(B(f), 'utf8') === PUESTO) rmSync(B(f))
  else retira(f)
}

// Cada IA que trabaja deja anotado, fuera de la app, lo que había al empezar. Si hay dos a la vez (el chat y la terminal,
// que es otro programa), revisa la última en terminar, contra lo que estaba antes de las dos. Y si una se corta, su nota
// queda: se revisa antes de empezar otra vez.
interface Nota { quien: string; antes: [string, string][] }
/** El proceso y cuándo partió: un número de proceso se repite. */
function proceso(pid: number | string): string {
  try {
    const s = readFileSync(`/proc/${pid}/stat`, 'utf8')
    return `${readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim()}:${pid}:${s.slice(s.lastIndexOf(')') + 2).split(' ')[19]}`
  } catch {
    return 'nadie'
  }
}
const vive = (quien: string) => quien !== 'nadie' && quien === proceso(quien.split(':')[1] ?? '')
const leer = (f: string): Nota | null => {
  try {
    return JSON.parse(readFileSync(f, 'utf8')) as Nota
  } catch {
    return null
  }
}
/** De a uno por app, también entre programas distintos. */
function porTurno<T>(c: string, hacer: () => T): T {
  const f = join(c, 'turno')
  for (let i = 0; ; i++) {
    try {
      const h = openSync(f, 'wx', 0o600)
      writeFileSync(h, proceso(process.pid))
      closeSync(h)
      break
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
      let quien = ''
      try {
        quien = readFileSync(f, 'utf8')
      } catch {}
      if (quien && !vive(quien)) rmSync(f, { force: true })
      else if (i > 600) throw new Error(tr('motor-barrido.encierro.git_raro'))
      else Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50)
    }
  }
  try {
    return hacer()
  } finally {
    rmSync(f, { force: true })
  }
}
const soloIguales = (a: [string, string][], b: [string, string][]) => a.filter(([x, t]) => b.some(([y, u]) => x === y && t === u))

/**
 * Revisa todo lo que no estaba, con todas las IA ya cerradas: una que siga viva podría cambiar una carpeta por un enlace
 * a la mitad. Si algo no se puede arreglar, arregla lo demás y falla: la nota queda y no se vuelve a empezar así.
 */
function revisar(raiz: string, antes: [string, string][]): string[] {
  const conocidos = new Map(antes)
  const o: Busca = { abre: true, mal: false }
  const sanados: string[] = []
  for (const [x, t] of repos(raiz, o)) {
    try {
      const nuevo = conocidos.get(x) !== t
      if (nuevo ? sanar(`${raiz}/${x}`) : t.startsWith('carpeta') && (quitarDesvio(`${raiz}/${x}`, (f) => (renameSync(B(f), B(`${f}.retirado-${Date.now()}-${++cuenta}`)), sanados.push(texto(x)))), false)) sanados.push(texto(x))
    } catch {
      o.mal = true
    }
  }
  // la carpeta de la app convertida ella misma en repositorio: sin HEAD deja de serlo
  try {
    abrir(B(raiz))
    const xs = hijos(raiz)
    if (esPelado(nombres(xs)))
      for (const x of xs.filter((y) => y.toLowerCase() === 'head')) {
        renameSync(B(`${raiz}/${x}`), B(`${raiz}/${x}.retirado-${Date.now()}`))
        sanados.push(x)
      }
  } catch {
    o.mal = true
  }
  if (o.mal) throw new Error(tr('motor-barrido.encierro.git_raro'))
  return sanados
}

const pendientes = new Set<() => string[]>()
process.on('exit', () => pendientes.forEach((f) => f()))

export function cuidarGit(dir: string): { gits: string[]; soltar: () => string[] } {
  const raiz = raizDe(dir)
  const c = join(process.env.XDG_CACHE_HOME ?? join(homedir(), '.cache'), 'puzel', 'git-encierro', createHash('sha256').update(raiz).digest('hex').slice(0, 32))
  mkdirSync(c, { recursive: true, mode: 0o700 })
  const notas = () => readdirSync(c).filter((x) => x.endsWith('.json')).map((x) => ({ f: join(c, x), n: leer(join(c, x)) }))
  const mia = join(c, `${randomUUID()}.json`)
  const raro = () => new Error(tr('motor-barrido.encierro.git_raro'))

  const gits = porTurno(c, () => {
    const todas = notas()
    const vivas = todas.filter(({ n }) => n && vive(n.quien))
    for (const { f, n } of todas) {
      if (n && vive(n.quien)) continue
      // una que se cortó: se revisa ahora, o la última de las que siguen trabajando
      if (n && vivas.length) for (const v of vivas) writeFileSync(v.f, JSON.stringify((v.n = { ...v.n!, antes: soloIguales(v.n!.antes, n.antes) })))
      else if (n) revisar(raiz, n.antes)
      rmSync(f)
    }
    let antes: [string, string][]
    try {
      antes = [...repos(raiz, { abre: false, mal: false })]
    } catch {
      throw raro()
    }
    const suyos = antes.filter(([, t]) => !t.startsWith('enlace')).map(([x]) => x)
    // uno que manda a otra carpeta de la misma app: ahí la IA sí puede escribir (los de .git/modules ya van protegidos)
    const seDesvia = (x: string, t: string) => {
      if (t.startsWith('carpeta')) return false
      if (t.startsWith('archivo') && !estado(`${raiz}/${x}`)?.isFile()) return true
      try {
        const a = t.startsWith('enlace') ? '.git' : (/^gitdir: (.+)$/m.exec(readFileSync(B(`${raiz}/${x}`), 'latin1'))?.[1] ?? '')
        if (!a) return true
        const va = realpathSync(B(a.startsWith('/') ? a : `${raiz}/${x.slice(0, -4)}${a}`), 'latin1' as BufferEncoding)
        return `${va}/`.startsWith(`${raiz}/`) && !suyos.some((g) => va.startsWith(`${raiz}/${g}/modules/`) || va.startsWith(`${raiz}/${g}/worktrees/`))
      } catch {
        return true
      }
    }
    if (suyos.length > MAXIMO || esPelado(nombres(hijos(raiz))) || antes.some(([x, t]) => /[\n\r]/.test(x) || crudo(texto(x)) !== x || seDesvia(x, t))) throw raro()
    writeFileSync(mia, JSON.stringify({ quien: proceso(process.pid), antes } satisfies Nota), { mode: 0o600 })
    return suyos.map(texto)
  })

  let suelto = false
  const soltar = () => {
    if (suelto) return []
    suelto = true
    pendientes.delete(soltar)
    try {
      return porTurno(c, () => {
        const n = leer(mia)
        const otras = notas().filter((x) => x.f !== mia && x.n && vive(x.n.quien))
        // si otra sigue trabajando, revisa ella al final: le queda anotado lo que a esta le faltaba
        for (const x of otras) writeFileSync(x.f, JSON.stringify({ ...x.n!, antes: soloIguales(x.n!.antes, n?.antes ?? []) }))
        const sanados = !otras.length && existsSync(dir) ? revisar(raiz, n?.antes ?? []) : []
        rmSync(mia, { force: true })
        return sanados
      })
    } catch {
      // queda la nota, sin dueño: la próxima vez se revisa antes de empezar
      try {
        writeFileSync(mia, JSON.stringify({ quien: 'nadie', antes: leer(mia)?.antes ?? [] } satisfies Nota))
      } catch {}
      return []
    }
  }
  pendientes.add(soltar)
  return { gits, soltar }
}

/** Corre código de la app (compilar, probar) con sus Git cuidados: `env` se lo dice a encierro.sh, y al salir se sana lo que haya dejado. */
export async function conGit<T>(dir: string, f: (env: Record<string, string>) => Promise<T>): Promise<T> {
  const g = cuidarGit(dir)
  try {
    return await f(g.gits.length ? { PUZEL_GITS: g.gits.join('\n') } : {})
  } finally {
    g.soltar()
  }
}
