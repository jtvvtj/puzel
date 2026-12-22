/**
 * Las decoraciones de Git en el árbol de archivos, como el Explorador de VS Code (extensions/git: decorationProvider.ts y
 * Resource en repository.ts; src/vs/workbench/services/decorations/browser/decorationsService.ts):
 * - el nombre con el color `gitDecoration.*` de su estado, y la letra a la derecha (M, U, A, D, R, C, T, !);
 * - las carpetas que tienen algo cambiado adentro toman el color del primero (en orden de ruta) y llevan un punto
 *   (codicon circle-filled, al 40 %) con el tooltip «Contiene elementos resaltados»; los borrados no se propagan;
 * - lo que Git ignora va en gris, sin letra (y lo de adentro de una carpeta ignorada también);
 * - se juntan como VS Code: índice, después sin seguir, después árbol de trabajo, después conflictos (gana el último).
 */
import { t as tr } from '@/lib/idioma'
import type { Cambio, EstadoArchivo } from './tipos'

/** El color, por su id de VS Code (las variables CSS están en decoraciones-git.css). */
export type ColorGit = 'added' | 'modified' | 'deleted' | 'renamed' | 'untracked' | 'ignored' | 'stageModified' | 'stageDeleted' | 'conflicting' | 'submodule'
export const VARIABLE: Record<ColorGit, string> = {
  added: '--git-added', modified: '--git-modified', deleted: '--git-deleted', renamed: '--git-renamed', untracked: '--git-untracked',
  ignored: '--git-ignored', stageModified: '--git-stage-modified', stageDeleted: '--git-stage-deleted', conflicting: '--git-conflicting', submodule: '--git-submodule',
}
export interface Deco { letra?: string; color: ColorGit; tachado: boolean; propaga: boolean; tooltip: string }

const CONFLICTOS: EstadoArchivo[] = ['BOTH_DELETED', 'ADDED_BY_US', 'DELETED_BY_THEM', 'ADDED_BY_THEM', 'DELETED_BY_US', 'BOTH_ADDED', 'BOTH_MODIFIED']
/** Resource.getStatusLetter */
export function letraDe(e: EstadoArchivo): string {
  switch (e) {
    case 'INDEX_MODIFIED': case 'MODIFIED': return 'M'
    case 'INDEX_ADDED': case 'INTENT_TO_ADD': return 'A'
    case 'INDEX_DELETED': case 'DELETED': return 'D'
    case 'INDEX_RENAMED': case 'INTENT_TO_RENAME': return 'R'
    case 'TYPE_CHANGED': return 'T'
    case 'UNTRACKED': return 'U'
    case 'IGNORED': return 'I'
    case 'INDEX_COPIED': return 'C'
    default: return '!'
  }
}
/** Resource.getStatusColor */
export function colorDe(e: EstadoArchivo): ColorGit {
  switch (e) {
    case 'INDEX_MODIFIED': return 'stageModified'
    case 'MODIFIED': case 'TYPE_CHANGED': return 'modified'
    case 'INDEX_DELETED': return 'stageDeleted'
    case 'DELETED': return 'deleted'
    case 'INDEX_ADDED': case 'INTENT_TO_ADD': return 'added'
    case 'INDEX_COPIED': case 'INDEX_RENAMED': case 'INTENT_TO_RENAME': return 'renamed'
    case 'UNTRACKED': return 'untracked'
    case 'IGNORED': return 'ignored'
    default: return 'conflicting'
  }
}
/** Resource.getStatusText, con el texto del paquete de idioma de VS Code. */
export const textoDe = (e: EstadoArchivo) => tr(`pantalla-linea-tiempo.estado.${e.toLowerCase()}`)

/** Resource.resourceDecoration (+ strikeThrough): la letra, el color, si va tachado y si se propaga a las carpetas. */
export function decoDe(e: EstadoArchivo): Deco {
  return {
    letra: letraDe(e), color: colorDe(e), tooltip: textoDe(e),
    tachado: ['DELETED', 'BOTH_DELETED', 'DELETED_BY_THEM', 'DELETED_BY_US', 'INDEX_DELETED'].includes(e),
    propaga: e !== 'DELETED' && e !== 'INDEX_DELETED',
  }
}

