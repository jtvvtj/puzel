/**
 * «Control de código», como en VS Code: cambios preparados y sin preparar, diferencias, commit, ramas, stash, remotos,
 * y Pull / Push / Sync / Fetch. Todo con el Git de la persona (su nombre y sus credenciales los pone su Git; Puzel no
 * los toca), sin shell. Lo que borra trabajo (descartar, stash) lo pide la persona con un botón y antes se guarda un
 * punto de regreso escondido (eso lo hace el taller).
 */
import { existsSync, lstatSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { CLAVES } from './copia'
import { correr, esInterno, GitError, gitDirDe, identidad, SIN_INTERNOS, type Salida } from './git'
import { t as tr } from './idioma'

/** Las letras de VS Code: M cambiado, U nuevo sin seguir, A agregado, D borrado, R renombrado, C con choques. */
export type Letra = 'M' | 'U' | 'A' | 'D' | 'R' | 'C'
export type Tipo = 'nuevo' | 'cambiado' | 'borrado' | 'renombrado' | 'choque'
export interface Entrada { ruta: string; letra: Letra; antes?: string; secreto: boolean }
export interface Archivo { ruta: string; tipo: Tipo; antes?: string; preparado: boolean; secreto: boolean }
export interface Estado {
  repo: boolean
  rama: string | null
  ramas: string[]
  upstream: string | null
  remoto: string | null
  remotos: string[]
  adelante: number
  atras: number
  /** commits que no están en ningún remoto (o todos, si no hay remoto) */
  sinSubir: number
  /** «Cambios preparados» (staged) */
  preparados: Entrada[]
  /** «Cambios» (sin preparar, y los nuevos sin seguir) */
  cambios: Entrada[]
  /** «Cambios de fusión» (con choques) */
  choques: Entrada[]
  /** todos juntos, uno por archivo (para contar) */
  archivos: Archivo[]
  stashes: number
  /** hay algo a medias (una fusión, un rebase) */
  aMedias: boolean
}

/** Lo que hizo Git en cada carpeta, para «Mostrar salida de Git». */
const salidas = new Map<string, string[]>()
export const salidaDe = (dir: string) => (salidas.get(dir) ?? []).join('\n')
const anotar = (dir: string, args: string[], s: Salida) => {
  const l = salidas.get(dir) ?? []
  l.push(`> git ${args.filter((a) => !a.startsWith('--pathspec')).join(' ').slice(0, 200)}${s.err ? `\n${s.err.slice(0, 600)}` : ''}`)
  salidas.set(dir, l.slice(-200))
}
const LEEN = new Set(['status', 'for-each-ref', 'remote', 'rev-parse', 'rev-list', 'cat-file', 'log', 'show', 'stash-list', 'check-ref-format', 'config', '--no-optional-locks', 'diff', 'diff-tree', 'ls-files', 'ls-tree', 'blame', 'symbolic-ref', 'merge-base', 'hash-object'])
/** git con la configuración de la persona, anotado en «Mostrar salida de Git». Sin `aunqueFalle`, si falla lanza GitError. */
export const g = (dir: string, args: string[], o: Parameters<typeof correr>[2] = {}): Salida => {
  const s = correr(dir, args, { persona: true, ...o, aunqueFalle: true })
  if (!LEEN.has(args[0]!) || !s.ok) anotar(dir, args, s)
  if (!s.ok && !o.aunqueFalle) throw new GitError(tr('git-cambios.cambios.git_no_pudo', { error: s.err.split('\n').filter(Boolean).pop()?.slice(0, 200) ?? '' }))
  return s
}
/** Datos y claves: el panel los muestra, pero nunca los guarda ni los sube. */
export const esSecreto = (r: string) => /(^|\/)\.env($|\.(?!ejemplo$|example$|sample$))/.test(r) || /(^|\/)datos\//.test(r) || /\.(db|sqlite3?)(-\w+)?$/.test(r) || /\.(pem|key|p12|pfx)$/.test(r)
const letraDe = (c: string): Letra => (c === 'A' ? 'A' : c === 'D' ? 'D' : c === 'R' || c === 'C' ? 'R' : 'M')
const TIPO: Record<Letra, Tipo> = { M: 'cambiado', U: 'nuevo', A: 'nuevo', D: 'borrado', R: 'renombrado', C: 'choque' }

export function estado(dir: string): Estado {
  if (!gitDirDe(dir)) return { repo: false, rama: null, ramas: [], upstream: null, remoto: null, remotos: [], adelante: 0, atras: 0, sinSubir: 0, preparados: [], cambios: [], choques: [], archivos: [], stashes: 0, aMedias: false }
  const partes = g(dir, ['--no-optional-locks', 'status', '--porcelain=v2', '--branch', '-z', '--untracked-files=all']).out.split('\0')
  let rama: string | null = null
  let upstream: string | null = null
  let adelante = 0
  let atras = 0
  const preparados: Entrada[] = []
  const cambios: Entrada[] = []
  const choques: Entrada[] = []
  for (let i = 0; i < partes.length; i++) {
    const l = partes[i]!
    if (!l) continue
    if (l.startsWith('# branch.head ')) rama = l.slice(14) === '(detached)' ? null : l.slice(14)
    else if (l.startsWith('# branch.upstream ')) upstream = l.slice(18)
    else if (l.startsWith('# branch.ab ')) [adelante, atras] = (/\+(\d+) -(\d+)/.exec(l) ?? ['', '0', '0']).slice(1).map(Number) as [number, number]
    else if (l.startsWith('? ')) cambios.push({ ruta: l.slice(2), letra: 'U', secreto: false })
    else if (l.startsWith('u ')) choques.push({ ruta: l.split(' ').slice(10).join(' '), letra: 'C', secreto: false })
    else if (/^[12] /.test(l)) {
      const c = l.split(' ')
      const [x, y] = [c[1]![0]!, c[1]![1]!]
      const ruta = c.slice(l[0] === '1' ? 8 : 9).join(' ')
      const antes = l[0] === '2' ? partes[++i] : undefined
      if (x !== '.') preparados.push({ ruta, letra: letraDe(x), secreto: false, ...(antes ? { antes } : {}) })
      if (y !== '.') cambios.push({ ruta, letra: letraDe(y), secreto: false })
    }
  }
  const limpiar = (xs: Entrada[]) => xs.filter((a) => !esInterno(a.ruta)).map((a) => ({ ...a, secreto: esSecreto(a.ruta) })).sort((a, b) => a.ruta.localeCompare(b.ruta))
  const [p, c, ch] = [limpiar(preparados), limpiar(cambios), limpiar(choques)]
  const unidos = new Map<string, Archivo>()
  for (const a of [...ch, ...p, ...c]) if (!unidos.has(a.ruta)) unidos.set(a.ruta, { ruta: a.ruta, tipo: TIPO[a.letra], preparado: p.some((x) => x.ruta === a.ruta), secreto: a.secreto, ...(a.antes ? { antes: a.antes } : {}) })
  const ramas = g(dir, ['for-each-ref', '--format=%(refname:short)', 'refs/heads']).out.split('\n').filter(Boolean)
  const remotos = g(dir, ['remote']).out.split('\n').filter(Boolean)
  const remoto = remotos.includes('origin') ? g(dir, ['remote', 'get-url', 'origin'], { aunqueFalle: true }) : null
  const hayHead = g(dir, ['rev-parse', '--verify', '-q', 'HEAD'], { aunqueFalle: true }).ok
  const sinSubir = !hayHead ? 0 : upstream ? adelante : Number(g(dir, ['rev-list', '--count', 'HEAD', ...(remotos.length ? ['--not', '--remotes'] : [])]).out) || 0
  const gd = gitDirDe(dir)!
  const aMedias = ['MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD', 'REVERT_HEAD'].some((f) => existsSync(join(gd.gitDir, f)))
  const stashes = g(dir, ['rev-list', '--walk-reflogs', '--count', 'refs/stash'], { aunqueFalle: true })
  return {
    repo: true, rama, ramas, upstream, remoto: remoto?.ok ? sinClave(remoto.out.trim()) : null, remotos, adelante, atras, sinSubir,
    preparados: p, cambios: c, choques: ch, archivos: [...unidos.values()].sort((a, b) => a.ruta.localeCompare(b.ruta)), stashes: stashes.ok ? Number(stashes.out) || 0 : 0, aMedias,
  }
}
/** Una dirección con usuario y clave adentro no se muestra entera. */
export const sinClave = (u: string) => u.replace(/\/\/[^/@\s]+@/, '//')

const rutaValida = (r: unknown): string => {
  if (typeof r !== 'string' || !r || r.length > 1000 || r.includes('\0')) throw new GitError(tr('git-cambios.cambios.archivo_no_en_lista'))
  return r
}
/** Las rutas pedidas, solo si están en alguna lista de cambios. */
function pedidas(e: Estado, rutas: unknown, de: ('preparados' | 'cambios' | 'choques')[]): Entrada[] {
  const xs = Array.isArray(rutas) ? rutas : [rutas]
  if (!xs.length || xs.length > 5000) throw new GitError(tr('git-cambios.cambios.elige_archivo'))
  return xs.map((r) => {
    const ruta = rutaValida(r)
    const a = de.flatMap((k) => e[k]).find((x) => x.ruta === ruta)
    if (!a) throw new GitError(tr('git-cambios.cambios.archivo_no_en_lista'))
    return a
  })
}
const lista = (xs: Entrada[]) => xs.flatMap((a) => (a.antes ? [a.antes, a.ruta] : [a.ruta])).map((r) => `:(literal)${r}`).join('\0')

/** Lee un archivo de la carpeta, sin seguir enlaces ni salir de ella. */
export function leerDeLaCarpeta(dir: string, ruta: string, tope: number): string | null {
  const f = join(dir, ruta)
  if (!existsSync(f)) return null
  const st = lstatSync(f)
  const real = realpathSync(dir)
  const rel = relative(real, realpathSync(f))
  if (st.isSymbolicLink() || !st.isFile() || rel.startsWith('..') || rel.split(sep).includes('..')) throw new GitError(tr('git-cambios.cambios.archivo_no_mostrable'))
  if (st.size > tope) throw new GitError('Este archivo es muy grande para mostrarlo aquí.')
  return readFileSync(f, 'utf8')
}
export const blob = (dir: string, spec: string, tope: number): string | null => {
  const s = g(dir, ['cat-file', '-s', spec], { aunqueFalle: true })
  if (!s.ok) return null
  if (Number(s.out) > tope) throw new GitError('Este archivo es muy grande para mostrarlo aquí.')
  return g(dir, ['cat-file', 'blob', spec]).out
}

/**
 * Cómo cambió un archivo, como VS Code: en «Cambios» compara lo preparado (o el último commit) con la carpeta; en
 * «Cambios preparados», el último commit con lo preparado.
 */
export function diferencia(dir: string, ruta: unknown, preparado = false): { ruta: string; letra: Letra; antes: string; despues: string; binario: boolean; grande: boolean } {
  const e = estado(dir)
  const a = pedidas(e, ruta, preparado ? ['preparados'] : ['cambios', 'choques', 'preparados'])[0]!
  const TOPE = 2_000_000
  try {
    const antes = preparado || a.letra === 'C' ? blob(dir, `HEAD:${a.antes ?? a.ruta}`, TOPE) : blob(dir, `:${a.ruta}`, TOPE) ?? blob(dir, `HEAD:${a.ruta}`, TOPE)
    const despues = preparado ? blob(dir, `:${a.ruta}`, TOPE) : leerDeLaCarpeta(dir, a.ruta, TOPE)
    const [x, y] = [antes ?? '', despues ?? '']
    const binario = x.includes('\0') || y.includes('\0')
    return { ruta: a.ruta, letra: a.letra, antes: binario ? '' : x, despues: binario ? '' : y, binario, grande: false }
  } catch (err) {
    if (err instanceof GitError && /muy grande/.test(err.message)) return { ruta: a.ruta, letra: a.letra, antes: '', despues: '', binario: false, grande: true }
    throw err
  }
}
/** Cómo estaba el archivo en el último commit, para las marcas del margen del editor. null si no estaba. */
export function delUltimoCommit(dir: string, ruta: unknown): { texto: string | null } {
  const r = rutaValida(ruta)
  if (r.split('/').includes('..') || r.startsWith('/')) throw new GitError(tr('git-cambios.cambios.archivo_no_existe'))
  if (!gitDirDe(dir) || !g(dir, ['rev-parse', '--verify', '-q', 'HEAD'], { aunqueFalle: true }).ok) return { texto: null }
  try {
    const t = blob(dir, `HEAD:${r}`, 2_000_000)
    return { texto: t !== null && !t.includes('\0') ? t : null }
  } catch {
    return { texto: null }
  }
}

/** «+»: preparar (stage). */
export function preparar(dir: string, x: { rutas?: unknown }): Estado {
  const e = estado(dir)
  const xs = x.rutas === undefined ? [...e.cambios, ...e.choques].filter((a) => !a.secreto) : pedidas(e, x.rutas, ['cambios', 'choques'])
  const s = xs.find((a) => a.secreto)
  if (s) throw new GitError(tr('git-cambios.cambios.tiene_datos_claves', { ruta: s.ruta }))
  if (xs.length) g(dir, ['add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'], { entrada: lista(xs) })
  return estado(dir)
}
/** «−»: quitar de lo preparado (unstage). No toca la carpeta. */
export function quitar(dir: string, x: { rutas?: unknown }): Estado {
  const e = estado(dir)
  const xs = x.rutas === undefined ? e.preparados : pedidas(e, x.rutas, ['preparados'])
  if (!xs.length) return e
  const hayHead = g(dir, ['rev-parse', '--verify', '-q', 'HEAD'], { aunqueFalle: true }).ok
  g(dir, hayHead ? ['restore', '--staged', '--pathspec-from-file=-', '--pathspec-file-nul'] : ['rm', '--cached', '-r', '-q', '--pathspec-from-file=-', '--pathspec-file-nul'], { entrada: lista(xs) })
  return estado(dir)
}
/**
 * «Descartar cambios»: deja el archivo como está preparado (o como en el último commit). Los nuevos sin seguir se borran.
 * Borra trabajo: la pantalla pide confirmación y el taller guarda antes un punto de regreso.
 */
export function descartar(dir: string, x: { rutas?: unknown }): Estado {
  const e = estado(dir)
  const xs = x.rutas === undefined ? e.cambios : pedidas(e, x.rutas, ['cambios'])
  const nuevos = xs.filter((a) => a.letra === 'U')
  const seguidos = xs.filter((a) => a.letra !== 'U')
  if (seguidos.length) g(dir, ['restore', '--worktree', '--pathspec-from-file=-', '--pathspec-file-nul'], { entrada: lista(seguidos) })
  const real = realpathSync(dir)
  for (const a of nuevos) {
    const f = join(dir, a.ruta)
    const st = lstatSync(f)
    const rel = relative(real, join(realpathSync(join(f, '..')), a.ruta.split('/').pop()!))
    if (rel.startsWith('..') || rel.split(sep).includes('..')) continue
    if (st.isFile() || st.isSymbolicLink()) rmSync(f, { force: true })
  }
  return estado(dir)
}
/** «Aceptar actual / entrante / ambos» en un archivo con choques: deja una versión y lo marca resuelto. */
export function resolver(dir: string, x: { ruta?: unknown; cual?: unknown }): Estado {
  const e = estado(dir)
  const a = pedidas(e, x.ruta, ['choques'])[0]!
  const cual = x.cual
  if (cual !== 'actual' && cual !== 'entrante' && cual !== 'ambos') throw new GitError(tr('git-cambios.cambios.elige_cambio'))
  const t = leerDeLaCarpeta(dir, a.ruta, 5_000_000) ?? ''
  const re = /^<{7}[^\n]*\n([\s\S]*?)(?:^\|{7}[^\n]*\n[\s\S]*?)?^={7}\n([\s\S]*?)^>{7}[^\n]*(?:\n|$)/gm
  if (!re.test(t)) throw new GitError(tr('git-cambios.cambios.sin_choques_archivo'))
  writeFileSync(join(dir, a.ruta), t.replace(re, (_, mio: string, suyo: string) => (cual === 'actual' ? mio : cual === 'entrante' ? suyo : mio + suyo)))
  g(dir, ['add', '--', `:(literal)${a.ruta}`])
  return estado(dir)
}

export const quien = (dir: string): Record<string, string> => {
  const yo = identidad(dir)
  const local = g(dir, ['config', '--get', 'user.name'], { aunqueFalle: true }).out.trim()
  return yo || local ? {} : { GIT_AUTHOR_NAME: 'Puzel', GIT_AUTHOR_EMAIL: 'puzel@localhost', GIT_COMMITTER_NAME: 'Puzel', GIT_COMMITTER_EMAIL: 'puzel@localhost' }
}

/**
 * Commit, como VS Code: si hay cambios preparados, van esos; si no, todos (menos datos y claves). `archivos`: solo esos.
 */
export function guardarCambios(dir: string, x: { mensaje?: unknown; archivos?: unknown }): Estado {
  const mensaje = typeof x.mensaje === 'string' ? x.mensaje.replace(/\r/g, '').trim().slice(0, 5000) : ''
  if (!mensaje) throw new GitError(tr('git-cambios.cambios.escribe_mensaje'))
  const e = estado(dir)
  if (!e.repo) throw new GitError(tr('git-cambios.cambios.sin_git'))
  if (e.choques.length) throw new GitError(tr('git-cambios.cambios.hay_choques'))
  if (Array.isArray(x.archivos)) {
    const xs = pedidas(e, x.archivos, ['cambios', 'preparados'])
    const s = xs.find((a) => a.secreto)
    if (s) throw new GitError(tr('git-cambios.cambios.tiene_datos_claves', { ruta: s.ruta }))
    g(dir, ['add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'], { entrada: lista(xs) })
    g(dir, ['commit', '-q', '--no-verify', '-m', mensaje, '--pathspec-from-file=-', '--pathspec-file-nul'], { entrada: lista(xs), env: quien(dir) })
    return estado(dir)
  }
  const s = e.preparados.find((a) => a.secreto)
  if (s) throw new GitError(tr('git-cambios.cambios.tiene_claves_preparados', { ruta: s.ruta }))
  if (!e.preparados.length) {
    const todos = e.cambios.filter((a) => !a.secreto)
    if (!todos.length) throw new GitError(tr('git-cambios.cambios.sin_cambios_guardar'))
    g(dir, ['add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'], { entrada: lista(todos) })
  }
  g(dir, ['commit', '-q', '--no-verify', '-m', mensaje], { env: quien(dir) })
  return estado(dir)
}
/** «Deshacer el último commit»: sus cambios vuelven a «Cambios preparados». Solo si todavía no se subió. */
export function deshacerCommit(dir: string): Estado {
  const e = estado(dir)
  if (!e.repo || !g(dir, ['rev-parse', '--verify', '-q', 'HEAD~1'], { aunqueFalle: true }).ok) throw new GitError(tr('git-cambios.cambios.sin_commit_anterior'))
  if (e.aMedias) throw new GitError(tr('git-cambios.cambios.a_medias'))
  if (e.sinSubir < 1) throw new GitError(tr('git-cambios.cambios.commit_ya_en_github'))
  g(dir, ['reset', '--soft', '-q', 'HEAD~1'])
  return estado(dir)
}

const RAMA = /^(?!-)(?!.*\.\.)(?!.*\/\/)(?!.*@\{)(?!.*\.lock(\/|$))(?!.*\/$)(?!.*\.$)(?!\/)[\p{L}\p{N}._\/-]{1,100}$/u
export function nombreDeRama(dir: string, n: unknown): string {
  const nombre = typeof n === 'string' ? n.trim() : ''
  if (!RAMA.test(nombre) || nombre === 'HEAD' || !g(dir, ['check-ref-format', '--branch', nombre], { aunqueFalle: true }).ok) throw new GitError(tr('git-cambios.cambios.nombre_rama_no_sirve'))
  return nombre
}
/** Cambia de rama (o crea una y se pasa a ella). Si hay cambios que la otra rama pisaría, Git no deja y se explica. */
export function cambiarRama(dir: string, x: { nombre?: unknown; crear?: unknown }): Estado {
  const nombre = nombreDeRama(dir, x.nombre)
  const e = estado(dir)
  if (!e.repo) throw new GitError(tr('git-cambios.cambios.sin_git'))
  if (e.aMedias) throw new GitError(tr('git-cambios.cambios.a_medias_cambiar'))
  const crear = x.crear === true
  if (crear && e.ramas.includes(nombre)) throw new GitError(tr('git-cambios.cambios.rama_ya_existe'))
  if (!crear && !e.ramas.includes(nombre)) throw new GitError(tr('git-cambios.cambios.rama_no_existe'))
  const r = g(dir, ['switch', '--no-guess', ...(crear ? ['-c', nombre] : [nombre])], { aunqueFalle: true })
  if (!r.ok) throw new GitError(/would be overwritten|untracked working tree/.test(r.err) ? tr('git-cambios.cambios.rama_pisaria') : tr('git-cambios.cambios.no_pude_cambiar_rama', { error: r.err.split('\n').pop()?.slice(0, 160) }))
  return estado(dir)
}
/** Borra una rama, solo si ya está juntada en otra (nada se pierde). */
export function borrarRama(dir: string, x: { nombre?: unknown }): Estado {
  const nombre = nombreDeRama(dir, x.nombre)
  const e = estado(dir)
  if (nombre === e.rama) throw new GitError(tr('git-cambios.cambios.no_borrar_rama_actual'))
  if (!e.ramas.includes(nombre)) throw new GitError(tr('git-cambios.cambios.rama_no_existe'))
  const r = g(dir, ['branch', '-d', '--', nombre], { aunqueFalle: true })
  if (!r.ok) throw new GitError(/not fully merged/.test(r.err) ? tr('git-cambios.cambios.rama_sin_juntar') : tr('git-cambios.cambios.no_pude_borrar_rama'))
  return estado(dir)
}
/** Stash: guardar aparte los cambios (también los nuevos), aplicar el último, o sacarlo (aplicar y quitar). */
export function stash(dir: string, x: { que?: unknown; mensaje?: unknown }): Estado {
  const e = estado(dir)
  if (x.que === 'guardar') {
    if (!e.archivos.length) throw new GitError(tr('git-cambios.cambios.sin_cambios_stash'))
    const m = typeof x.mensaje === 'string' ? x.mensaje.trim().slice(0, 200) : ''
    g(dir, ['stash', 'push', '-q', '--include-untracked', ...(m ? ['-m', m] : []), '--', '.', ...SIN_INTERNOS])
  } else if (x.que === 'aplicar' || x.que === 'sacar') {
    if (!e.stashes) throw new GitError(tr('git-cambios.cambios.sin_stash'))
    const r = g(dir, ['stash', x.que === 'aplicar' ? 'apply' : 'pop', '-q'], { aunqueFalle: true })
    if (!r.ok) throw new GitError(/conflict/i.test(r.err) ? tr('git-cambios.cambios.stash_choca') : tr('git-cambios.cambios.no_pude_aplicar', { error: r.err.split('\n').pop()?.slice(0, 160) }))
  } else throw new GitError(tr('git-cambios.cambios.que_stash'))
  return estado(dir)
}
/** Agrega un remoto (por ejemplo «origin» con la dirección de GitHub). */
export function agregarRemoto(dir: string, x: { nombre?: unknown; url?: unknown }): Estado {
  const nombre = typeof x.nombre === 'string' ? x.nombre.trim() : ''
  const url = typeof x.url === 'string' ? x.url.trim() : ''
  if (!/^[A-Za-z0-9][\w.-]{0,40}$/.test(nombre)) throw new GitError(tr('git-cambios.cambios.nombre_no_sirve'))
  if (!/^(https:\/\/[\w.-]+(:\d+)?\/[\w./~-]+|git@[\w.-]+:[\w./~-]+|ssh:\/\/[\w.@-]+(:\d+)?\/[\w./~-]+)$/.test(url)) throw new GitError(tr('git-cambios.cambios.direccion_no_sirve'))
  if (estado(dir).remotos.includes(nombre)) throw new GitError(tr('git-cambios.cambios.remoto_ya_existe'))
  g(dir, ['remote', 'add', '--', nombre, url])
  return estado(dir)
}

/** Antes de subir: que no vayan claves ni datos en lo nuevo. */
export function revisarSubida(dir: string, e: Estado) {
  const rango = e.upstream ? ['@{u}..HEAD'] : ['HEAD', ...(e.remotos.length ? ['--not', '--remotes'] : [])]
  const nombres = g(dir, ['log', '--no-ext-diff', '--format=', '--name-only', '--diff-filter=AMR', '-z', ...rango]).out.split('\0').filter(Boolean)
  const malo = nombres.find(esSecreto)
  if (malo) throw new GitError(tr('git-cambios.cambios.no_subi_clave_commit', { ruta: malo }))
  const parche = g(dir, ['log', '-p', '--no-ext-diff', '--no-textconv', '--format=', '--no-color', ...rango]).out
  for (const linea of parche.split('\n')) {
    if (!linea.startsWith('+') || linea.startsWith('+++')) continue
    for (const [re, que] of CLAVES) if (re.test(linea)) throw new GitError(tr('git-cambios.cambios.no_subi_clave_cambio', { que }))
  }
}
export const explicar = (err: string, que: string) => {
  if (/Authentication failed|could not read Username|Permission denied|403|terminal prompts disabled|invalid credentials/i.test(err)) return tr('git-cambios.explicar.github_acceso')
  if (/rejected|non-fast-forward|fetch first/i.test(err)) return tr('git-cambios.explicar.github_cambios')
  if (/Could not resolve host|unable to access|timed out|Network/i.test(err)) return tr('git-cambios.explicar.sin_conexion')
  if (/would be overwritten/i.test(err)) return tr('git-cambios.explicar.bajaria_pisa')
  if (/Not possible to fast-forward|diverging|not possible to fast-forward/i.test(err)) return tr('git-cambios.explicar.divergieron')
  return tr('git-cambios.explicar.no_pude', { que, error: err.split('\n').filter(Boolean).pop()?.slice(0, 160) ?? '' })
}
/** Push: sube la rama de ahora. Si no tenía rama de arriba, la publica en origin. */
export function subir(dir: string): Estado {
  const e = estado(dir)
  if (!e.repo || !e.rama) throw new GitError(tr('git-cambios.cambios.no_rama_para_subir'))
  if (!e.remoto) throw new GitError(tr('git-cambios.cambios.sin_donde_subir'))
  revisarSubida(dir, e)
  const r = g(dir, ['push', '--porcelain', ...(e.upstream ? [] : ['-u', 'origin', `refs/heads/${e.rama}:refs/heads/${e.rama}`])], { aunqueFalle: true, timeout: 180_000 })
  if (!r.ok) throw new GitError(explicar(r.err, tr('git-cambios.explicar.accion_subir')))
  return estado(dir)
}
/** Pull: trae lo nuevo solo si se puede adelantar sin juntar (fast-forward). */
export function bajar(dir: string): Estado {
  const e = estado(dir)
  if (!e.repo || !e.upstream) throw new GitError(tr('git-cambios.cambios.rama_sin_github'))
  if (e.aMedias) throw new GitError(tr('git-cambios.cambios.a_medias_bajar'))
  const f = g(dir, ['fetch', '--quiet', '--no-tags'], { aunqueFalle: true, timeout: 180_000 })
  if (!f.ok) throw new GitError(explicar(f.err, tr('git-cambios.explicar.accion_bajar')))
  if (!estado(dir).atras) return estado(dir)
  const m = g(dir, ['merge', '--ff-only', '--no-edit', '@{u}'], { aunqueFalle: true })
  if (!m.ok) throw new GitError(explicar(m.err, tr('git-cambios.explicar.accion_bajar')))
  return estado(dir)
}
/** Sync: Pull y después Push, como el botón de VS Code. */
export function sincronizar(dir: string): Estado {
  const e = estado(dir)
  if (!e.upstream) return subir(dir)
  bajar(dir)
  return estado(dir).adelante ? subir(dir) : estado(dir)
}
/** Fetch: pregunta a GitHub si hay novedades, sin cambiar nada tuyo. Si falla, sigue igual. */
export function traer(dir: string, avisar = false): Estado {
  const e = estado(dir)
  if (e.remotos.length) {
    const r = g(dir, ['fetch', '--quiet', '--no-tags', ...(e.upstream ? [] : ['--all'])], { aunqueFalle: true, timeout: 30_000, env: { GIT_SSH_COMMAND: 'ssh -o BatchMode=yes' } })
    if (!r.ok && avisar) throw new GitError(explicar(r.err, tr('git-cambios.explicar.accion_traer')))
  }
  return estado(dir)
}

export interface Commit { hash: string; corto: string; autor: string; cuando: string; mensaje: string; refs: string[]; padres: number }
/** «Gráfico»: los últimos commits de la rama (y lo de arriba), con autor, fecha y mensaje. */
export function historial(dir: string): Commit[] {
  if (!gitDirDe(dir) || !g(dir, ['rev-parse', '--verify', '-q', 'HEAD'], { aunqueFalle: true }).ok) return []
  const e = estado(dir)
  return g(dir, ['log', '-60', '--date-order', '--format=%H%x1f%h%x1f%an%x1f%cI%x1f%s%x1f%D%x1f%P%x1e', 'HEAD', ...(e.upstream ? ['@{u}'] : [])]).out.split('\x1e').map((x) => x.trim()).filter(Boolean).map((l) => {
    const [hash, corto, autor, cuando, mensaje, refs, padres] = l.split('\x1f')
    return { hash: hash!, corto: corto!, autor: autor!, cuando: cuando!, mensaje: mensaje!, refs: (refs ?? '').split(', ').filter((r) => r && !r.startsWith('refs/puzel')), padres: (padres ?? '').split(' ').filter(Boolean).length }
  })
}
/** Los archivos de un commit, con su letra. */
export function archivosDe(dir: string, hash: unknown): { ruta: string; letra: Letra }[] {
  if (typeof hash !== 'string' || !/^[a-f0-9]{7,40}$/.test(hash)) throw new GitError(tr('git-cambios.cambios.commit_no_existe'))
  const r = g(dir, ['show', '--no-ext-diff', '--format=', '--name-status', '-z', '--first-parent', '-m', hash], { aunqueFalle: true })
  if (!r.ok) throw new GitError(tr('git-cambios.cambios.commit_no_existe'))
  const xs = r.out.split('\0').filter(Boolean)
  const out: { ruta: string; letra: Letra }[] = []
  for (let i = 0; i < xs.length; i++) {
    const s = xs[i]!
    if (/^[RC]\d*$/.test(s)) (out.push({ ruta: xs[i + 2]!, letra: 'R' }), (i += 2))
    else out.push({ ruta: xs[++i]!, letra: s === 'A' ? 'A' : s === 'D' ? 'D' : 'M' })
  }
  return out
}
