/**
 * Versiones de una app (puntos de regreso): una foto antes y después de cada cambio, para poder volver. Viven en el Git de
 * verdad de la carpeta (si no tiene, se crea), colgadas de una referencia escondida, `refs/puzel/puntos`, con su propia
 * cadena: no aparecen en las ramas de la persona, ni en `git log`, ni en `git status`, y no mueven HEAD ni su índice
 * (se usa un índice aparte, fuera de la carpeta). Los datos de la app (pedidos, cuentas) y las claves nunca entran:
 * volver a una versión cambia el programa, no lo que la gente ya compró. Las fotos y el índice aparte quedan fuera de la
 * app, en .puzel/versiones/<id>.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { abiertaDe, carpetaDe } from './abiertas'
import { sinEnlaces } from './comprobar/codigo'
import { ARBOL_VACIO, correr, esInterno, gitDirDe, GitError, identidad, INTERNOS, revisarConfig, SIN_INTERNOS, type Opciones } from './git'
import { t as tr } from './idioma'

/** quien: «Tú», «Chat», «IA en la terminal», «Afuera»… (vacío en las de antes). archivos: los que cambió esa versión. */
export interface Version { id: string; cuando: string; texto: string; foto: boolean; quien?: string; archivos?: string[] }
export const REF = 'refs/puzel/puntos'
const NO = ['node_modules/', '.venv/', 'venv/', '__pycache__/', '.next/', '.turbo/', '/dist/', '/datos/', '/.puzel/tmp/', '/.puzel/vista/', '.env', '.env.*', '!.env.ejemplo', '!.env.example', '*.db', '*.db-*', '*.sqlite*', '/.git/', '*.log', '*.tsbuildinfo', '**/.git', '**/.git/**', '']
/** Lo de Puzel y de las IA que no es de la app: en el repositorio que crea Puzel no entra. */
const DE_PUZEL = INTERNOS.map((x) => (x.includes('json') ? `/${x}` : `/${x}/`))
const base = (raiz: string, id: string) => join(raiz, '.puzel', 'versiones', id)
const ID = /^[a-f0-9]{40}$/
export const fuera = NO.filter((x) => x && !x.startsWith('!')).map((x) => `:(exclude,glob)${x.startsWith('/') ? x.slice(1).replace(/\/$/, '/**') : x.endsWith('/') ? `**/${x}**` : `**/${x}`}`)

/** git sobre los puntos: con el índice aparte y sin la configuración de la persona. */
function git(raiz: string, id: string, args: string[], entrada?: string, aunqueFalle = false, o: Opciones = {}) {
  try {
    const r = correr(carpetaDe(raiz, id), args, { entrada, aunqueFalle: true, indice: join(base(raiz, id), 'indice'), ...o })
    if (!r.ok && aunqueFalle) return `\u0000FALLO\u0000${r.out}\n${r.err}`
    if (!r.ok) throw new Error(tr('git-cambios.versiones.no_guardar', { error: r.err.slice(0, 200) }))
    return r.out.trim()
  } catch (e) {
    if (e instanceof GitError) throw new Error(e.message)
    throw e
  }
}

/**
 * Un repositorio escondido dentro de la app traería su propia configuración, y git la obedecería (puede ejecutar
 * programas). Se mira antes de cada paso en que git lee la carpeta. Tampoco se siguen enlaces.
 */
export function sinRepos(dir: string) {
  const ver = (d: string, rel: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name.toLowerCase().replace(/[\u200c\u200d\ufeff]/g, '') === '.git' || /^git~\d+$/i.test(e.name)) {
        if (rel) throw new Error(tr('git-cambios.versiones.repo_escondido', { ruta: `${rel}/${e.name}` }))
        continue
      }
      if (e.isDirectory() && !e.isSymbolicLink() && !['node_modules', '.venv', 'venv', '.next'].includes(e.name)) ver(join(d, e.name), rel ? `${rel}/${e.name}` : e.name)
    }
  }
  ver(dir, '')
}

/**
 * La carpeta tiene su Git: si no, se crea con un primer commit «Así empezó» (con el nombre de la persona si lo configuró).
 * Lo de antes (el Git escondido en .puzel/versiones/<id>/git) se trae una sola vez a refs/puzel/puntos.
 */