/** Una entrada de la lista de cambios, venga del contrato nuevo (`Cambio`) o del panel de antes (letra y grupo). */
export interface Entrada { ruta: string; antes?: string; estado: EstadoArchivo; grupo: 'indice' | 'sinSeguir' | 'arbol' | 'merge' }
/** Del estado de antes (`/apps/<id>/cambios`: preparados, cambios, choques, con la letra). */
export function desdeEstadoViejo(e: { preparados: { ruta: string; letra: string; antes?: string }[]; cambios: { ruta: string; letra: string }[]; choques: { ruta: string }[] } | undefined): Entrada[] {
  if (!e) return []
  const indice: Record<string, EstadoArchivo> = { M: 'INDEX_MODIFIED', A: 'INDEX_ADDED', D: 'INDEX_DELETED', R: 'INDEX_RENAMED', C: 'INDEX_COPIED', U: 'INDEX_ADDED' }
  const arbol: Record<string, EstadoArchivo> = { M: 'MODIFIED', D: 'DELETED', A: 'INTENT_TO_ADD', R: 'INTENT_TO_RENAME', T: 'TYPE_CHANGED' }
  return [
    ...e.preparados.map((a) => ({ ruta: a.ruta, ...(a.antes ? { antes: a.antes } : {}), estado: indice[a.letra] ?? 'INDEX_MODIFIED', grupo: 'indice' as const })),
    ...e.cambios.map((a) => (a.letra === 'U' ? { ruta: a.ruta, estado: 'UNTRACKED' as const, grupo: 'sinSeguir' as const } : { ruta: a.ruta, estado: arbol[a.letra] ?? 'MODIFIED', grupo: 'arbol' as const })),
    ...e.choques.map((a) => ({ ruta: a.ruta, estado: 'BOTH_MODIFIED' as const, grupo: 'merge' as const })),
  ]
}
/** Del contrato nuevo (`EstadoScm.grupos`). Los internos de Puzel no se decoran (el árbol no los muestra). */
export function desdeGrupos(g: Partial<Record<Entrada['grupo'], Cambio[]>> | undefined): Entrada[] {
  if (!g) return []
  return (['indice', 'sinSeguir', 'arbol', 'merge'] as const).flatMap((k) => (g[k] ?? []).filter((c) => !c.interno).map((c) => ({ ruta: c.ruta, ...(c.antes ? { antes: c.antes } : {}), estado: c.estado, grupo: k })))
}

export interface Mapa { archivos: Map<string, Deco>; ignorados: Set<string> }
/** GitDecorationProvider.onDidRunGitStatus: índice, sin seguir, árbol y conflictos, en ese orden (gana el último). */
export function armarMapa(entradas: Entrada[], ignorados: Iterable<string> = []): Mapa {
  const archivos = new Map<string, Deco>()
  for (const k of ['indice', 'sinSeguir', 'arbol', 'merge'] as const) {
    for (const e of entradas.filter((x) => x.grupo === k)) {
      const d = decoDe(e.estado)
      archivos.set(e.ruta, d)
      // el renombrado también decora el nombre nuevo (VS Code: resourceUri)
      if (e.antes && (e.estado === 'INDEX_RENAMED' || e.estado === 'INTENT_TO_RENAME')) archivos.set(e.antes, d)
    }
  }
  return { archivos, ignorados: new Set([...ignorados].map((r) => r.replace(/\/$/, ''))) }
}

const IGNORADO: Deco = { color: 'ignored', tachado: false, propaga: false, tooltip: '' }
const ignorado = (m: Mapa, ruta: string) => {
  const ps = ruta.split('/')
  return ps.some((_, i) => m.ignorados.has(ps.slice(0, i + 1).join('/')))
}
/** Orden del árbol de búsqueda de VS Code (TernarySearchTree): segmento por segmento. */
const porSegmentos = (a: string, b: string) => {
  const x = a.split('/')
  const y = b.split('/')
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i]! < y[i]! ? -1 : 1
  return x.length - y.length
}

export interface DecoArbol { color?: ColorGit; letra?: string; tachado: boolean; burbuja: boolean; tooltip: string }
/**
 * Cómo se pinta una fila del árbol. Archivo: su decoración (o gris si Git lo ignora). Carpeta: si está ignorada, gris; si
 * no, el color del primer cambio de adentro que se propaga, con el punto («Contiene elementos resaltados»).
 */
export function decoArbol(m: Mapa, ruta: string, carpeta: boolean): DecoArbol | null {
  if (ignorado(m, ruta)) return { color: IGNORADO.color, tachado: false, burbuja: false, tooltip: textoDe('IGNORED') }
  if (!carpeta) {
    const d = m.archivos.get(ruta)
    return d ? { color: d.color, ...(d.letra ? { letra: d.letra } : {}), tachado: d.tachado, burbuja: false, tooltip: d.tooltip } : null
  }
  const pre = `${ruta}/`
  const hijos = [...m.archivos].filter(([r, d]) => d.propaga && r.startsWith(pre)).sort(([a], [b]) => porSegmentos(a, b))
  if (!hijos.length) return null
  return { color: hijos[0]![1].color, tachado: false, burbuja: true, tooltip: tr('pantalla-linea-tiempo.estado.contiene') }
}

/** files.exclude de VS Code por defecto: lo que el Explorador no muestra. */
export const EXCLUIDOS = /(^|\/)(\.git|\.svn|\.hg|\.DS_Store|Thumbs\.db)$/
export const seMuestra = (ruta: string) => !EXCLUIDOS.test(ruta)
