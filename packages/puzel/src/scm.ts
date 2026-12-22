/**
 * «Control de código fuente» igual al de VS Code (extensions/git): estado en cuatro grupos, diferencias de cada lado
 * con los textos completos, almacenar/quitar/descartar por archivo y por bloque, confirmar (con modificar y «confirmar
 * todo»), ramas, sincronizar, stash, gráfico con carriles, línea de tiempo de un archivo y blame. Contrato con la
 * pantalla: docs/scm/contrato.md (tipos en scm-tipos.ts).
 *
 * Todo con el Git de la persona (cambios.ts → `g`), sin shell, con `--` antes de las rutas y las rutas como
 * `:(literal)…`. Las rutas no salen de la carpeta, las refs se validan y lo de Puzel y de las IA (internos) nunca
 * entra en «todo».
 */
import { isUtf8 } from 'node:buffer'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, sep } from 'node:path'
import * as C from './cambios'
import { ARBOL_VACIO, esInterno, GitError, gitDirDe, SIN_INTERNOS } from './git'
import { t as tr } from './idioma'
import type {
  Borrado,
  ArchivoDeCommit, Bloque, Cambio, Carril, ColorGrafico, DetalleCommit, Diferencia, ElementoLinea, EstadoArchivo, EstadoScm, Grafico, Grupo, Lado, Letra,
  LineaBlame, LineaDeTiempo, NodoGrafico, Rama, RefGrafico, Remoto, Stash,
} from './scm-tipos'

export type * from './scm-tipos'

const g = C.g
const TOPE = 2_000_000
const mal = (clave: string, v?: Record<string, string | number>) => new GitError(tr(clave, v))
const ultimaLinea = (s: string) => s.split('\n').filter(Boolean).pop()?.slice(0, 200) ?? ''

// ───────────────────────────── validación ─────────────────────────────

/** Una ruta relativa de la carpeta: sin `..`, sin `/` al empezar, sin NUL. */
export function rutaSegura(r: unknown): string {
  if (typeof r !== 'string' || !r || r.length > 1000 || r.includes('\0') || /[\r\n]/.test(r) || r.includes('\\') || r.startsWith('/') || /^[A-Za-z]:/.test(r)) throw mal('git-scm.ruta_no_sirve')
  const partes = r.split('/')
  if (partes.some((p) => p === '..' || p === '.' || p === '') || partes.some((p) => p.toLowerCase() === '.git')) throw mal('git-scm.ruta_no_sirve')
  return r
}
const lit = (r: string) => `:(literal)${r}`
const hayHead = (dir: string) => g(dir, ['rev-parse', '--verify', '-q', 'HEAD'], { aunqueFalle: true }).ok
/** Un commit por hash (7–40), que exista. Devuelve el hash completo. */
export function commitValido(dir: string, h: unknown): string {
  if (typeof h !== 'string' || !/^[0-9a-f]{7,40}$/.test(h)) throw mal('git-scm.ref_no_existe')
  const r = g(dir, ['rev-parse', '--verify', '-q', `${h}^{commit}`], { aunqueFalle: true })
  if (!r.ok) throw mal('git-scm.ref_no_existe')
  return r.out.trim()
}
const entero = (x: unknown, def: number, min: number, max: number) => {
  const n = typeof x === 'number' ? x : typeof x === 'string' && /^\d+$/.test(x) ? Number(x) : def
  return Math.min(max, Math.max(min, Number.isFinite(n) ? Math.floor(n) : def))
}
const si = (x: unknown) => x === true || x === '1' || x === 'true'

// ───────────────────────────── estado ─────────────────────────────

const LETRA: Record<EstadoArchivo, Letra> = {
  INDEX_MODIFIED: 'M', MODIFIED: 'M', INDEX_ADDED: 'A', INTENT_TO_ADD: 'A', INDEX_DELETED: 'D', DELETED: 'D', INDEX_RENAMED: 'R', INTENT_TO_RENAME: 'R',
  TYPE_CHANGED: 'T', UNTRACKED: 'U', IGNORED: 'I', INDEX_COPIED: 'C',
  BOTH_DELETED: '!', ADDED_BY_US: '!', DELETED_BY_THEM: '!', ADDED_BY_THEM: '!', DELETED_BY_US: '!', BOTH_ADDED: '!', BOTH_MODIFIED: '!',
}
const CONFLICTO: Record<string, EstadoArchivo> = { DD: 'BOTH_DELETED', AU: 'ADDED_BY_US', UD: 'DELETED_BY_THEM', UA: 'ADDED_BY_THEM', DU: 'DELETED_BY_US', AA: 'BOTH_ADDED', UU: 'BOTH_MODIFIED' }
const DEL_INDICE: Record<string, EstadoArchivo> = { M: 'INDEX_MODIFIED', T: 'INDEX_MODIFIED', A: 'INDEX_ADDED', D: 'INDEX_DELETED', R: 'INDEX_RENAMED', C: 'INDEX_COPIED' }
const DEL_ARBOL: Record<string, EstadoArchivo> = { M: 'MODIFIED', D: 'DELETED', A: 'INTENT_TO_ADD', R: 'INTENT_TO_RENAME', T: 'TYPE_CHANGED' }

/** numstat -z: «+\t-\truta\0» o, con renombres, «+\t-\t\0antes\0ruta\0». */
function numstat(out: string): Map<string, { mas: number | null; menos: number | null }> {
  const m = new Map<string, { mas: number | null; menos: number | null }>()
  const xs = out.split('\0')
  for (let i = 0; i < xs.length; i++) {
    const p = /^(-|\d+)\t(-|\d+)\t(.*)$/s.exec(xs[i]!)
    if (!p) continue
    let ruta = p[3]!
    if (!ruta) (i += 2), (ruta = xs[i] ?? '')
    m.set(ruta, { mas: p[1] === '-' ? null : Number(p[1]), menos: p[2] === '-' ? null : Number(p[2]) })
  }
  return m
}
const contarRenglones = (t: string) => (t ? (t.match(/\n/g)?.length ?? 0) + (t.endsWith('\n') ? 0 : 1) : 0)

function remotosDe(dir: string): Remoto[] {
  const rs = new Map<string, Remoto>()
  for (const l of g(dir, ['remote', '-v']).out.split('\n')) {
    const m = /^(\S+)\t(\S+) \((fetch|push)\)$/.exec(l)
    if (!m) continue
    const r = rs.get(m[1]!) ?? { nombre: m[1]!, url: '' }
    if (m[3] === 'fetch') r.url = C.sinClave(m[2]!)
    else if (C.sinClave(m[2]!) !== r.url) r.urlSubir = C.sinClave(m[2]!)
    rs.set(m[1]!, r)
  }
  for (const r of rs.values()) if (r.urlSubir === r.url) delete r.urlSubir
  return [...rs.values()]
}
const operacionDe = (gitDir: string): EstadoScm['operacion'] =>
  existsSync(join(gitDir, 'MERGE_HEAD')) ? 'fusion' : existsSync(join(gitDir, 'rebase-merge')) || existsSync(join(gitDir, 'rebase-apply')) ? 'rebase' : existsSync(join(gitDir, 'CHERRY_PICK_HEAD')) ? 'cherry-pick' : existsSync(join(gitDir, 'REVERT_HEAD')) ? 'revert' : null
const VACIO: EstadoScm = { repo: false, rama: null, head: null, upstream: null, adelante: 0, atras: 0, sinSubir: 0, remotos: [], grupos: { merge: [], indice: [], arbol: [], sinSeguir: [] }, conteo: 0, internos: 0, stashes: 0, operacion: null, mensajeSugerido: '', ultimoMensaje: '' }

export function estadoScm(dir: string): EstadoScm {
  const gd = gitDirDe(dir)
  if (!gd) return structuredClone(VACIO)
  const partes = g(dir, ['--no-optional-locks', 'status', '--porcelain=v2', '--branch', '-z', '--untracked-files=all', '--ignore-submodules=all']).out.split('\0')
  let rama: string | null = null
  let upstreamNombre: string | null = null
  let adelante = 0
  let atras = 0
  const grupos: Record<Grupo, Cambio[]> = { merge: [], indice: [], arbol: [], sinSeguir: [] }
  const poner = (grupo: Grupo, ruta: string, estado: EstadoArchivo, antes?: string) =>
    grupos[grupo].push({ ruta, ...(antes ? { antes } : {}), grupo, letra: LETRA[estado], estado, interno: esInterno(ruta), secreto: C.esSecreto(ruta), mas: null, menos: null, binario: false })
  for (let i = 0; i < partes.length; i++) {
    const l = partes[i]!
    if (!l) continue
    if (l.startsWith('# branch.head ')) rama = l.slice(14) === '(detached)' ? null : l.slice(14)
    else if (l.startsWith('# branch.upstream ')) upstreamNombre = l.slice(18)
    else if (l.startsWith('# branch.ab ')) [adelante, atras] = (/\+(\d+) -(\d+)/.exec(l) ?? ['', '0', '0']).slice(1).map(Number) as [number, number]
    else if (l.startsWith('? ')) poner('sinSeguir', l.slice(2), 'UNTRACKED')
    else if (l.startsWith('u ')) {
      const c = l.split(' ')
      poner('merge', c.slice(10).join(' '), CONFLICTO[c[1]!] ?? 'BOTH_MODIFIED')
    } else if (/^[12] /.test(l)) {
      const c = l.split(' ')
      const [x, y] = [c[1]![0]!, c[1]![1]!]
      const ruta = c.slice(l[0] === '1' ? 8 : 9).join(' ')
      const antes = l[0] === '2' ? partes[++i] : undefined
      if (x !== '.') poner('indice', ruta, DEL_INDICE[x] ?? 'INDEX_MODIFIED', antes)
      if (y !== '.') poner('arbol', ruta, DEL_ARBOL[y] ?? 'MODIFIED', x === '.' ? antes : undefined)
    }
  }
  const head = hayHead(dir)
  // los + y − de cada lado, como el numstat de git
  const ni = numstat(g(dir, ['diff', '--cached', '--numstat', '-z', '-M', '--no-ext-diff', '--no-textconv', head ? 'HEAD' : ARBOL_VACIO, '--']).out)
  const na = numstat(g(dir, ['diff', '--numstat', '-z', '--no-ext-diff', '--no-textconv', '--']).out)
  for (const [k, n] of [['indice', ni], ['arbol', na]] as const)
    for (const c of grupos[k]) {
      const x = n.get(c.ruta)
      if (x) Object.assign(c, x, { binario: x.mas === null })
    }
  let contados = 0
  for (const c of grupos.sinSeguir) {
    if (contados++ > 300) break
    try {
      const f = join(dir, c.ruta)
      const st = lstatSync(f)
      if (!st.isFile() || st.size > 1_000_000) continue
      const b = readFileSync(f)
      if (b.includes(0)) Object.assign(c, { binario: true })
      else Object.assign(c, { mas: contarRenglones(b.toString('utf8')), menos: 0 })
    } catch {}
  }
  for (const k of Object.keys(grupos) as Grupo[]) grupos[k].sort((a, b) => (a.ruta < b.ruta ? -1 : a.ruta > b.ruta ? 1 : 0))
  const remotos = remotosDe(dir)
  const upstream = upstreamNombre ? (() => {
    const r = remotos.map((x) => x.nombre).filter((n) => upstreamNombre!.startsWith(`${n}/`)).sort((a, b) => b.length - a.length)[0]
    return r ? { remoto: r, rama: upstreamNombre!.slice(r.length + 1), nombre: upstreamNombre! } : { remoto: '', rama: upstreamNombre!, nombre: upstreamNombre! }
  })() : null
  let cabeza: EstadoScm['head'] = null
  let ultimoMensaje = ''
  if (head) {
    const [hash, corto, asunto, ...cuerpo] = g(dir, ['log', '-1', '--format=%H%x00%h%x00%s%x00%B', 'HEAD']).out.split('\0')
    cabeza = { hash: hash!, corto: corto!, asunto: asunto! }
    ultimoMensaje = cuerpo.join('\0').trim()
  }
  const sinSubir = !head ? 0 : upstream ? adelante : Number(g(dir, ['rev-list', '--count', 'HEAD', ...(remotos.length ? ['--not', '--remotes'] : [])]).out) || 0
  const stashes = g(dir, ['rev-list', '--walk-reflogs', '--count', 'refs/stash'], { aunqueFalle: true })
  const operacion = operacionDe(gd.gitDir)
  let mensajeSugerido = ''
  for (const f of ['MERGE_MSG', 'SQUASH_MSG']) {
    const p = join(gd.gitDir, f)
    if (!mensajeSugerido && existsSync(p) && lstatSync(p).isFile()) mensajeSugerido = readFileSync(p, 'utf8').split('\n').filter((l) => !l.startsWith('#')).join('\n').trim().slice(0, 5000)
  }
  const todos = Object.values(grupos).flat()
  return {
    repo: true, rama, head: cabeza, upstream, adelante, atras, sinSubir, remotos, grupos,
    conteo: todos.filter((c) => !c.interno).length, internos: todos.filter((c) => c.interno).length,
    stashes: stashes.ok ? Number(stashes.out) || 0 : 0, operacion, mensajeSugerido, ultimoMensaje,
  }
}