export function asegurarRepo(raiz: string, id: string, primero = 'Así empezó') {
  const dir = carpetaDe(raiz, id)
  if (!gitDirDe(dir)) {
    sinEnlaces(dir)
    sinRepos(dir)
    const env = { PATH: process.env.PATH, HOME: '/nonexistent', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', LC_ALL: 'C' } as NodeJS.ProcessEnv
    const r = spawnSync('git', ['-c', 'init.defaultBranch=main', 'init', '-q', '--template=', dir], { encoding: 'utf8', env })
    if (r.status !== 0) throw new Error(tr('git-cambios.versiones.no_crear_git', { error: r.stderr.trim().slice(0, 200) }))
    mkdirSync(join(dir, '.git', 'info'), { recursive: true })
    writeFileSync(join(dir, '.git', 'info', 'exclude'), [...NO, ...DE_PUZEL].join('\n'))
    const yo = identidad(dir)
    const quien = { GIT_AUTHOR_NAME: yo?.nombre ?? 'Puzel', GIT_AUTHOR_EMAIL: yo?.correo ?? 'puzel@localhost', GIT_COMMITTER_NAME: yo?.nombre ?? 'Puzel', GIT_COMMITTER_EMAIL: yo?.correo ?? 'puzel@localhost' }
    // lo que no va (datos, claves, paquetes, lo de Puzel) ya está en info/exclude
    correr(dir, ['add', '-A'])
    correr(dir, ['commit', '-q', '--no-verify', '--allow-empty', '-F', '-'], { entrada: primero, env: quien })
  }
  const b = base(raiz, id)
  const viejo = join(b, 'git')
  if (existsSync(viejo) && !existsSync(join(b, 'migrado'))) {
    const g = gitDirDe(dir)!
    revisarConfig(g.gitDir, g.comun)
    const hay = correr(dir, ['rev-parse', '--verify', '-q', REF], { aunqueFalle: true }).ok
    const tiene = spawnSync('git', ['rev-parse', '--verify', '-q', 'HEAD'], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: '/nonexistent', GIT_CONFIG_NOSYSTEM: '1', GIT_DIR: viejo } as NodeJS.ProcessEnv }).status === 0
    if (!hay && tiene) correr(dir, ['-c', 'protocol.file.allow=always', 'fetch', '-q', '--no-tags', '--no-write-fetch-head', viejo, `+HEAD:${REF}`])
    writeFileSync(join(b, 'migrado'), new Date().toISOString())
  }
}

/**
 * Primer guardado de una app copiada desde «Apps ya hechas»: un commit «Copia de dueño/repo» en la rama de la persona, para
 * que el panel de Git parta en 0 cambios. Solo si la rama todavía no tiene nada propio (sin commits, o solo el «Así empezó»
 * vacío que se crea si se abre el panel mientras se copia). Lo de Puzel, los datos y las claves no entran (info/exclude).
 * Devuelve si hizo el commit.
 */
export function guardarCopia(raiz: string, id: string, repo: string): boolean {
  if (abiertaDe(raiz, id)) return false // una carpeta propia de la persona: su Git es suyo
  const dir = carpetaDe(raiz, id)
  if (!existsSync(dir)) return false
  sinEnlaces(dir)
  const mensaje = `Copia de ${repo.replace(/\s+/g, ' ').trim().slice(0, 200)}`
  if (!gitDirDe(dir)) return asegurarRepo(raiz, id, mensaje), true
  const head = correr(dir, ['log', '-1', '--format=%T%x00%P%x00%s', 'HEAD'], { aunqueFalle: true })
  const [arbol, padres, asunto] = head.ok ? head.out.trim().split('\0') : []
  // solo si la rama todavía no tiene nada propio: sin commits, o solo el primero que hizo Puzel
  if (head.ok && arbol !== ARBOL_VACIO && !(!padres && asunto === 'Así empezó')) return false
  sinRepos(dir)
  correr(dir, ['add', '-A'])
  if (head.ok && correr(dir, ['diff', '--cached', '--quiet'], { aunqueFalle: true }).ok) return false
  const yo = identidad(dir)
  const quien = { GIT_AUTHOR_NAME: yo?.nombre ?? 'Puzel', GIT_AUTHOR_EMAIL: yo?.correo ?? 'puzel@localhost', GIT_COMMITTER_NAME: yo?.nombre ?? 'Puzel', GIT_COMMITTER_EMAIL: yo?.correo ?? 'puzel@localhost' }
  correr(dir, ['commit', '-q', '--no-verify', '--allow-empty', '-F', '-'], { entrada: mensaje, env: quien })
  return true
}

