/**
 * Git corre programas que están escritos en la propia carpeta (.git/hooks, .git/config), y los corre en la terminal de la
 * persona, fuera del encierro. Mientras la IA trabaja, encierro-agente.sh deja eso solo para leer en los repositorios que
 * ya existen (`gits`). Los que ella cree adentro no se pueden proteger de antemano: al terminar se les quita lo que
 * correría solo. Nada se borra: queda al lado con «retirado» en el nombre, y las versiones guardadas no se tocan.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** «.» en commondir es «este mismo repositorio»: ocupa el lugar para que nadie apunte Git a otra configuración. */
const PUESTO = '.\n'
const MAXIMO = 40

/** Todos los .git de la carpeta: el suyo, los de adentro y los que el índice da por repositorios (Git entra solo a esos). */
function repos(dir: string): Map<string, string> {
  const f = spawnSync('find', [dir, '-name', 'node_modules', '-prune', '-o', '-name', '.git', '-prune', '-printf', '%P\\0'], { encoding: 'utf8', timeout: 20_000, maxBuffer: 8_000_000 })
  const i = existsSync(join(dir, '.git')) ? spawnSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null', 'ls-files', '-s', '-z'], { cwd: dir, encoding: 'utf8', timeout: 20_000, maxBuffer: 64_000_000 }).stdout ?? '' : ''
  const enlaces = i.split('\0').filter((l) => l.startsWith('160000 ')).map((l) => `${l.slice(l.indexOf('\t') + 1)}/.git`)
  const r = new Map<string, string>()
  for (const x of new Set([...(f.stdout ?? '').split('\0').filter(Boolean), ...enlaces])) {
    try {
      const s = lstatSync(join(dir, x))
      r.set(x, `${s.isDirectory() ? 'carpeta' : s.isSymbolicLink() ? 'enlace' : 'archivo'}:${s.ino}`)
    } catch {}
  }
  return r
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
/** Quita de un repositorio nuevo lo que Git correría solo. Devuelve si había algo. */
function sanar(git: string): boolean {
  let habia = false
  const retira = (f: string) => {
    if (!lstatSync(f, { throwIfNoEntry: false })) return
    renameSync(f, `${f}.retirado-${Date.now()}`)
    habia = true
  }
  // un .git que es un archivo o un enlace manda a otra parte, con otra configuración
  if (!lstatSync(git).isDirectory()) return retira(git), habia
  const ganchos = join(git, 'hooks')
  const s = lstatSync(ganchos, { throwIfNoEntry: false })
  if (s && (!s.isDirectory() || readdirSync(ganchos).some((x) => !x.endsWith('.sample')))) retira(ganchos)
  for (const x of ['commondir', 'config.worktree', 'modules', 'worktrees']) retira(join(git, x))
  const conf = join(git, 'config')
  const c = lstatSync(conf, { throwIfNoEntry: false })
  if (!c) return habia
  const texto = c.isFile() ? readFileSync(conf, 'utf8') : ''
  const sana = configSana(texto)
  const limpia = (x: string) => x.replace(/\s+/g, '')
  if (!c.isFile() || limpia(sana) !== limpia(texto)) {
    retira(conf)
    writeFileSync(conf, sana)
  }
  return habia
}

// dos IA en la misma app (el chat y la terminal): el lugar ocupado se suelta cuando termina la última
const enUso = new Map<string, number>()

export function cuidarGit(dir: string): { gits: string[]; soltar: () => string[] } {
  const antes = repos(dir)
  const gits = [...antes].filter(([x, t]) => !t.startsWith('enlace') && !/[\n\r]/.test(x)).map(([x]) => x)
  if (gits.length > MAXIMO) gits.length = MAXIMO
  enUso.set(dir, (enUso.get(dir) ?? 0) + 1)
  let suelto = false
  return {
    gits,
    soltar() {
      if (suelto) return []
      suelto = true
      const quedan = (enUso.get(dir) ?? 1) - 1
      if (quedan) enUso.set(dir, quedan)
      else enUso.delete(dir)
      if (!quedan)
        for (const g of gits) {
          const f = join(dir, g, 'commondir')
          try {
            if (lstatSync(f).isFile() && readFileSync(f, 'utf8') === PUESTO) rmSync(f)
          } catch {}
        }
      const sanados: string[] = []
      for (const [x, t] of repos(dir)) {
        if (antes.get(x) === t) continue
        try {
          if (sanar(join(dir, x))) sanados.push(x)
        } catch {}
      }
      return sanados
    },
  }
}