// ───────────────────────────── textos de cada lado ─────────────────────────────

/** Lee un archivo de la carpeta como texto, sin seguir enlaces ni salir de ella. null si no está. */
function leerCarpeta(dir: string, ruta: string): Buffer | null {
  const f = join(dir, ruta)
  let st
  try {
    st = lstatSync(f)
  } catch {
    return null
  }
  const rel = relative(realpathSync(dir), join(realpathSync(join(f, '..')), ruta.split('/').pop()!))
  if (st.isSymbolicLink() || !st.isFile() || rel.startsWith('..') || rel.split(sep).includes('..')) throw mal('git-cambios.cambios.archivo_no_mostrable')
  if (st.size > TOPE) throw mal('git-scm.muy_grande')
  return readFileSync(f)
}
/** Un objeto de git como Buffer (null si no está). */
function objeto(dir: string, spec: string): Buffer | null {
  const s = g(dir, ['cat-file', '-s', spec], { aunqueFalle: true })
  if (!s.ok) return null
  if (Number(s.out) > TOPE) throw mal('git-scm.muy_grande')
  return g(dir, ['cat-file', 'blob', spec], { bytes: true }).bytes ?? Buffer.alloc(0)
}
interface Textos { original: Buffer | null; modificado: Buffer | null }
const texto = (b: Buffer | null) => (b ? b.toString('utf8') : '')
const esBinario = (b: Buffer | null) => !!b && (b.includes(0) || !isUtf8(b))
/** Ruta en el índice (etapa 0) y su modo. */
function enIndice(dir: string, ruta: string): { modo: string; hash: string } | null {
  const l = g(dir, ['ls-files', '-s', '-z', '--', lit(ruta)]).out.split('\0').find((x) => x.endsWith(`\t${ruta}`) && / 0\t/.test(x))
  if (!l) return null
  const [modo, hash] = l.split(/\s/)
  return { modo: modo!, hash: hash! }
}
function textosDe(dir: string, ruta: string, lado: Lado, antes?: string): Textos & { base?: Buffer | null; entrante?: Buffer | null } {
  const h = hayHead(dir)
  const deHead = (r: string) => (h ? objeto(dir, `HEAD:${r}`) : null)
  const deIndice = () => (enIndice(dir, ruta) ? objeto(dir, `:0:${ruta}`) : null)
  if (lado === 'indice') return { original: deHead(antes ?? ruta), modificado: deIndice() }
  if (lado === 'arbol') return { original: enIndice(dir, ruta) ? deIndice() : null, modificado: leerCarpeta(dir, ruta) }
  if (lado === 'todo') return { original: deHead(antes ?? ruta), modificado: leerCarpeta(dir, ruta) }
  return { original: objeto(dir, `:2:${ruta}`), modificado: leerCarpeta(dir, ruta), base: objeto(dir, `:1:${ruta}`), entrante: objeto(dir, `:3:${ruta}`) }
}

// ───────────────────────────── bloques ─────────────────────────────