/** Todo menos los datos y las claves, aunque la propia app diga que se ignore. */
const anadir = (raiz: string, id: string) => {
  sinRepos(carpetaDe(raiz, id))
  // en una carpeta abierta (sin --force), excluir por nombre algo que su .gitignore ya ignora (p. ej. .claude/) hace que
  // `git add` termine con error aunque agregue lo demás: ahí no se excluyen por nombre y los saca la línea de abajo
  const abierta = !!abiertaDe(raiz, id)
  git(raiz, id, ['add', '-A', ...(abierta ? [] : ['--force']), '--', '.', ...fuera, ...(abierta ? [] : SIN_INTERNOS)])
  // lo de Puzel y de las IA (DE_PUZEL) no entra, tampoco si un punto de antes lo había guardado
  git(raiz, id, ['rm', '--cached', '-r', '-q', '-f', '--ignore-unmatch', '--', ...INTERNOS])
  // los ejemplos de configuración sí van: no traen claves
  for (const f of ['.env.ejemplo', '.env.example']) if (existsSync(join(carpetaDe(raiz, id), f))) git(raiz, id, ['add', '--force', '--', f])
}
const ultimoPunto = (raiz: string, id: string) => {
  const r = git(raiz, id, ['rev-parse', '--verify', '-q', `${REF}^{commit}`], undefined, true)
  return ID.test(r) ? r : null
}

// ── La configuración de las IA (no entra en los puntos) ─────────────────────────────────────────────────────────────
/**
 * Los archivos con los que una IA decide qué puede hacer sola: ganchos y permisos (.claude/), servidores MCP (.mcp.json),
 * la configuración y los complementos de OpenCode. Los puntos de regreso no los guardan (no son de la app), así que volver
 * atrás no los deshace: si una IA dejó ahí un gancho o un servidor nuevo, sigue ahí. Por eso cada punto anota su huella y
 * «Volver a este momento» dice qué cambió desde entonces, sin borrar nada solo.
 */
const CONFIG_IA = INTERNOS.filter((x) => x !== '.puzel')
export interface CambioConfigIA { ruta: string; como: 'nuevo' | 'cambiado' | 'borrado' }
export function huellasConfigIA(dir: string): Record<string, string> {
  const out: Record<string, string> = {}
  let n = 0
  const ver = (rel: string) => {
    if (n++ > 3000) return
    const p = join(dir, rel)
    let st
    try {
      st = lstatSync(p)
    } catch {
      return
    }
    if (st.isSymbolicLink()) out[rel] = 'enlace:' + readlinkSync(p)
    else if (st.isDirectory()) {
      for (const h of readdirSync(p)) if (h !== 'node_modules' && h !== '.git') ver(`${rel}/${h}`)
    } else if (st.isFile()) out[rel] = st.size > 5_000_000 ? `grande:${st.size}:${st.mtimeMs}` : createHash('sha1').update(readFileSync(p)).digest('hex')
  }
  for (const r of CONFIG_IA) ver(r)
  return out
}
export function compararConfigIA(antes: Record<string, string>, ahora: Record<string, string>): CambioConfigIA[] {
  const xs: CambioConfigIA[] = []
  for (const [r, h] of Object.entries(ahora)) if (!(r in antes)) xs.push({ ruta: r, como: 'nuevo' })
    else if (antes[r] !== h) xs.push({ ruta: r, como: 'cambiado' })
  for (const r of Object.keys(antes)) if (!(r in ahora)) xs.push({ ruta: r, como: 'borrado' })
  return xs.sort((a, b) => (a.ruta < b.ruta ? -1 : 1))
}
const archivoConfigIA = (raiz: string, id: string) => join(base(raiz, id), 'config-ia.json')
function leerConfigIA(raiz: string, id: string): Record<string, Record<string, string>> {
  try {
    const x = JSON.parse(readFileSync(archivoConfigIA(raiz, id), 'utf8'))
    return x && typeof x === 'object' && !Array.isArray(x) ? x : {}
  } catch {
    return {}
  }
}
/** La huella del punto se anota la primera vez que se guarda (cómo estaba en ese momento); se guardan las últimas 300. */
function anotarConfigIA(raiz: string, id: string, h: string) {
  const todo = leerConfigIA(raiz, id)
  if (todo[h]) return
  todo[h] = huellasConfigIA(carpetaDe(raiz, id))
  const ks = Object.keys(todo)
  for (const k of ks.slice(0, Math.max(0, ks.length - 300))) delete todo[k]
  writeFileSync(archivoConfigIA(raiz, id), JSON.stringify(todo))
}

