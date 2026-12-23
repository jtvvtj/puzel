/**
 * «Línea de tiempo» (Timeline de VS Code) y «Puntos de regreso» compactos: lo que pasó con un archivo, mezclando el
 * historial local de Puzel (los puntos de regreso escondidos en refs/puzel/puntos, con quién los hizo) y el historial de
 * Git de la persona (los commits que tocaron el archivo, con su autor). Más el contenido de un archivo en uno de esos
 * momentos (para la diferencia contra el de ahora), restaurarlo, y qué archivos ignora Git (para pintarlos en gris en el
 * árbol, como VS Code). Solo lee, salvo `restaurarArchivo`, que escribe un archivo de la app sin seguir enlaces.
 */
import { existsSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { safeTarget } from './add'
import { carpetaDe } from './abiertas'
import { esSecreto } from './cambios'
import { correr, gitDirDe, GitError } from './git'
import { t as tr } from './idioma'
import { REF } from './versiones'

/** Lo que cambió un momento en un archivo: renglones agregados y quitados (binario: sin cuenta). */
export interface Cuenta { ruta: string; mas: number; menos: number; binario?: boolean }
/** Un punto de regreso con lo que cambió en cada archivo. */
export interface Punto { id: string; cuando: string; texto: string; quien?: string; archivos: Cuenta[]; mas: number; menos: number }
/** Un commit que tocó el archivo. */
export interface CommitDeArchivo { hash: string; corto: string; padre: string | null; autor: string; correo: string; cuando: string; mensaje: string; mas: number; menos: number; binario?: boolean }
export interface LineaDeTiempo { locales: Punto[]; git: CommitDeArchivo[] }
export type Fuente = 'local' | 'git'

const HASH = /^[a-f0-9]{40}$/
const TOPE = 400_000
const DE_PUZEL = /(^|\/)(\.puzel|\.opencode|\.claude|\.codex|\.git)(\/|$)|^\.mcp\.json$|^opencode\.json$/i

/** Una ruta de archivo de la app que se puede mirar en el historial (ni claves, ni datos, ni lo de Puzel). */
export function rutaDeHistorial(r: unknown): string {
  if (typeof r !== 'string' || !r || r.length > 400 || r.includes('\0') || r.startsWith('/') || /^[a-z]:/i.test(r) || r.split('/').some((p) => p === '..' || p === '.' || p === '')) throw new GitError(tr('motor-linea-tiempo.ruta_mala'))
  if (esSecreto(r) || DE_PUZEL.test(r)) throw new GitError(tr('motor-linea-tiempo.ruta_mala'))
  return r
}

/** Lee la salida de `git log --format=%x01<cabecera> --numstat -z`: cada bloque con su cabecera y sus cuentas. */
export function leerLog(out: string): { cab: string; cuentas: Cuenta[] }[] {
  return out.split('\x01').filter(Boolean).map((bloque) => {
    const corte = bloque.indexOf('\0')
    const cab = corte < 0 ? bloque : bloque.slice(0, corte)
    const resto = corte < 0 ? '' : bloque.slice(corte + 1)
    const cuentas: Cuenta[] = []
    for (const x of resto.split('\0')) {
      const m = /^\n?(-|\d+)\t(-|\d+)\t(.+)$/s.exec(x)
      if (!m) continue
      const binario = m[1] === '-'
      cuentas.push({ ruta: m[3]!, mas: binario ? 0 : Number(m[1]), menos: binario ? 0 : Number(m[2]), ...(binario ? { binario: true } : {}) })
    }
    return { cab, cuentas }
  })
}
const sumar = (cs: Cuenta[]) => cs.reduce((s, c) => ({ mas: s.mas + c.mas, menos: s.menos + c.menos }), { mas: 0, menos: 0 })

const conGit = (raiz: string, id: string) => {
  const d = carpetaDe(raiz, id)
  try {
    return gitDirDe(d) ? d : null
  } catch {
    return null
  }
}
const hayPuntos = (d: string) => HASH.test(correr(d, ['rev-parse', '--verify', '-q', `${REF}^{commit}`], { aunqueFalle: true }).out.trim())
const hayHead = (d: string) => correr(d, ['rev-parse', '--verify', '-q', 'HEAD^{commit}'], { aunqueFalle: true }).ok

/** Los puntos de regreso (los últimos `max`), con quién, y cuánto cambió cada archivo. Con `ruta`, solo los que lo tocaron. */
export function puntos(raiz: string, id: string, o: { ruta?: string; max?: number } = {}): Punto[] {
  const d = conGit(raiz, id)
  if (!d || !hayPuntos(d)) return []
  const max = Math.max(1, Math.min(o.max ?? 100, 300))
  const r = correr(d, ['--literal-pathspecs', 'log', `-${max}`, '--no-renames', '--no-ext-diff', '--no-textconv', '--format=%x01%H%x1f%cI%x1f%s', '--numstat', '-z', REF, ...(o.ruta ? ['--', o.ruta] : [])], { aunqueFalle: true })
  if (!r.ok) return []
  return leerLog(r.out).map(({ cab, cuentas }) => {
    const [h, cuando, ...t] = cab.split('\x1f')
    const sub = t.join(' ')
    const q = /^\[([^\]]{1,40})\] (.*)$/s.exec(sub)
    const archivos = cuentas.filter((c) => !DE_PUZEL.test(c.ruta))
    return { id: h!, cuando: cuando!, texto: (q ? q[2]! : sub).trim(), ...(q ? { quien: q[1] } : {}), archivos, ...sumar(o.ruta ? archivos.filter((c) => c.ruta === o.ruta) : archivos) }
  })
}