const renglones = (t: string) => t.match(/[^\n]*\n|[^\n]+$/g) ?? []
/** Los bloques (hunks) de git entre dos textos, en renglones 1-based con fin exclusivo. */
export function bloquesDe(a: string, b: string): { bloques: Bloque[]; mas: number; menos: number } {
  if (a === b) return { bloques: [], mas: 0, menos: 0 }
  const t = mkdtempSync(join(tmpdir(), 'puzel-dif-'))
  try {
    writeFileSync(join(t, 'a'), a)
    writeFileSync(join(t, 'b'), b)
    // fuera de todo repositorio y sin la configuración de nadie: solo compara dos archivos nuestros
    const r = spawnSync('git', ['-c', 'core.attributesFile=/dev/null', 'diff', '--no-index', '--no-color', '--no-ext-diff', '--no-textconv', '-U0', '--', 'a', 'b'], { cwd: t, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { PATH: process.env.PATH, HOME: '/nonexistent', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', LC_ALL: 'C' } as NodeJS.ProcessEnv }).stdout ?? ''
    const bloques: Bloque[] = []
    let mas = 0
    let menos = 0
    for (const m of r.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
      const [s, c, u, d] = [Number(m[1]), m[2] === undefined ? 1 : Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])]
      bloques.push({ antesDesde: c ? s : s + 1, antesHasta: c ? s + c : s + 1, despuesDesde: d ? u : u + 1, despuesHasta: d ? u + d : u + 1 })
      mas += d
      menos += c
    }
    return { bloques, mas, menos }
  } finally {
    rmSync(t, { recursive: true, force: true })
  }
}
/** Lleva al texto `a` los bloques elegidos de `b` (lo demás queda como en `a`). */
export function aplicarBloques(a: string, b: string, bloques: Bloque[]): string {
  const A = renglones(a)
  const B = renglones(b)
  const xs = [...bloques].sort((x, y) => x.antesDesde - y.antesDesde)
  const out: string[] = []
  let i = 0
  for (const k of xs) {
    const ok = [k.antesDesde, k.antesHasta, k.despuesDesde, k.despuesHasta].every((n) => Number.isInteger(n) && n >= 1) &&
      k.antesDesde <= k.antesHasta && k.antesHasta <= A.length + 1 && k.despuesDesde <= k.despuesHasta && k.despuesHasta <= B.length + 1 && k.antesDesde - 1 >= i
    if (!ok) throw mal('git-scm.bloque_no_sirve')
    out.push(...A.slice(i, k.antesDesde - 1), ...B.slice(k.despuesDesde - 1, k.despuesHasta - 1))
    i = k.antesHasta - 1
  }
  out.push(...A.slice(i))
  return out.join('')
}
/** Deshace en `b` los bloques elegidos (esos renglones vuelven a como están en `a`). */
export const revertirBloques = (a: string, b: string, bloques: Bloque[]) =>
  aplicarBloques(b, a, bloques.map((k) => ({ antesDesde: k.despuesDesde, antesHasta: k.despuesHasta, despuesDesde: k.antesDesde, despuesHasta: k.antesHasta })))
const huellaDe = (a: string, b: string) => createHash('sha1').update(a).update('\0').update(b).digest('hex')
function bloquesPedidos(x: unknown): Bloque[] {
  if (!Array.isArray(x) || !x.length || x.length > 5000) throw mal('git-scm.bloque_no_sirve')
  return x.map((k) => {
    const o = k as Record<string, unknown>
    const b = { antesDesde: Number(o?.antesDesde), antesHasta: Number(o?.antesHasta), despuesDesde: Number(o?.despuesDesde), despuesHasta: Number(o?.despuesHasta) }
    if (!Object.values(b).every((n) => Number.isInteger(n) && n >= 1 && n < 10_000_000)) throw mal('git-scm.bloque_no_sirve')
    return b
  })
}

// ───────────────────────────── diferencias ─────────────────────────────

const nombreDe = (r: string) => r.split('/').pop()!
function armar(ruta: string, rutaOriginal: string, lado: Diferencia['lado'], letra: Letra | null, t: Textos, titulos: [string, string], extra: Partial<Diferencia> = {}): Diferencia {
  const binario = esBinario(t.original) || esBinario(t.modificado)
  const [o, m] = binario ? ['', ''] : [texto(t.original), texto(t.modificado)]
  const { bloques, mas, menos } = binario ? { bloques: [], mas: 0, menos: 0 } : bloquesDe(o, m)
  const titulo = t.original === null && t.modificado !== null ? titulos[1] : t.modificado === null && t.original !== null ? titulos[0] : `${titulos[0]} ↔ ${titulos[1]}`
  return { ruta, rutaOriginal, lado, letra, original: o, modificado: m, titulo, tituloOriginal: titulos[0], tituloModificado: titulos[1], existeOriginal: t.original !== null, existeModificado: t.modificado !== null, binario, grande: false, mas, menos, bloques, huella: huellaDe(o, m), ...extra }
}
const enGrande = (ruta: string, lado: Diferencia['lado'], letra: Letra | null): Diferencia => ({ ruta, rutaOriginal: ruta, lado, letra, original: '', modificado: '', titulo: nombreDe(ruta), tituloOriginal: nombreDe(ruta), tituloModificado: nombreDe(ruta), existeOriginal: true, existeModificado: true, binario: false, grande: true, mas: 0, menos: 0, bloques: [], huella: '' })
const grandeOno = <T>(f: () => T, si: () => T): T => {
  try {
    return f()
  } catch (e) {
    if (e instanceof GitError && e.message === tr('git-scm.muy_grande')) return si()
    throw e
  }
}

/** Diferencia de un archivo en un lado (HEAD↔índice, índice↔carpeta, HEAD↔carpeta, o el conflicto). */
export function diferencia(dir: string, x: { ruta?: unknown; lado?: unknown }): Diferencia {
  const ruta = rutaSegura(x.ruta)
  const lado = x.lado ?? 'arbol'
  if (lado !== 'indice' && lado !== 'arbol' && lado !== 'todo' && lado !== 'merge') throw mal('git-scm.lado_no_sirve')
  const e = estadoScm(dir)
  if (!e.repo) throw mal('git-cambios.cambios.sin_git')
  const grupo: Grupo[] = lado === 'indice' ? ['indice'] : lado === 'merge' ? ['merge'] : ['arbol', 'sinSeguir', 'merge']
  const c = grupo.flatMap((k) => e.grupos[k]).find((y) => y.ruta === ruta) ?? (lado === 'todo' ? e.grupos.indice.find((y) => y.ruta === ruta) : undefined)
  const antes = c?.antes
  const n = nombreDe(ruta)
  return grandeOno(() => {
    const t = textosDe(dir, ruta, lado, antes)
    const T: Record<Lado, [string, string]> = {
      indice: [tr('git-scm.titulo.head', { nombre: nombreDe(antes ?? ruta) }), tr('git-scm.titulo.indice', { nombre: n })],
      arbol: [tr('git-scm.titulo.indice', { nombre: n }), tr('git-scm.titulo.arbol', { nombre: n })],
      todo: [tr('git-scm.titulo.head', { nombre: nombreDe(antes ?? ruta) }), tr('git-scm.titulo.arbol', { nombre: n })],
      merge: [tr('git-scm.titulo.actual', { nombre: n }), tr('git-scm.titulo.arbol', { nombre: n })],
    }
    if (lado === 'arbol' && t.original === null && hayHead(dir) && c?.estado !== 'UNTRACKED') t.original = objeto(dir, `HEAD:${ruta}`)
    const extra: Partial<Diferencia> = lado === 'merge' ? { base: esBinario(t.base ?? null) ? '' : texto(t.base ?? null), entrante: esBinario(t.entrante ?? null) ? '' : texto(t.entrante ?? null) } : {}
    return armar(ruta, antes ?? ruta, lado, c?.letra ?? null, t, T[lado], extra)
  }, () => enGrande(ruta, lado, c?.letra ?? null))
}

/** El primer padre de un commit (o null si es el primero). */
const padreDe = (dir: string, h: string): string | null => {
  const p = g(dir, ['rev-parse', '--verify', '-q', `${h}^1`], { aunqueFalle: true })
  return p.ok ? p.out.trim() : null
}
const corto = (h: string) => h.slice(0, 7)

/** Archivos que cambian entre dos árboles (con renombres), con + y −. */
function archivosEntre(dir: string, desde: string | null, hasta: string): ArchivoDeCommit[] {
  const a = desde ?? ARBOL_VACIO
  const xs = g(dir, ['diff', '--no-ext-diff', '--no-textconv', '-M', '--name-status', '-z', a, hasta, '--']).out.split('\0').filter(Boolean)
  const n = numstat(g(dir, ['diff', '--no-ext-diff', '--no-textconv', '-M', '--numstat', '-z', a, hasta, '--']).out)
  const out: ArchivoDeCommit[] = []
  for (let i = 0; i < xs.length; i++) {
    const s = xs[i]!
    const est = n.get(xs[i + (/^[RC]/.test(s) ? 2 : 1)] ?? '') ?? { mas: null, menos: null }
    if (/^[RC]\d*$/.test(s)) out.push({ ruta: xs[i + 2]!, antes: xs[i + 1]!, letra: s[0] === 'R' ? 'R' : 'C', ...est }), (i += 2)
    else out.push({ ruta: xs[++i]!, letra: s === 'A' ? 'A' : s === 'D' ? 'D' : s === 'T' ? 'T' : 'M', ...est })
  }
  return out
}

/** Diferencia de un archivo en un commit (padre ↔ commit), entre dos commits, en un punto o en un stash. */
export function diferenciaDe(dir: string, x: Record<string, unknown>, puntos?: () => { id: string; texto: string; cuando: string }[]): Diferencia {
  const ruta = rutaSegura(x.ruta)
  const n = nombreDe(ruta)
  if (x.commit !== undefined || x.hasta !== undefined) {
    const hasta = commitValido(dir, x.hasta ?? x.commit)
    const desde = x.desde !== undefined ? commitValido(dir, x.desde) : x.padre !== undefined ? commitValido(dir, x.padre) : padreDe(dir, hasta)
    const a = archivosEntre(dir, desde, hasta).find((y) => y.ruta === ruta)
    const antes = a?.antes ?? ruta
    const lado = x.commit !== undefined && x.desde === undefined ? 'commit' : 'comparar'
    return grandeOno(() => armar(ruta, antes, lado, a?.letra ?? null, { original: desde ? objeto(dir, `${desde}:${antes}`) : null, modificado: objeto(dir, `${hasta}:${ruta}`) },
      [tr('git-scm.titulo.ref', { nombre: nombreDe(antes), ref: desde ? (lado === 'commit' && x.padre === undefined ? `${corto(hasta)}^` : corto(desde)) : tr('git-scm.titulo.vacio') }), tr('git-scm.titulo.ref', { nombre: n, ref: corto(hasta) })]), () => enGrande(ruta, lado, null))
  }
  if (x.punto !== undefined) {
    if (esInterno(ruta)) throw mal('git-cambios.versiones.version_no_existe')
    const lista = puntos?.() ?? []
    const i = lista.findIndex((p) => p.id === x.punto)
    if (typeof x.punto !== 'string' || !/^[0-9a-f]{40}$/.test(x.punto) || i < 0) throw mal('git-cambios.versiones.version_no_existe')
    const p = lista[i]!
    const cuando = (s: string) => s.slice(0, 16).replace('T', ' ')
    if (si(x.contraCarpeta)) return grandeOno(() => armar(ruta, ruta, 'punto', null, { original: objeto(dir, `${p.id}:${ruta}`), modificado: leerCarpeta(dir, ruta) }, [tr('git-scm.titulo.ref', { nombre: n, ref: cuando(p.cuando) }), tr('git-scm.titulo.arbol', { nombre: n })]), () => enGrande(ruta, 'punto', null))
    const anterior = padreDe(dir, p.id)
    return grandeOno(() => armar(ruta, ruta, 'punto', null, { original: anterior ? objeto(dir, `${anterior}:${ruta}`) : null, modificado: objeto(dir, `${p.id}:${ruta}`) },
      [tr('git-scm.titulo.ref', { nombre: n, ref: anterior ? (lista[i + 1] ? cuando(lista[i + 1]!.cuando) : corto(anterior)) : tr('git-scm.titulo.vacio') }), tr('git-scm.titulo.ref', { nombre: n, ref: cuando(p.cuando) })]), () => enGrande(ruta, 'punto', null))
  }
  if (x.stash !== undefined) {
    const s = stashValido(dir, x.stash)
    const nuevo = objeto(dir, `${s.hash}^3:${ruta}`)
    const t: Textos = nuevo ? { original: null, modificado: nuevo } : { original: objeto(dir, `${s.hash}^1:${ruta}`), modificado: objeto(dir, `${s.hash}:${ruta}`) }
    return grandeOno(() => armar(ruta, ruta, 'stash', null, t, [tr('git-scm.titulo.ref', { nombre: n, ref: `${s.ref}^` }), tr('git-scm.titulo.ref', { nombre: n, ref: s.ref })]), () => enGrande(ruta, 'stash', null))
  }
  return diferencia(dir, x)
}
/** Cómo está el archivo en HEAD o en el índice (para el margen «Quick Diff»). null si no está o es binario. */
export function original(dir: string, x: { ruta?: unknown; de?: unknown }): { texto: string | null } {
  const ruta = rutaSegura(x.ruta)
  if (!gitDirDe(dir)) return { texto: null }
  try {
    const b = x.de === 'indice' ? (enIndice(dir, ruta) ? objeto(dir, `:0:${ruta}`) : null) : hayHead(dir) ? objeto(dir, `HEAD:${ruta}`) : null
    return { texto: b && !esBinario(b) ? b.toString('utf8') : null }
  } catch {
    return { texto: null }
  }
}

// ───────────────────────────── almacenar, quitar, descartar ─────────────────────────────

const lista = (xs: { ruta: string; antes?: string }[]) => xs.flatMap((a) => (a.antes ? [a.antes, a.ruta] : [a.ruta])).map(lit).join('\0')
function elegidos(e: EstadoScm, rutas: unknown, de: Grupo[]): Cambio[] {
  const xs = Array.isArray(rutas) ? rutas : [rutas]
  if (!xs.length || xs.length > 5000) throw mal('git-cambios.cambios.elige_archivo')
  const todos = de.flatMap((k) => e.grupos[k])
  return [...new Map(xs.map((r) => {
    const ruta = rutaSegura(r)
    const c = todos.find((y) => y.ruta === ruta)
    if (!c) throw mal('git-cambios.cambios.archivo_no_en_lista')
    return [ruta, c] as const
  })).values()]
}
const deLaApp = (xs: Cambio[]) => xs.filter((c) => !c.interno && !c.secreto)
const conGit = (dir: string) => {
  const e = estadoScm(dir)
  if (!e.repo) throw mal('git-cambios.cambios.sin_git')
  return e
}

/** «Almacenar cambios provisionalmente». Sin rutas: todo menos internos y secretos. */
export function almacenar(dir: string, x: { rutas?: unknown }): EstadoScm {
  const e = conGit(dir)
  const xs = x.rutas === undefined ? deLaApp([...e.grupos.arbol, ...e.grupos.sinSeguir, ...e.grupos.merge]) : elegidos(e, x.rutas, ['arbol', 'sinSeguir', 'merge'])
  const s = xs.find((a) => a.secreto)
  if (s) throw mal('git-cambios.cambios.tiene_datos_claves', { ruta: s.ruta })
  if (xs.length) g(dir, ['add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'], { entrada: lista(xs.map((c) => ({ ruta: c.ruta }))) })
  return estadoScm(dir)
}
/** «Quitar cambios almacenados provisionalmente». La carpeta no cambia. */
export function quitar(dir: string, x: { rutas?: unknown }): EstadoScm {
  const e = conGit(dir)
  const xs = x.rutas === undefined ? e.grupos.indice : elegidos(e, x.rutas, ['indice'])
  if (!xs.length) return e
  g(dir, hayHead(dir) ? ['restore', '--staged', '--pathspec-from-file=-', '--pathspec-file-nul'] : ['rm', '--cached', '-r', '-q', '--pathspec-from-file=-', '--pathspec-file-nul'], { entrada: lista(xs) })
  return estadoScm(dir)
}
/** Escribe en la carpeta, sin seguir enlaces ni salir de ella. */
function escribirCarpeta(dir: string, ruta: string, t: string) {
  const f = join(dir, ruta)
  const st = lstatSync(f)
  const rel = relative(realpathSync(dir), join(realpathSync(join(f, '..')), nombreDe(ruta)))
  if (!st.isFile() || st.isSymbolicLink() || rel.startsWith('..') || rel.split(sep).includes('..')) throw mal('git-cambios.cambios.archivo_no_mostrable')
  writeFileSync(f, t)
}
/** Borra un archivo nuevo de la carpeta (sin seguir enlaces ni salir de ella). */
function borrarDeLaCarpeta(dir: string, ruta: string) {
  const f = join(dir, ruta)
  let st
  try {
    st = lstatSync(f)
  } catch {
    return
  }
  const rel = relative(realpathSync(dir), join(realpathSync(join(f, '..')), nombreDe(ruta)))
  if (rel.startsWith('..') || rel.split(sep).includes('..')) return
  if (st.isFile() || st.isSymbolicLink()) rmSync(f, { force: true })
}
/** «Descartar cambios»: la carpeta vuelve a como está en el índice; los nuevos se borran. Sin rutas: todo menos internos y secretos. */
export function descartar(dir: string, x: { rutas?: unknown }): EstadoScm {
  const e = conGit(dir)
  const xs = x.rutas === undefined ? deLaApp([...e.grupos.arbol, ...e.grupos.sinSeguir]) : elegidos(e, x.rutas, ['arbol', 'sinSeguir'])
  const nuevos = xs.filter((a) => a.estado === 'UNTRACKED')
  const seguidos = xs.filter((a) => a.estado !== 'UNTRACKED')
  if (seguidos.length) g(dir, ['restore', '--worktree', '--pathspec-from-file=-', '--pathspec-file-nul'], { entrada: lista(seguidos.map((c) => ({ ruta: c.ruta }))) })
  for (const a of nuevos) borrarDeLaCarpeta(dir, a.ruta)
  return estadoScm(dir)
}

function paraBloques(dir: string, x: { ruta?: unknown; bloques?: unknown; huella?: unknown }, lado: 'indice' | 'arbol') {
  const ruta = rutaSegura(x.ruta)
  const bloques = bloquesPedidos(x.bloques)
  const e = conGit(dir)
  if (e.grupos.merge.some((c) => c.ruta === ruta)) throw mal('git-scm.conflicto_bloque')
  const c = e.grupos[lado].find((y) => y.ruta === ruta) ?? (lado === 'arbol' ? e.grupos.sinSeguir.find((y) => y.ruta === ruta) : undefined)
  if (!c) throw mal('git-cambios.cambios.archivo_no_en_lista')
  const t = textosDe(dir, ruta, lado, c.antes)
  if (lado === 'arbol' && t.original === null && c.estado !== 'UNTRACKED') throw mal('git-scm.no_en_indice')
  if (esBinario(t.original) || esBinario(t.modificado)) throw mal('git-scm.no_texto')
  const [a, b] = [texto(t.original), texto(t.modificado)]
  if (typeof x.huella === 'string' && x.huella && x.huella !== huellaDe(a, b)) throw mal('git-scm.archivo_cambio')
  return { ruta, bloques, a, b, c }
}
/** Pone un texto en el índice para esa ruta (hash-object + update-index, como stageSelectedRanges de VS Code). */
function alIndice(dir: string, ruta: string, t: string) {
  const ya = enIndice(dir, ruta)
  let modo = ya?.modo ?? '100644'
  if (!ya) {
    try {
      if (statSync(join(dir, ruta)).mode & 0o111) modo = '100755'
    } catch {}
  }
  const h = g(dir, ['hash-object', '-w', '--stdin', `--path=${ruta}`], { entrada: t }).out.trim()
  if (!/^[0-9a-f]{40,64}$/.test(h)) throw mal('git-scm.bloque_no_sirve')
  g(dir, ['update-index', '--add', '--cacheinfo', `${modo},${h},${ruta}`])
}
/** Almacena solo esos bloques del lado «Cambios» (índice ↔ carpeta). */
export function almacenarBloque(dir: string, x: { ruta?: unknown; bloques?: unknown; huella?: unknown }): EstadoScm {
  const { ruta, bloques, a, b, c } = paraBloques(dir, x, 'arbol')
  if (c.secreto) throw mal('git-cambios.cambios.tiene_datos_claves', { ruta })
  alIndice(dir, ruta, aplicarBloques(a, b, bloques))
  return estadoScm(dir)
}
/** Saca del índice esos bloques (HEAD ↔ índice). La carpeta no cambia. */
export function quitarBloque(dir: string, x: { ruta?: unknown; bloques?: unknown; huella?: unknown }): EstadoScm {
  const { ruta, bloques, a, b } = paraBloques(dir, x, 'indice')
  if (!enIndice(dir, ruta)) throw mal('git-scm.no_en_indice')
  alIndice(dir, ruta, revertirBloques(a, b, bloques))
  return estadoScm(dir)
}
/** «Revertir bloque»: esos renglones de la carpeta vuelven a como están en el índice. */
export function descartarBloque(dir: string, x: { ruta?: unknown; bloques?: unknown; huella?: unknown }): EstadoScm {
  const { ruta, bloques, a, b } = paraBloques(dir, x, 'arbol')
  escribirCarpeta(dir, ruta, revertirBloques(a, b, bloques))
  return estadoScm(dir)
}

// ───────────────────────────── confirmar ─────────────────────────────

/** ¿Ese commit ya está en algún remoto? */
const subido = (dir: string, h = 'HEAD') => g(dir, ['for-each-ref', '--count=1', '--format=%(refname)', `--contains=${h}`, 'refs/remotes'], { aunqueFalle: true }).out.trim() !== ''

/** «Confirmar». Sin nada almacenado (o `todo`): almacena todo lo de la app y confirma (smart commit). */
export function confirmar(dir: string, x: { mensaje?: unknown; enmendar?: unknown; todo?: unknown; vacio?: unknown; forzar?: unknown }): EstadoScm {
  const mensaje = typeof x.mensaje === 'string' ? x.mensaje.replace(/\r/g, '').trim().slice(0, 20_000) : ''
  const enmendar = x.enmendar === true
  const e = conGit(dir)
  if (!mensaje && !enmendar) throw mal('git-cambios.cambios.escribe_mensaje')
  if (e.grupos.merge.length) throw mal('git-cambios.cambios.hay_choques')
  if (enmendar && !e.head) throw mal('git-scm.sin_head')
  if (enmendar && x.forzar !== true && subido(dir)) throw mal('git-scm.ya_subido')
  const s = e.grupos.indice.find((a) => a.secreto)
  if (s) throw mal('git-cambios.cambios.tiene_claves_preparados', { ruta: s.ruta })
  if (x.todo === true || !e.grupos.indice.length) {
    const todos = deLaApp([...e.grupos.arbol, ...e.grupos.sinSeguir])
    if (todos.length) g(dir, ['add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'], { entrada: lista(todos.map((c) => ({ ruta: c.ruta }))) })
    else if (!e.grupos.indice.length && !enmendar && x.vacio !== true) throw mal('git-cambios.cambios.sin_cambios_guardar')
  }
  const r = g(dir, ['commit', '-q', '--no-verify', '--no-gpg-sign', '--cleanup=whitespace', ...(enmendar ? ['--amend'] : []), ...(x.vacio === true || enmendar ? ['--allow-empty'] : []), ...(mensaje ? ['-F', '-'] : ['--no-edit'])], { entrada: mensaje || undefined, env: C.quien(dir), aunqueFalle: true })
  if (!r.ok) throw mal('git-cambios.cambios.git_no_pudo', { error: ultimaLinea(r.err || r.out) })
  return estadoScm(dir)
}
/** «Deshacer última confirmación»: sus cambios quedan almacenados. */
export function deshacerConfirmacion(dir: string, x: { forzar?: unknown } = {}): EstadoScm {
  const e = conGit(dir)
  if (!e.head) throw mal('git-cambios.cambios.sin_commit_anterior')
  if (e.operacion) throw mal('git-cambios.cambios.a_medias')
  if (x.forzar !== true && subido(dir)) throw mal('git-cambios.cambios.commit_ya_en_github')
  if (padreDe(dir, 'HEAD')) g(dir, ['reset', '--soft', '-q', 'HEAD~1'])
  else g(dir, ['update-ref', '-d', 'HEAD'])
  return estadoScm(dir)
}

// ───────────────────────────── ramas ─────────────────────────────

export function ramas(dir: string, x: { tipos?: unknown } = {}): { ramas: Rama[]; actual: string | null } {
  if (!gitDirDe(dir)) return { ramas: [], actual: null }
  const tipos = typeof x.tipos === 'string' && x.tipos ? x.tipos.split(',') : ['local', 'remota', 'etiqueta']
  const donde = [tipos.includes('local') && 'refs/heads', tipos.includes('remota') && 'refs/remotes', tipos.includes('etiqueta') && 'refs/tags'].filter(Boolean) as string[]
  if (!donde.length) return { ramas: [], actual: null }
  const fmt = ['%(refname)', '%(objectname)', '%(*objectname)', '%(upstream:short)', '%(upstream:track,nobracket)', '%(committerdate:iso-strict)', '%(*committerdate:iso-strict)', '%(HEAD)', '%(subject)'].join('%00')
  const remotos = remotosDe(dir).map((r) => r.nombre)
  let actual: string | null = null
  const out: Rama[] = []
  for (const l of g(dir, ['for-each-ref', '--sort=-committerdate', `--format=${fmt}`, ...donde]).out.split('\n')) {
    if (!l) continue
    const [ref, obj, objTag, up, track, fecha, fechaTag, head, asunto] = l.split('\0')
    if (!ref || ref.startsWith('refs/remotes/') && ref.endsWith('/HEAD')) continue
    const tipo = ref.startsWith('refs/heads/') ? 'local' : ref.startsWith('refs/remotes/') ? 'remota' : 'etiqueta'
    const nombre = ref.replace(/^refs\/(heads|remotes|tags)\//, '')
    const r: Rama = { nombre, completo: ref, tipo, hash: objTag || obj!, asunto: asunto ?? '', cuando: fechaTag || fecha || '', actual: head === '*' }
    if (tipo === 'remota') r.remoto = remotos.filter((n) => nombre.startsWith(`${n}/`)).sort((a, b) => b.length - a.length)[0] ?? nombre.split('/')[0]
    if (up) {
      r.upstream = up
      if (track === 'gone') r.upstreamPerdido = true
      else (r.adelante = Number(/ahead (\d+)/.exec(track ?? '')?.[1] ?? 0)), (r.atras = Number(/behind (\d+)/.exec(track ?? '')?.[1] ?? 0))
    }
    if (r.actual) actual = nombre
    out.push(r)
  }
  return { ramas: out, actual }
}
const locales = (dir: string) => ramas(dir, { tipos: 'local' }).ramas.map((r) => r.nombre)
/** Una ref conocida (rama local, remota o etiqueta) por nombre, o un commit por hash. Devuelve lo que se le pasa a git. */
function refValida(dir: string, n: unknown): string {
  if (typeof n !== 'string' || !n || n.length > 250) throw mal('git-scm.ref_no_existe')
  const r = ramas(dir).ramas.find((x) => x.nombre === n || x.completo === n)
  if (r) return r.completo
  return commitValido(dir, n)
}

export function crearRama(dir: string, x: { nombre?: unknown; desde?: unknown; cambiar?: unknown }): EstadoScm {
  const nombre = C.nombreDeRama(dir, x.nombre)
  const e = conGit(dir)
  if (locales(dir).includes(nombre)) throw mal('git-cambios.cambios.rama_ya_existe')
  const desde = x.desde === undefined || x.desde === '' ? null : refValida(dir, x.desde)
  const cambiar = x.cambiar !== false
  if (!e.head && !desde) {
    if (!cambiar) throw mal('git-scm.sin_head')
    g(dir, ['symbolic-ref', 'HEAD', `refs/heads/${nombre}`])
    return estadoScm(dir)
  }
  if (cambiar) {
    if (e.operacion) throw mal('git-cambios.cambios.a_medias_cambiar')
    const r = g(dir, ['switch', '--no-guess', '-c', nombre, ...(desde ? [desde] : [])], { aunqueFalle: true })
    if (!r.ok) throw new GitError(/would be overwritten|untracked working tree/.test(r.err) ? tr('git-cambios.cambios.rama_pisaria') : tr('git-cambios.cambios.no_pude_cambiar_rama', { error: ultimaLinea(r.err) }))
  } else g(dir, ['branch', nombre, desde ?? 'HEAD'])
  return estadoScm(dir)
}
/** «Desproteger en…»: a una rama local, a una remota (crea la local que la sigue) o a un commit (HEAD separado). */
export function cambiarRama(dir: string, x: { nombre?: unknown; remota?: unknown; separar?: unknown }): EstadoScm {
  const e = conGit(dir)
  if (e.operacion) throw mal('git-cambios.cambios.a_medias_cambiar')
  let args: string[]
  if (x.separar === true) args = ['switch', '--detach', refValida(dir, x.nombre)]
  else if (x.remota === true) {
    const r = ramas(dir, { tipos: 'remota' }).ramas.find((y) => y.nombre === x.nombre)
    if (!r || !r.remoto) throw mal('git-cambios.cambios.rama_no_existe')
    // validado también si ya existe: una ref escrita a mano («--orphan=x») llegaría a git switch como opción
    const local = C.nombreDeRama(dir, r.nombre.slice(r.remoto.length + 1))
    args = locales(dir).includes(local) ? ['switch', '--no-guess', local] : ['switch', '--no-guess', '--track', '-c', local, r.completo]
  } else {
    const nombre = C.nombreDeRama(dir, x.nombre)
    if (!locales(dir).includes(nombre)) throw mal('git-cambios.cambios.rama_no_existe')
    args = ['switch', '--no-guess', nombre]
  }
  const r = g(dir, args, { aunqueFalle: true })
  if (!r.ok) throw new GitError(/would be overwritten|untracked working tree/.test(r.err) ? tr('git-cambios.cambios.rama_pisaria') : tr('git-cambios.cambios.no_pude_cambiar_rama', { error: ultimaLinea(r.err) }))
  return estadoScm(dir)
}
export function renombrarRama(dir: string, x: { nombre?: unknown; nuevo?: unknown }): EstadoScm {
  const nombre = C.nombreDeRama(dir, x.nombre)
  const nuevo = C.nombreDeRama(dir, x.nuevo)
  const ls = locales(dir)
  if (!ls.includes(nombre)) throw mal('git-cambios.cambios.rama_no_existe')
  if (ls.includes(nuevo)) throw mal('git-cambios.cambios.rama_ya_existe')
  g(dir, ['branch', '-m', nombre, nuevo])
  return estadoScm(dir)
}
export function borrarRama(dir: string, x: { nombre?: unknown; forzar?: unknown }): EstadoScm {
  const nombre = C.nombreDeRama(dir, x.nombre)
  const e = conGit(dir)
  if (nombre === e.rama) throw mal('git-cambios.cambios.no_borrar_rama_actual')
  if (!locales(dir).includes(nombre)) throw mal('git-cambios.cambios.rama_no_existe')
  const hash = g(dir, ['rev-parse', '--verify', '-q', `refs/heads/${nombre}^{commit}`]).out.trim()
  const r = g(dir, ['branch', x.forzar === true ? '-D' : '-d', '--', nombre], { aunqueFalle: true })
  if (!r.ok) throw new GitError(/not fully merged/.test(r.err) ? tr('git-cambios.cambios.rama_sin_juntar') : tr('git-cambios.cambios.no_pude_borrar_rama'))
  anotarBorrado(dir, { tipo: 'rama', nombre, mensaje: '', hash })
  return estadoScm(dir)
}
const remotoValido = (dir: string, r: unknown) => {
  const n = remotosDe(dir).find((x) => x.nombre === r)
  if (!n) throw mal('git-scm.remoto_no_existe')
  return n.nombre
}
const RED = { timeout: 180_000, env: { GIT_SSH_COMMAND: 'ssh -o BatchMode=yes' } }
export function borrarRamaRemota(dir: string, x: { remoto?: unknown; nombre?: unknown }): EstadoScm {
  const remoto = remotoValido(dir, x.remoto)
  const nombre = C.nombreDeRama(dir, x.nombre)
  const r = g(dir, ['push', '--porcelain', remoto, `:refs/heads/${nombre}`], { aunqueFalle: true, ...RED })
  if (!r.ok) throw new GitError(C.explicar(r.err, tr('git-cambios.explicar.accion_subir')))
  return estadoScm(dir)
}
export function crearEtiqueta(dir: string, x: { nombre?: unknown; desde?: unknown; mensaje?: unknown }): EstadoScm {
  const nombre = typeof x.nombre === 'string' ? x.nombre.trim() : ''
  if (!/^(?!-)[\p{L}\p{N}._\/-]{1,100}$/u.test(nombre) || !g(dir, ['check-ref-format', `refs/tags/${nombre}`], { aunqueFalle: true }).ok) throw mal('git-scm.etiqueta_no_sirve')
  if (ramas(dir, { tipos: 'etiqueta' }).ramas.some((r) => r.nombre === nombre)) throw mal('git-scm.etiqueta_ya_existe')
  const desde = x.desde === undefined || x.desde === '' ? 'HEAD' : refValida(dir, x.desde)
  const m = typeof x.mensaje === 'string' ? x.mensaje.replace(/\r/g, '').trim().slice(0, 5000) : ''
  g(dir, ['tag', '--no-sign', ...(m ? ['-a', '-F', '-'] : []), nombre, desde], { entrada: m || undefined, env: C.quien(dir) })
  return estadoScm(dir)
}
/** Si hubo choques, no es un error: vuelve el estado con el grupo «Cambios de fusión». */
const conChoques = (dir: string, r: { ok: boolean; out: string; err: string }, que: string): EstadoScm => {
  const e = estadoScm(dir)
  if (r.ok || e.grupos.merge.length || e.operacion) return e
  throw new GitError(C.explicar(r.err || r.out, que))
}
export function fusionar(dir: string, x: { nombre?: unknown }): EstadoScm {
  const e = conGit(dir)
  if (e.operacion) throw mal('git-cambios.cambios.a_medias')
  // por su nombre corto, como VS Code («Merge branch 'otra'»); ya se sabe que existe
  const ref = ramas(dir).ramas.find((r) => r.nombre === x.nombre && r.tipo !== 'etiqueta')?.nombre ?? refValida(dir, x.nombre)
  if (ref.startsWith('-')) throw mal('git-scm.ref_no_existe')
  return conChoques(dir, g(dir, ['merge', '--no-edit', '--no-verify', '--no-gpg-sign', ref], { aunqueFalle: true, env: C.quien(dir) }), tr('git-scm.accion.fusionar'))
}
export function cherryPick(dir: string, x: { hash?: unknown }): EstadoScm {
  const e = conGit(dir)
  if (e.operacion) throw mal('git-cambios.cambios.a_medias')
  const h = commitValido(dir, x.hash)
  return conChoques(dir, g(dir, ['cherry-pick', '--no-gpg-sign', h], { aunqueFalle: true, env: C.quien(dir) }), tr('git-scm.accion.fusionar'))
}
export function abortar(dir: string): EstadoScm {
  const e = conGit(dir)
  const que = { fusion: 'merge', rebase: 'rebase', 'cherry-pick': 'cherry-pick', revert: 'revert' } as const
  if (!e.operacion) throw mal('git-scm.nada_a_medias')
  g(dir, [que[e.operacion], '--abort'])
  return estadoScm(dir)
}

// ───────────────────────────── sincronizar ─────────────────────────────

export function traer(dir: string, x: { todos?: unknown; podar?: unknown } = {}): EstadoScm {
  const e = conGit(dir)
  if (!e.remotos.length) throw mal('git-cambios.cambios.sin_donde_subir')
  const r = g(dir, ['fetch', '--quiet', ...(x.todos === true || !e.upstream ? ['--all'] : []), ...(x.podar === true ? ['--prune'] : [])], { aunqueFalle: true, ...RED })
  if (!r.ok) throw new GitError(C.explicar(r.err, tr('git-cambios.explicar.accion_traer')))
  return estadoScm(dir)
}
export function bajar(dir: string, x: { rebase?: unknown } = {}): EstadoScm {
  const e = conGit(dir)
  if (!e.upstream) throw mal('git-cambios.cambios.rama_sin_github')
  if (e.operacion) throw mal('git-cambios.cambios.a_medias_bajar')
  const f = g(dir, ['fetch', '--quiet', e.upstream.remoto || '--all'], { aunqueFalle: true, ...RED })
  if (!f.ok) throw new GitError(C.explicar(f.err, tr('git-cambios.explicar.accion_bajar')))
  if (!estadoScm(dir).atras) return estadoScm(dir)
  const ff = g(dir, ['merge', '--ff-only', '--no-edit', '@{u}'], { aunqueFalle: true })
  if (ff.ok) return estadoScm(dir)
  if (/would be overwritten/i.test(ff.err)) throw new GitError(C.explicar(ff.err, tr('git-cambios.explicar.accion_bajar')))
  const rebase = x.rebase === true || g(dir, ['config', '--get', 'pull.rebase'], { aunqueFalle: true }).out.trim() === 'true'
  return conChoques(dir, g(dir, rebase ? ['rebase', '--no-gpg-sign', '@{u}'] : ['merge', '--no-edit', '--no-verify', '--no-gpg-sign', '@{u}'], { aunqueFalle: true, env: C.quien(dir) }), tr('git-cambios.explicar.accion_bajar'))
}
export function publicar(dir: string, x: { remoto?: unknown } = {}): EstadoScm {
  const e = conGit(dir)
  if (!e.rama) throw mal('git-cambios.cambios.no_rama_para_subir')
  if (!e.remotos.length) throw mal('git-cambios.cambios.sin_donde_subir')
  const remoto = x.remoto === undefined ? (e.remotos.find((r) => r.nombre === 'origin') ?? e.remotos[0]!).nombre : remotoValido(dir, x.remoto)
  C.revisarSubida(dir, C.estado(dir))
  const r = g(dir, ['push', '--porcelain', '-u', remoto, `refs/heads/${e.rama}:refs/heads/${e.rama}`], { aunqueFalle: true, ...RED })
  if (!r.ok) throw new GitError(C.explicar(r.err, tr('git-cambios.explicar.accion_subir')))
  return estadoScm(dir)
}
export function subir(dir: string, x: { forzar?: unknown } = {}): EstadoScm {
  const e = conGit(dir)
  if (!e.rama) throw mal('git-cambios.cambios.no_rama_para_subir')
  if (!e.upstream || !e.upstream.remoto) return publicar(dir)
  C.revisarSubida(dir, C.estado(dir))
  const r = g(dir, ['push', '--porcelain', ...(x.forzar === true ? ['--force-with-lease'] : []), e.upstream.remoto, `refs/heads/${e.rama}:refs/heads/${e.upstream.rama}`], { aunqueFalle: true, ...RED })
  if (!r.ok) throw new GitError(C.explicar(r.err, tr('git-cambios.explicar.accion_subir')))
  return estadoScm(dir)
}
export function sincronizar(dir: string): EstadoScm {
  const e = conGit(dir)
  if (!e.upstream) return publicar(dir)
  const b = bajar(dir)
  if (b.grupos.merge.length || b.operacion) return b
  return b.adelante ? subir(dir) : b
}

// ───────────────────────────── stash ─────────────────────────────

export function stashes(dir: string): { stashes: Stash[] } {
  if (!gitDirDe(dir)) return { stashes: [] }
  const r = g(dir, ['log', '--walk-reflogs', '--format=%gd%x1f%H%x1f%cI%x1f%gs%x1e', 'refs/stash', '--'], { aunqueFalle: true })
  if (!r.ok) return { stashes: [] }
  return {
    stashes: r.out.split('\x1e').map((x) => x.trim()).filter(Boolean).map((l, i) => {
      const [ref, hash, cuando, gs] = l.split('\x1f')
      const m = /^(?:WIP on|On) ([^:]*): (.*)$/s.exec(gs ?? '')
      return { indice: i, ref: ref || `stash@{${i}}`, hash: hash!, cuando: cuando!, rama: m?.[1] ?? '', mensaje: m?.[2] ?? gs ?? '' }
    }),
  }
}
function stashValido(dir: string, n: unknown): Stash {
  const i = typeof n === 'number' ? n : typeof n === 'string' && /^\d{1,4}$/.test(n) ? Number(n) : -1
  const s = stashes(dir).stashes[i]
  if (!Number.isInteger(i) || !s) throw mal('git-scm.stash_no_existe')
  return s
}
export function archivosDeStash(dir: string, x: { indice?: unknown }): { archivos: ArchivoDeCommit[] } {
  const s = stashValido(dir, x.indice)
  const seguidos = archivosEntre(dir, `${s.hash}^1`, s.hash)
  const u = g(dir, ['rev-parse', '--verify', '-q', `${s.hash}^3`], { aunqueFalle: true })
  const nuevos: ArchivoDeCommit[] = u.ok ? g(dir, ['ls-tree', '-r', '--name-only', '-z', `${s.hash}^3`]).out.split('\0').filter(Boolean).map((ruta) => ({ ruta, letra: 'U', mas: null, menos: null })) : []
  return { archivos: [...seguidos, ...nuevos].sort((a, b) => (a.ruta < b.ruta ? -1 : 1)) }
}
export function guardarStash(dir: string, x: { mensaje?: unknown; incluirNuevos?: unknown; soloAlmacenados?: unknown }): EstadoScm {
  const e = conGit(dir)
  if (!e.head) throw mal('git-scm.sin_head')
  const solo = x.soloAlmacenados === true
  const nuevos = !solo && x.incluirNuevos !== false
  const hay = deLaApp(solo ? e.grupos.indice : [...e.grupos.indice, ...e.grupos.arbol, ...(nuevos ? e.grupos.sinSeguir : [])])
  if (!hay.length) throw mal('git-cambios.cambios.sin_cambios_stash')
  const m = typeof x.mensaje === 'string' ? x.mensaje.replace(/\s+/g, ' ').trim().slice(0, 200) : ''
  g(dir, ['stash', 'push', '-q', ...(solo ? ['--staged'] : nuevos ? ['--include-untracked'] : []), ...(m ? ['-m', m] : []), '--', '.', ...SIN_INTERNOS])
  return estadoScm(dir)
}
export function usarStash(dir: string, x: { indice?: unknown }, como: 'apply' | 'pop' | 'drop'): EstadoScm {
  const s = stashValido(dir, x.indice)
  const r = g(dir, ['stash', como, '-q', `stash@{${s.indice}}`], { aunqueFalle: true })
  // lo quitado se anota para poder «Recuperar» (pop solo lo saca si se aplicó: sus cambios ya están en la carpeta)
  if (r.ok && como === 'drop') anotarBorrado(dir, { tipo: 'stash', nombre: `stash@{${s.indice}}`, mensaje: `On ${s.rama}: ${s.mensaje}`, hash: s.hash })
  if (r.ok) return estadoScm(dir)
  const e = estadoScm(dir)
  if (e.grupos.merge.length) return e
  throw new GitError(/conflict/i.test(r.err) ? tr('git-cambios.cambios.stash_choca') : tr('git-cambios.cambios.no_pude_aplicar', { error: ultimaLinea(r.err) }))
}

// ───────────────────────────── lo borrado (ramas y stashes), para «Recuperar» ─────────────────────────────

/**
 * Antes de que Git olvide una rama o un stash borrado (sus commits quedan sueltos y `git gc` los barre), Puzel lo anota en
 * `<.git>/puzel-borrados.json` y lo cuelga de `refs/puzel/borrados/<id>` (escondida: no sale en ramas ni en el gráfico),
 * así «Recuperar» lo vuelve a poner con `git branch <nombre> <hash>` o `git stash store`. Se guardan los últimos 50.
 */
const BORRADOS = 'refs/puzel/borrados/'
const MAX_BORRADOS = 50
const archivoBorrados = (dir: string) => {
  const gd = gitDirDe(dir)
  return gd ? join(gd.comun, 'puzel-borrados.json') : null
}
export function borrados(dir: string): Borrado[] {
  const f = archivoBorrados(dir)
  if (!f || !existsSync(f) || !lstatSync(f).isFile()) return []
  let xs: unknown
  try {
    xs = JSON.parse(readFileSync(f, 'utf8'))
  } catch {
    return []
  }
  if (!Array.isArray(xs)) return []
  return xs.filter((b): b is Borrado => !!b && typeof b === 'object' && typeof b.id === 'string' && typeof b.hash === 'string' && /^[0-9a-z]{1,20}-[0-9a-f]{6}$/.test(b.id) && (b.tipo === 'rama' || b.tipo === 'stash') && typeof b.nombre === 'string' && typeof b.mensaje === 'string' && /^[0-9a-f]{40}$/.test(b.hash) && typeof b.cuando === 'string')
}
function escribirBorrados(dir: string, xs: Borrado[]) {
  const f = archivoBorrados(dir)
  if (!f) return
  // la app puede escribir en su .git: si dejó aquí un enlace, se saca el enlace (escribir a través de él pisaría otro archivo)
  if (lstatSync(f, { throwIfNoEntry: false })?.isSymbolicLink()) rmSync(f)
  writeFileSync(f, JSON.stringify(xs, null, 1))
}
function anotarBorrado(dir: string, b: Omit<Borrado, 'id' | 'cuando'>) {
  if (!/^[0-9a-f]{40}$/.test(b.hash)) return
  const id = `${Date.now().toString(36)}-${createHash('sha1').update(b.hash + Math.random()).digest('hex').slice(0, 6)}`
  g(dir, ['update-ref', `${BORRADOS}${id}`, b.hash])
  const xs = [{ ...b, id, cuando: new Date().toISOString() }, ...borrados(dir)]
  for (const viejo of xs.slice(MAX_BORRADOS)) g(dir, ['update-ref', '-d', `${BORRADOS}${viejo.id}`], { aunqueFalle: true })
  escribirBorrados(dir, xs.slice(0, MAX_BORRADOS))
}
/** «Recuperar»: la rama vuelve con su nombre (si ya hay otra con ese nombre, error) y el stash, arriba de la lista. */
export function recuperar(dir: string, x: { id?: unknown }): EstadoScm {
  conGit(dir)
  const xs = borrados(dir)
  const b = xs.find((y) => y.id === x.id)
  if (!b) throw mal('git-scm.borrado_no_existe')
  if (!g(dir, ['cat-file', '-e', `${b.hash}^{commit}`], { aunqueFalle: true }).ok) throw mal('git-scm.borrado_no_existe')
  if (b.tipo === 'rama') {
    if (b.nombre.startsWith('-') || !g(dir, ['check-ref-format', `refs/heads/${b.nombre}`], { aunqueFalle: true }).ok) throw mal('git-scm.borrado_no_existe')
    if (locales(dir).includes(b.nombre)) throw mal('git-cambios.cambios.rama_ya_existe')
    g(dir, ['branch', b.nombre, b.hash])
  } else {
    g(dir, ['stash', 'store', '-m', b.mensaje.replace(/[\r\n]+/g, ' ').slice(0, 500) || 'stash', b.hash])
  }
  g(dir, ['update-ref', '-d', `${BORRADOS}${b.id}`], { aunqueFalle: true })
  escribirBorrados(dir, xs.filter((y) => y.id !== b.id))
  return estadoScm(dir)
}

// ───────────────────────────── gráfico ─────────────────────────────

const COLORES: ColorGrafico[] = ['scmGraph.foreground1', 'scmGraph.foreground2', 'scmGraph.foreground3', 'scmGraph.foreground4', 'scmGraph.foreground5']
/** Carriles de cada fila, igual que toISCMHistoryItemViewModelArray de VS Code (scmHistory.ts). */
export function carriles(filas: { hash: string; padres: string[]; refs: string[] }[], colorDe: Map<string, ColorGrafico>): { entrada: Carril[]; salida: Carril[] }[] {
  let ci = -1
  const out: { entrada: Carril[]; salida: Carril[] }[] = []
  const porHash = new Map(filas.map((f) => [f.hash, f]))
  const etiqueta = (f: { refs: string[] } | undefined) => {
    for (const r of f?.refs ?? []) {
      const c = colorDe.get(r)
      if (c) return c
    }
    return undefined
  }
  for (const f of filas) {
    const entrada = (out.at(-1)?.salida ?? []).map((c) => ({ ...c }))
    const salida: Carril[] = []
    let primero = false
    if (f.padres.length) {
      for (const c of entrada) {
        if (c.id === f.hash) {
          if (!primero) salida.push({ id: f.padres[0]!, color: etiqueta(f) ?? c.color }), (primero = true)
          continue
        }
        salida.push({ ...c })
      }
    }
    for (let i = primero ? 1 : 0; i < f.padres.length; i++) {
      let color = i === 0 ? etiqueta(f) : etiqueta(porHash.get(f.padres[i]!))
      if (!color) (ci = (ci + 1) % COLORES.length), (color = COLORES[ci]!)
      salida.push({ id: f.padres[i]!, color })
    }
    out.push({ entrada, salida })
  }
  return out
}
function refsDe(decoracion: string, actual: string | null, colorDe: Map<string, ColorGrafico>): RefGrafico[] {
  const out: RefGrafico[] = []
  for (let d of decoracion.split(', ').map((x) => x.trim()).filter(Boolean)) {
    let enHead = false
    if (d === 'HEAD') {
      out.push({ id: 'HEAD', nombre: 'HEAD', tipo: 'head', actual: true, color: null })
      continue
    }
    if (d.startsWith('HEAD -> ')) (enHead = true), (d = d.slice(8))
    if (d.startsWith('tag: ')) d = d.slice(5)
    if (d.startsWith('refs/puzel/') || d === 'refs/stash' || (d.startsWith('refs/remotes/') && d.endsWith('/HEAD'))) continue
    const tipo = d.startsWith('refs/heads/') ? 'local' : d.startsWith('refs/remotes/') ? 'remota' : d.startsWith('refs/tags/') ? 'etiqueta' : null
    if (!tipo) continue
    out.push({ id: d, nombre: d.replace(/^refs\/(heads|remotes|tags)\//, ''), tipo, actual: enHead || d === actual, color: colorDe.get(d) ?? null })
  }
  return out
}
const stat = (s: string) => ({ archivos: Number(/(\d+) files? changed/.exec(s)?.[1] ?? 0), mas: Number(/(\d+) insertions?\(\+\)/.exec(s)?.[1] ?? 0), menos: Number(/(\d+) deletions?\(-\)/.exec(s)?.[1] ?? 0) })

/** Las refs de arriba del gráfico (VS Code: rama actual, su remota y la base). */
function refsGrafico(dir: string) {
  const e = estadoScm(dir)
  const resolver = (r: string) => {
    const x = g(dir, ['rev-parse', '--verify', '-q', `${r}^{commit}`], { aunqueFalle: true })
    return x.ok ? x.out.trim() : null
  }
  const actual = e.rama ? { id: `refs/heads/${e.rama}`, nombre: e.rama, hash: e.head?.hash ?? null } : e.head ? { id: e.head.hash, nombre: e.head.corto, hash: e.head.hash } : null
  const remota = e.upstream ? (() => {
    const id = `refs/remotes/${e.upstream!.nombre}`
    const hash = resolver(id)
    return hash ? { id, nombre: e.upstream!.nombre, hash } : null
  })() : null
  let base: { id: string; nombre: string; hash: string } | null = null
  const deConfig = e.rama ? g(dir, ['config', '--get', `branch.${e.rama}.vscode-merge-base`], { aunqueFalle: true }).out.trim() : ''
  const sim = g(dir, ['symbolic-ref', '-q', `refs/remotes/${e.upstream?.remoto || 'origin'}/HEAD`], { aunqueFalle: true }).out.trim()
  const candidata = deConfig ? (deConfig.startsWith('refs/') ? deConfig : `refs/remotes/${deConfig}`) : sim
  if (candidata && /^refs\/remotes\/[\w./-]+$/.test(candidata) && candidata !== remota?.id && candidata !== `refs/remotes/${e.rama ? `${e.upstream?.remoto || 'origin'}/${e.rama}` : ''}`) {
    const hash = resolver(candidata)
    if (hash) base = { id: candidata, nombre: candidata.replace(/^refs\/remotes\//, ''), hash }
  }
  const baseComun = remota && e.head ? g(dir, ['merge-base', 'HEAD', remota.hash], { aunqueFalle: true }).out.trim() || null : null
  return { e, actual, remota, base, baseComun }
}

export function grafico(dir: string, x: { desde?: unknown; cuantos?: unknown; ver?: unknown } = {}): Grafico {
  const desde = entero(x.desde, 0, 0, 5000)
  const cuantos = entero(x.cuantos, 50, 1, 200)
  if (!gitDirDe(dir) || !hayHead(dir)) return { nodos: [], hayMas: false, head: null, total: 0, actual: null, remota: null, base: null, baseComun: null }
  const { e, actual, remota, base, baseComun } = refsGrafico(dir)
  const ver = typeof x.ver === 'string' && x.ver ? x.ver : 'auto'
  const revs = ver === 'todas'
    ? ['--exclude=refs/puzel/*', '--exclude=refs/stash', '--all']
    : ver === 'auto'
      ? ['HEAD', ...(remota ? [remota.hash] : []), ...(base ? [base.hash] : [])]
      : ver.split(',').slice(0, 50).map((r) => (r === 'HEAD' ? 'HEAD' : refValida(dir, r)))
  const colorDe = new Map<string, ColorGrafico>()
  if (actual && e.rama) colorDe.set(actual.id, 'scmGraph.historyItemRefColor')
  if (remota) colorDe.set(remota.id, 'scmGraph.historyItemRemoteRefColor')
  if (base) colorDe.set(base.id, 'scmGraph.historyItemBaseRefColor')
  const comunes = ['--topo-order', '--decorate=full', '--decorate-refs-exclude=refs/puzel/*', '--decorate-refs-exclude=refs/stash']
  // los carriles se calculan desde arriba: una pasada liviana con hash, padres y refs hasta el final de la página
  const liviano = g(dir, ['log', ...comunes, `--max-count=${desde + cuantos + 1}`, '--format=%H%x1f%P%x1f%D', ...revs, '--']).out.split('\n').filter(Boolean).map((l) => {
    const [hash, padres, d] = l.split('\x1f')
    return { hash: hash!, padres: (padres ?? '').split(' ').filter(Boolean), refs: refsDe(d ?? '', actual?.id ?? null, colorDe).map((r) => r.id) }
  })
  const cs = carriles(liviano.slice(0, desde + cuantos), colorDe)
  const detalle = g(dir, ['-c', 'i18n.logOutputEncoding=UTF-8', 'log', ...comunes, '--shortstat', '--diff-merges=first-parent', `--skip=${desde}`, `--max-count=${cuantos}`, '--format=%x1e%H%x1f%h%x1f%P%x1f%aN%x1f%aE%x1f%aI%x1f%cI%x1f%D%x1f%B%x1f', ...revs, '--']).out.split('\x1e').slice(1)
  const nodos: NodoGrafico[] = detalle.map((bloque, i) => {
    const xs = bloque.split('\x1f')
    const [hash, cort, padres, autor, correo, cuando, cuandoCommit, d] = xs
    const mensaje = xs.slice(8, -1).join('\x1f').trim()
    const ps = (padres ?? '').split(' ').filter(Boolean)
    const c = cs[desde + i] ?? { entrada: [], salida: [] }
    return { hash: hash!, corto: cort!, padres: ps, autor: autor!, correo: correo!, cuando: cuando!, cuandoCommit: cuandoCommit!, asunto: mensaje.split('\n')[0] ?? '', mensaje, refs: refsDe(d ?? '', actual?.id ?? null, colorDe), entrada: c.entrada, salida: c.salida, tipo: ps.length > 1 ? 'fusion' : 'commit', ...stat(xs.at(-1) ?? '') }
  })
  return { nodos, hayMas: liviano.length > desde + cuantos, head: e.head?.hash ?? null, total: desde + nodos.length, actual, remota, base, baseComun }
}

export function detalleCommit(dir: string, x: { hash?: unknown; padre?: unknown }): DetalleCommit {
  const h = commitValido(dir, x.hash)
  const [hash, cort, padres, autor, correo, cuando, d, ...m] = g(dir, ['-c', 'i18n.logOutputEncoding=UTF-8', 'log', '-1', '--decorate=full', '--format=%H%x1f%h%x1f%P%x1f%aN%x1f%aE%x1f%aI%x1f%D%x1f%B', h, '--']).out.split('\x1f')
  const ps = (padres ?? '').split(' ').filter(Boolean)
  const padre = x.padre !== undefined ? commitValido(dir, x.padre) : ps[0] ?? null
  const archivos = archivosEntre(dir, padre, hash!)
  const actual = g(dir, ['symbolic-ref', '-q', 'HEAD'], { aunqueFalle: true }).out.trim() || null
  return { hash: hash!, corto: cort!, padres: ps, autor: autor!, correo: correo!, cuando: cuando!, mensaje: m.join('\x1f').trim(), refs: refsDe(d ?? '', actual, new Map()), archivos, mas: archivos.reduce((s, a) => s + (a.mas ?? 0), 0), menos: archivos.reduce((s, a) => s + (a.menos ?? 0), 0) }
}
export function comparar(dir: string, x: { desde?: unknown; hasta?: unknown }): { archivos: ArchivoDeCommit[] } {
  return { archivos: archivosEntre(dir, commitValido(dir, x.desde), commitValido(dir, x.hasta)) }
}

// ───────────────────────────── línea de tiempo y blame ─────────────────────────────

/** Un punto del Historial local; `archivos` con sus renglones si se saben (linea-tiempo.ts → puntos). */
export interface Punto { id: string; cuando: string; texto: string; foto?: boolean; quien?: string; archivos?: (string | { ruta: string; mas: number; menos: number; binario?: boolean })[] }
/** «Escala de tiempo» de un archivo: sus commits (siguiendo renombres) y los puntos del Historial local que lo tocaron. */
export function lineaDeTiempo(dir: string, x: { ruta?: unknown; cuantos?: unknown; fuentes?: unknown }, puntos: () => Punto[]): LineaDeTiempo {
  const ruta = rutaSegura(x.ruta)
  const cuantos = entero(x.cuantos, 50, 1, 300)
  const fuentes = typeof x.fuentes === 'string' && x.fuentes ? x.fuentes.split(',') : ['git', 'local']
  const xs: ElementoLinea[] = []
  if (fuentes.includes('git') && gitDirDe(dir) && hayHead(dir)) {
    const out = g(dir, ['-c', 'i18n.logOutputEncoding=UTF-8', 'log', '--follow', '-M', `--max-count=${cuantos + 1}`, '--numstat', '--no-ext-diff', '--no-textconv', '--format=%x1e%H%x1f%h%x1f%P%x1f%aN%x1f%aI%x1f%s%x1f', 'HEAD', '--', ruta], { env: { GIT_LITERAL_PATHSPECS: '1' } }).out
    for (const b of out.split('\x1e').slice(1)) {
      const [hash, cort, padres, autor, cuando, asunto, resto] = b.split('\x1f')
      const n = /^(-|\d+)\t(-|\d+)\t(.+)$/m.exec(resto ?? '')
      // «dir/{a => b}» o «a => b»: el nombre que tenía después
      const enEse = n ? n[3]!.replace(/\{[^{}]* => ([^{}]*)\}/g, '$1').replace(/^.* => /, '').replace(/\/\//g, '/') : ruta
      const padre = (padres ?? '').split(' ').filter(Boolean)[0]
      xs.push({ fuente: 'git', id: hash!, corto: cort!, titulo: asunto ?? '', autor: autor ?? '', cuando: cuando!, ruta: enEse, ...(padre ? { padre } : {}), ...(n && n[1] !== '-' ? { mas: Number(n[1]), menos: Number(n[2]) } : {}) })
    }
  }
  const hayMasGit = xs.length > cuantos
  if (fuentes.includes('local') && !esInterno(ruta)) for (const p of puntos()) {
      const a = p.archivos?.find((y) => (typeof y === 'string' ? y : y.ruta) === ruta)
      if (!a) continue
      const cuenta = typeof a === 'string' || a.binario ? {} : { mas: a.mas, menos: a.menos }
      xs.push({ fuente: 'local', id: p.id, titulo: p.texto, autor: p.quien ?? '', cuando: p.cuando, ruta, ...(p.foto !== undefined ? { foto: p.foto } : {}), ...cuenta })
    }
  xs.sort((a, b) => (a.cuando < b.cuando ? 1 : a.cuando > b.cuando ? -1 : 0))
  return { elementos: xs.slice(0, cuantos), hayMas: hayMasGit || xs.length > cuantos }
}

export function blame(dir: string, x: { ruta?: unknown }): { lineas: LineaBlame[] } {
  const ruta = rutaSegura(x.ruta)
  if (!gitDirDe(dir) || !hayHead(dir)) return { lineas: [] }
  const b = leerCarpeta(dir, ruta)
  if (!b || esBinario(b)) return { lineas: [] }
  const r = g(dir, ['-c', 'i18n.logOutputEncoding=UTF-8', 'blame', '--porcelain', '--', ruta], { aunqueFalle: true })
  if (!r.ok) return { lineas: [] }
  const info = new Map<string, { autor: string; correo: string; cuando: string; asunto: string }>()
  const lineas: LineaBlame[] = []
  let actual: { hash: string; linea: number } | null = null
  let tmp: Record<string, string> = {}
  for (const l of r.out.split('\n')) {
    const cab = /^([0-9a-f]{40}) \d+ (\d+)(?: \d+)?$/.exec(l)
    if (cab) {
      actual = { hash: cab[1]!, linea: Number(cab[2]) }
      tmp = {}
      continue
    }
    if (!actual) continue
    if (l.startsWith('\t')) {
      if (!info.has(actual.hash)) info.set(actual.hash, { autor: tmp.author ?? '', correo: (tmp['author-mail'] ?? '').replace(/^<|>$/g, ''), cuando: tmp['author-time'] ? new Date(Number(tmp['author-time']) * 1000).toISOString() : '', asunto: tmp.summary ?? '' })
      const i = info.get(actual.hash)!
      const sin = /^0{40}$/.test(actual.hash)
      lineas.push({ linea: actual.linea, hash: actual.hash, corto: actual.hash.slice(0, 7), ...i, sinConfirmar: sin })
      actual = null
      continue
    }
    const sp = l.indexOf(' ')
    if (sp > 0) tmp[l.slice(0, sp)] = l.slice(sp + 1)
  }
  return { lineas }
}

// ───────────────────────────── otros ─────────────────────────────

/** «Agregar a .gitignore» (solo si la persona lo pide). */
export function ignorar(dir: string, x: { rutas?: unknown }): EstadoScm {
  conGit(dir)
  const xs = (Array.isArray(x.rutas) ? x.rutas : [x.rutas]).map(rutaSegura)
  if (!xs.length || xs.length > 500) throw mal('git-cambios.cambios.elige_archivo')
  if (xs.some(esInterno)) throw mal('git-scm.interno_no')
  const f = join(dir, '.gitignore')
  if (existsSync(f) && (lstatSync(f).isSymbolicLink() || !lstatSync(f).isFile())) throw mal('git-scm.gitignore_enlace')
  const antes = existsSync(f) ? readFileSync(f, 'utf8') : ''
  const nuevas = xs.map((r) => `/${r.replace(/([*?[\]\\!#])/g, '\\$1').replace(/ $/, '\\ ')}`).filter((l) => !antes.split('\n').includes(l))
  if (nuevas.length) appendFileSync(f, `${antes && !antes.endsWith('\n') ? '\n' : ''}${nuevas.join('\n')}\n`)
  return estadoScm(dir)
}

/** Lo que se lee (GET). `puntos`: los del Historial local (versiones.ts) de esta app. */
export function leer(dir: string, que: string, x: Record<string, unknown>, puntos: () => Punto[]): unknown {
  const L: Record<string, () => unknown> = {
    estado: () => (si(x.traer) ? (() => {
      try {
        traer(dir)
      } catch {}
      return estadoScm(dir)
    })() : estadoScm(dir)),
    diferencia: () => diferenciaDe(dir, x, puntos),
    original: () => original(dir, x),
    ramas: () => ramas(dir, x),
    stashes: () => stashes(dir),
    'stash-archivos': () => archivosDeStash(dir, x),
    grafico: () => grafico(dir, x),
    commit: () => detalleCommit(dir, x),
    comparar: () => comparar(dir, x),
    'linea-tiempo': () => lineaDeTiempo(dir, x, puntos),
    borrados: () => ({ borrados: borrados(dir) }),
    blame: () => blame(dir, x),
    salida: () => ({ texto: C.salidaDe(dir) }),
  }
  if (!Object.hasOwn(L, que)) return undefined
  return L[que]!()
}
/** Lo que se hace (POST). Los que cambian o borran archivos están en TOCAN (el taller guarda antes un punto de regreso). */
export const TOCAN: Record<string, string> = {
  descartar: 'taller.version.antes_descartar', 'descartar-bloque': 'taller.version.antes_descartar', 'rama-cambiar': 'taller.version.antes_rama', fusionar: 'git-scm.punto.antes_fusionar', 'cherry-pick': 'git-scm.punto.antes_fusionar',
  abortar: 'git-scm.punto.antes_abortar', bajar: 'taller.version.antes_pull', sincronizar: 'taller.version.antes_sync', 'stash-guardar': 'taller.version.antes_stash', 'stash-aplicar': 'taller.version.antes_stash',
  'stash-sacar': 'taller.version.antes_stash', resolver: 'taller.version.antes_resolver',
}
export function hacer(dir: string, que: string, x: Record<string, unknown>): EstadoScm | undefined {
  const H: Record<string, () => EstadoScm> = {
    almacenar: () => almacenar(dir, x),
    quitar: () => quitar(dir, x),
    'almacenar-bloque': () => almacenarBloque(dir, x),
    'quitar-bloque': () => quitarBloque(dir, x),
    descartar: () => descartar(dir, x),
    'descartar-bloque': () => descartarBloque(dir, x),
    confirmar: () => confirmar(dir, x),
    'deshacer-confirmacion': () => deshacerConfirmacion(dir, x),
    'rama-crear': () => crearRama(dir, x),
    'rama-cambiar': () => cambiarRama(dir, x),
    'rama-renombrar': () => renombrarRama(dir, x),
    'rama-borrar': () => borrarRama(dir, x),
    'rama-borrar-remota': () => borrarRamaRemota(dir, x),
    'etiqueta-crear': () => crearEtiqueta(dir, x),
    fusionar: () => fusionar(dir, x),
    'cherry-pick': () => cherryPick(dir, x),
    abortar: () => abortar(dir),
    traer: () => traer(dir, x),
    bajar: () => bajar(dir, x),
    subir: () => subir(dir, x),
    sincronizar: () => sincronizar(dir),
    publicar: () => publicar(dir, x),
    'stash-guardar': () => guardarStash(dir, x),
    'stash-aplicar': () => usarStash(dir, x, 'apply'),
    'stash-sacar': () => usarStash(dir, x, 'pop'),
    'stash-borrar': () => usarStash(dir, x, 'drop'),
    resolver: () => (C.resolver(dir, x), estadoScm(dir)),
    ignorar: () => ignorar(dir, x),
    'remoto-agregar': () => (C.agregarRemoto(dir, x), estadoScm(dir)),
    recuperar: () => recuperar(dir, x),
  }
  if (!Object.hasOwn(H, que)) return undefined
  return H[que]!()
}