/** Guarda cómo está ahora. Si no cambió nada desde la última, devuelve esa. */
export function guardarVersion(raiz: string, id: string, texto: string, fotos?: string, quien = ''): Version {
  sinEnlaces(carpetaDe(raiz, id))
  const b = base(raiz, id)
  mkdirSync(b, { recursive: true })
  asegurarRepo(raiz, id)
  anadir(raiz, id)
  const arbol = git(raiz, id, ['write-tree'])
  const antes = ultimoPunto(raiz, id)
  let h = antes
  if (!antes || git(raiz, id, ['rev-parse', `${antes}^{tree}`]) !== arbol) {
    const msj = `${quien ? `[${quien.replace(/[[\]\s]+/g, ' ').trim().slice(0, 40)}] ` : ''}${texto.replace(/\s+/g, ' ').trim().slice(0, 300) || 'Versión'}`
    h = git(raiz, id, ['commit-tree', arbol, ...(antes ? ['-p', antes] : []), '-F', '-'], msj)
    git(raiz, id, ['update-ref', '-m', 'Puzel', REF, h, antes ?? ''])
  }
  if (h) anotarConfigIA(raiz, id, h)
  for (const t of ['computador', 'celular']) if (fotos && existsSync(join(fotos, `${t}.png`))) copyFileSync(join(fotos, `${t}.png`), join(b, `${h}-${t}.png`))
  return versiones(raiz, id).find((v) => v.id === h)!
}
export function versiones(raiz: string, id: string): Version[] {
  const b = base(raiz, id)
  try {
    if (!gitDirDe(carpetaDe(raiz, id))) return []
  } catch {
    return []
  }
  if (!ultimoPunto(raiz, id)) return []
  // una sola llamada: cada versión con los archivos que cambió
  return git(raiz, id, ['log', '-100', '--no-ext-diff', '--format=%x01%H%x09%cI%x09%s', '--name-only', '-z', REF]).split('\x01').filter(Boolean).map((bloque) => {
    const [cab, ...resto] = bloque.split('\n')
    const [h, cuando, ...t] = cab!.split('\t')
    const sub = t.join(' ').replace(/\0/g, '')
    const q = /^\[([^\]]{1,40})\] (.*)$/.exec(sub)
    const archivos = resto.join('\n').split('\0').map((x) => x.trim()).filter((x) => x && !esInterno(x))
    return { id: h!, cuando: cuando!, texto: (q ? q[2]! : sub).trim(), foto: existsSync(join(b, `${h}-computador.png`)), ...(q ? { quien: q[1] } : {}), archivos }
  })
}

/** Deja la carpeta igual a ese árbol, solo en lo que entra en los puntos (datos, claves y paquetes no se tocan). */
const ponerArbol = (raiz: string, id: string, arbol: string) => git(raiz, id, ['read-tree', '--reset', '-u', sinInternos(raiz, id, arbol)])
/** El mismo árbol sin lo de Puzel ni de las IA: los puntos de antes pudieron guardarlo, y volver no debe pisarlo. */
function sinInternos(raiz: string, id: string, arbol: string): string {
  const indice = join(base(raiz, id), 'indice-filtro')
  try {
    git(raiz, id, ['read-tree', arbol], undefined, false, { indice })
    git(raiz, id, ['rm', '--cached', '-r', '-q', '-f', '--ignore-unmatch', '--', ...INTERNOS], undefined, false, { indice })
    return git(raiz, id, ['write-tree'], undefined, false, { indice })
  } finally {
    rmSync(indice, { force: true })
  }
}