/** Los commits de la rama actual que tocaron el archivo (los últimos `max`), con autor y cuánto cambió. */
export function commitsDe(raiz: string, id: string, ruta: string, max = 50): CommitDeArchivo[] {
  const d = conGit(raiz, id)
  if (!d || !hayHead(d)) return []
  const r = correr(d, ['--literal-pathspecs', 'log', `-${Math.max(1, Math.min(max, 200))}`, '--no-renames', '--no-ext-diff', '--no-textconv', '--format=%x01%H%x1f%h%x1f%P%x1f%an%x1f%ae%x1f%cI%x1f%s', '--numstat', '-z', 'HEAD', '--', ruta], { aunqueFalle: true })
  if (!r.ok) return []
  return leerLog(r.out).map(({ cab, cuentas }) => {
    const [hash, corto, padres, autor, correo, cuando, ...m] = cab.split('\x1f')
    const c = cuentas.find((x) => x.ruta === ruta)
    return { hash: hash!, corto: corto!, padre: padres?.split(' ').filter(Boolean)[0] ?? null, autor: autor!, correo: correo!, cuando: cuando!, mensaje: m.join(' '), mas: c?.mas ?? 0, menos: c?.menos ?? 0, ...(c?.binario ? { binario: true } : {}) }
  })
}

/** Todo lo de un archivo para la línea de tiempo: sus puntos de regreso y sus commits. */
export function lineaDeTiempo(raiz: string, id: string, ruta: unknown): LineaDeTiempo {
  const r = rutaDeHistorial(ruta)
  return { locales: puntos(raiz, id, { ruta: r }), git: commitsDe(raiz, id, r) }
}

/** El momento pedido, solo si es de verdad un punto de regreso (local) o un commit de la carpeta (git). */
function momento(d: string, fuente: unknown, ref: unknown): string {
  if (typeof ref !== 'string' || !HASH.test(ref) || (fuente !== 'local' && fuente !== 'git')) throw new GitError(tr('motor-linea-tiempo.momento_no_existe'))
  if (correr(d, ['cat-file', '-t', ref], { aunqueFalle: true }).out.trim() !== 'commit') throw new GitError(tr('motor-linea-tiempo.momento_no_existe'))
  if (fuente === 'local' && !(hayPuntos(d) && correr(d, ['merge-base', '--is-ancestor', ref, REF], { aunqueFalle: true }).ok)) throw new GitError(tr('motor-linea-tiempo.momento_no_existe'))
  return ref
}

/**
 * Cómo era el archivo en ese momento: `texto` null si todavía no existía (o ya se había borrado). `binario` si no es texto,
 * `grande` si pasa el tope: en los dos casos no se manda el contenido.
 */
export function contenidoEn(raiz: string, id: string, x: { ruta?: unknown; fuente?: unknown; ref?: unknown }): { ruta: string; texto: string | null; binario: boolean; grande: boolean } {
  const ruta = rutaDeHistorial(x.ruta)
  const d = conGit(raiz, id)
  if (!d) throw new GitError(tr('motor-linea-tiempo.momento_no_existe'))
  const ref = momento(d, x.fuente, x.ref)
  const spec = `${ref}:${ruta}`
  const s = correr(d, ['cat-file', '-s', spec], { aunqueFalle: true })
  if (!s.ok) return { ruta, texto: null, binario: false, grande: false }
  if (Number(s.out) > TOPE) return { ruta, texto: '', binario: false, grande: true }
  const b = correr(d, ['cat-file', 'blob', spec], { aunqueFalle: true }).out
  if (b.slice(0, 8000).includes('\0') || b.includes('\uFFFD')) return { ruta, texto: '', binario: true, grande: false }
  return { ruta, texto: b, binario: false, grande: false }
}

/**
 * «Restaurar contenido»: deja el archivo como estaba en ese momento. Sin seguir enlaces ni salir de la carpeta. Si en ese
 * momento no existía, no se toca nada (VS Code tampoco borra al restaurar). El punto de regreso de antes lo guarda el taller.
 */
export function restaurarArchivo(raiz: string, id: string, x: { ruta?: unknown; fuente?: unknown; ref?: unknown }): { ruta: string } {
  const c = contenidoEn(raiz, id, x)
  if (c.texto === null) throw new GitError(tr('motor-linea-tiempo.no_existia'))
  if (c.binario || c.grande) throw new GitError(tr('motor-linea-tiempo.no_restaurable'))
  const f = safeTarget(carpetaDe(raiz, id), c.ruta)
  if (existsSync(f) && !lstatSync(f).isFile()) throw new GitError(tr('motor-linea-tiempo.no_restaurable'))
  mkdirSync(dirname(f), { recursive: true })
  writeFileSync(f, c.texto)
  return { ruta: c.ruta }
}

/**
 * De estas rutas de la carpeta, las que Git ignora (las carpetas van con «/» al final, como las devuelve). Con el Git y
 * los ignorados de la persona, igual que `git status` y que VS Code. Sin Git, ninguna.
 */
export function ignoradas(dir: string, rutas: string[]): string[] {
  if (!rutas.length) return []
  try {
    if (!gitDirDe(dir)) return []
    const r = correr(dir, ['check-ignore', '-z', '--stdin'], { persona: true, entrada: rutas.filter((x) => x && !x.includes('\0')).join('\0') + '\0', aunqueFalle: true })
    return r.out.split('\0').filter(Boolean)
  } catch {
    return []
  }
}