/**
 * «Deshacer solo este cambio»: quita lo que hizo esa versión y deja lo que vino después, de quien sea. Si algo de después
 * tocó los mismos renglones, no se toca nada y se dice en qué archivos. No toca las ramas ni el índice de la persona.
 * `desde`: quita todo lo que pasó entre esa versión y `v`, y no solo lo de `v` (una tarea de equipo/ con varios intentos).
 */
export function deshacerSolo(raiz: string, id: string, v: string, desde = `${v}^`): { ok: true; version: Version } | { ok: false; choques: string[] } {
  const todas = versiones(raiz, id)
  const de = todas.find((x) => x.id === v)
  if (!ID.test(v) || !de || (desde !== `${v}^` && !ID.test(desde))) throw new Error(tr('git-cambios.versiones.version_no_existe'))
  if (todas.at(-1)?.id === v) throw new Error(tr('git-cambios.versiones.es_la_primera'))
  const ahora = guardarVersion(raiz, id, 'Antes de deshacer un cambio')
  const r = git(raiz, id, ['merge-tree', '--write-tree', '--name-only', '--no-messages', `--merge-base=${v}`, ahora.id, desde], undefined, true)
  if (r.startsWith('\u0000FALLO\u0000')) {
    const ls = r.slice('\u0000FALLO\u0000'.length).split('\n')
    if (!ID.test(ls[0] ?? '')) throw new Error(tr('git-cambios.versiones.no_deshacer'))
    const choques = [...new Set(ls.slice(1).map((x) => x.trim()).filter((x) => x && !x.startsWith('\u0000')))]
    return { ok: false, choques: choques.length ? choques : de.archivos ?? [] }
  }
  ponerArbol(raiz, id, r.split('\n')[0]!)
  const version = guardarVersion(raiz, id, `Deshice: ${de.texto}`, undefined, de.quien ? `deshace a ${de.quien}`.slice(0, 40) : '')
  return { ok: true, version }
}
/** ¿Cambió algo respecto de esa versión? */
export const cambio = (raiz: string, id: string, v: string): boolean => {
  if (!ID.test(v)) return true
  sinEnlaces(carpetaDe(raiz, id))
  anadir(raiz, id)
  return git(raiz, id, ['diff', '--no-ext-diff', '--cached', '--name-only', v, '--', '.', ...SIN_INTERNOS]) !== ''
}

/** Los archivos que entraron en esa versión: los demás de la carpeta (datos, claves) no los guarda Git. */
export function archivosDeVersion(raiz: string, id: string, v: string): Set<string> {
  if (!ID.test(v)) throw new Error(tr('git-cambios.versiones.version_no_existe'))
  return new Set(git(raiz, id, ['ls-tree', '-r', '--name-only', '-z', v]).split('\0').filter(Boolean))
}
/** Lo que cambió entre dos versiones guardadas: los archivos, y los renglones. */
export function archivosEntre(raiz: string, id: string, a: string, b: string): string[] {
  if (!ID.test(a) || !ID.test(b)) throw new Error(tr('git-cambios.versiones.version_no_existe'))
  return git(raiz, id, ['diff', '--no-ext-diff', '--no-renames', '--name-only', '-z', a, b]).split('\0').filter((x) => x && !esInterno(x))
}
export function diferenciaEntre(raiz: string, id: string, a: string, b: string): string {
  if (!ID.test(a) || !ID.test(b)) throw new Error(tr('git-cambios.versiones.version_no_existe'))
  return git(raiz, id, ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', a, b, '--', '.', ...SIN_INTERNOS, ':(exclude,glob)**/package-lock.json', ':(exclude,glob)**/*.tsbuildinfo'])
}
/** La IA puede escribir en el Git de la app. Si movió o borró los puntos de Puzel, vuelven a `v`. true: los había movido. */
export function reponerPunto(raiz: string, id: string, v: string): boolean {
  if (!ID.test(v) || ultimoPunto(raiz, id) === v) return false
  git(raiz, id, ['update-ref', '-m', 'Puzel', REF, v])
  return true
}

/** Qué archivos cambiaron desde la versión anterior a la de ahora, y qué renglones son nuevos en uno. */
export function cambiados(raiz: string, id: string): string[] {
  const v = versiones(raiz, id)[1]
  if (!v) return []
  sinEnlaces(carpetaDe(raiz, id))
  anadir(raiz, id)
  return git(raiz, id, ['diff', '--no-ext-diff', '--cached', '--name-only', '-z', v.id]).split('\0').filter((x) => x && !esInterno(x))
}
export function renglonesNuevos(raiz: string, id: string, ruta: string): [desde: number, cuantos: number][] {
  const v = versiones(raiz, id)[1]
  if (!v) return []
  sinEnlaces(carpetaDe(raiz, id))
  anadir(raiz, id)
  return [...git(raiz, id, ['diff', '--no-ext-diff', '--no-textconv', '--cached', '-U0', v.id, '--', `:(literal)${ruta}`]).matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)].map((m): [number, number] => [Number(m[1]), m[2] === undefined ? 1 : Number(m[2])]).filter(([, n]) => n > 0)
}

/**
 * Deja la app como estaba en esa versión (lo de ahora queda guardado). Dice si cambiaron los paquetes y qué archivos de
 * configuración de las IA cambiaron desde ese punto (`configIA`; null si el punto es de antes de anotarlos). Esos no se tocan.
 */
export function volverA(raiz: string, id: string, v: string): { paquetes: boolean; configIA: CambioConfigIA[] | null } {
  if (!ID.test(v) || !versiones(raiz, id).some((x) => x.id === v)) throw new Error(tr('git-cambios.versiones.version_no_existe'))
  const de = versiones(raiz, id).find((x) => x.id === v)!
  const entonces = leerConfigIA(raiz, id)[v]
  const configIA = entonces ? compararConfigIA(entonces, huellasConfigIA(carpetaDe(raiz, id))) : null
  guardarVersion(raiz, id, 'Antes de volver atrás')
  const pj = join(carpetaDe(raiz, id), 'package.json')
  const antes = existsSync(pj) ? readFileSync(pj, 'utf8') : ''
  // el avance y la conversación no vuelven atrás: solo el programa
  const propios = ['taller.json', 'estado.json'].map((f) => join(carpetaDe(raiz, id), '.puzel', f)).filter((f) => existsSync(f)).map((f) => [f, readFileSync(f)] as const)
  ponerArbol(raiz, id, v)
  for (const [f, t] of propios) writeFileSync(f, t)
  const despues = guardarVersion(raiz, id, `Volví a: ${de.texto}`)
  for (const t of ['computador', 'celular']) if (existsSync(join(base(raiz, id), `${v}-${t}.png`)) && !existsSync(join(base(raiz, id), `${despues.id}-${t}.png`))) copyFileSync(join(base(raiz, id), `${v}-${t}.png`), join(base(raiz, id), `${despues.id}-${t}.png`))
  return { paquetes: (existsSync(pj) ? readFileSync(pj, 'utf8') : '') !== antes, configIA }
}
export function fotoDe(raiz: string, id: string, v: string, en = 'computador'): Buffer | null {
  const f = join(base(raiz, id), `${v}-${en}.png`)
  return ID.test(v) && /^(computador|celular)$/.test(en) && existsSync(f) ? readFileSync(f) : null
}
/** Borra lo que Puzel guardó aparte y, si queda la carpeta, sus puntos escondidos (nunca las ramas de la persona). */
export function borrarVersiones(raiz: string, id: string) {
  try {
    if (gitDirDe(carpetaDe(raiz, id))) correr(carpetaDe(raiz, id), ['update-ref', '-d', REF], { aunqueFalle: true })
  } catch {}
  rmSync(base(raiz, id), { recursive: true, force: true })
}
