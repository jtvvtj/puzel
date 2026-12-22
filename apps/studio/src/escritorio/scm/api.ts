/**
 * Habla con el motor del «Control de código fuente» (docs/scm/contrato.md): `GET/POST /apps/<id>/scm/<accion>`.
 * Mientras el motor no tenga una ruta nueva (404), se usa la vieja equivalente (`/apps/<id>/cambios`, `commit`, …) y se
 * convierte a `EstadoScm`, para que la vista funcione igual; cuando el motor la tenga, se usa sola.
 */
import { useIdioma } from '@/lib/idioma'
import type { Cambio, EstadoArchivo, EstadoScm, Grupo, Letra, Rama, Stash } from './tipos'

export class ErrorScm extends Error {
  constructor(m: string, readonly status: number) {
    super(m)
  }
}
async function llamar<T>(ruta: string, cuerpo?: object): Promise<T> {
  const r = await fetch(`/__puzel/taller${ruta}`, { method: cuerpo ? 'POST' : 'GET', headers: { 'x-puzel-action': 'taller', 'x-puzel-idioma': useIdioma.getState().idioma, 'content-type': 'application/json' }, body: cuerpo && JSON.stringify(cuerpo) }).catch(() => null)
  const j = (await r?.json().catch(() => null)) as (T & { error?: string }) | null
  if (!r?.ok || !j) throw new ErrorScm(j?.error ?? 'El Studio no responde. Revisa que siga abierto en tu computador.', r?.status ?? 0)
  return j
}
const qs = (q: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])).toString()
  return p ? `?${p}` : ''
}
/** Qué rutas nuevas no existen todavía en el motor (se aprenden con el primer 404). */
const faltan = new Set<string>()

export async function leerScm<T>(id: string, accion: string, q: Record<string, string | number | undefined> = {}): Promise<T> {
  if (!faltan.has(accion)) {
    try {
      return await llamar<T>(`/apps/${id}/scm/${accion}${qs(q)}`)
    } catch (e) {
      if (!(e instanceof ErrorScm && e.status === 404 && VIEJAS_LEER[accion])) throw e
      faltan.add(accion)
    }
  }
  const v = VIEJAS_LEER[accion]
  if (!v) throw new ErrorScm('', 404)
  return (await v(id, q)) as T
}
export async function hacerScm(id: string, accion: string, cuerpo: object = {}): Promise<EstadoScm> {
  if (!faltan.has(accion)) {
    try {
      return await llamar<EstadoScm>(`/apps/${id}/scm/${accion}`, cuerpo)
    } catch (e) {
      if (!(e instanceof ErrorScm && e.status === 404)) throw e
      faltan.add(accion)
    }
  }
  const v = VIEJAS_HACER[accion]
  if (!v) throw new ErrorScm('', 404)
  return v(id, cuerpo as Record<string, unknown>)
}

// ── Lo viejo, convertido al contrato ─────────────────────────────────────────────────────────────────────────────────
interface EntradaVieja { ruta: string; letra: 'M' | 'U' | 'A' | 'D' | 'R' | 'C'; antes?: string; secreto: boolean }
interface EstadoViejo {
  repo: boolean; rama: string | null; ramas: string[]; upstream: string | null; remoto: string | null; remotos: string[]
  adelante: number; atras: number; sinSubir: number; preparados: EntradaVieja[]; cambios: EntradaVieja[]; choques: EntradaVieja[]
  archivos: unknown[]; stashes: number; aMedias: boolean
}
/** Los internos, como los marca el motor nuevo (contrato, «Internos»). */
export const esInterno = (r: string) => /^(\.puzel|\.opencode|\.claude)(\/|$)|^(opencode\.json|\.mcp\.json)$/.test(r)
const ESTADO_INDICE: Record<string, EstadoArchivo> = { M: 'INDEX_MODIFIED', A: 'INDEX_ADDED', D: 'INDEX_DELETED', R: 'INDEX_RENAMED', U: 'INDEX_ADDED', C: 'INDEX_COPIED' }
const ESTADO_ARBOL: Record<string, EstadoArchivo> = { M: 'MODIFIED', D: 'DELETED', U: 'UNTRACKED', A: 'INTENT_TO_ADD', R: 'MODIFIED', C: 'MODIFIED' }
const cambio = (a: EntradaVieja, grupo: Grupo): Cambio => {
  const letra: Letra = grupo === 'merge' ? '!' : a.letra === 'C' ? 'M' : (a.letra as Letra)
  const estado: EstadoArchivo = grupo === 'merge' ? 'BOTH_MODIFIED' : grupo === 'indice' ? ESTADO_INDICE[a.letra]! : ESTADO_ARBOL[a.letra]!
  return { ruta: a.ruta, ...(a.antes ? { antes: a.antes } : {}), grupo, letra, estado, interno: esInterno(a.ruta), secreto: a.secreto, mas: null, menos: null, binario: false }
}
export function desdeViejo(v: EstadoViejo): EstadoScm {
  const grupos: Record<Grupo, Cambio[]> = {
    merge: v.choques.map((a) => cambio(a, 'merge')),
    indice: v.preparados.map((a) => cambio(a, 'indice')),
    arbol: v.cambios.filter((a) => a.letra !== 'U').map((a) => cambio(a, 'arbol')),
    sinSeguir: v.cambios.filter((a) => a.letra === 'U').map((a) => cambio(a, 'sinSeguir')),
  }
  const todos = Object.values(grupos).flat()
  const [remoto, ...rama] = (v.upstream ?? '').split('/')
  return {
    repo: v.repo, rama: v.rama, head: v.ramas.length || v.sinSubir ? { hash: '', corto: '', asunto: '' } : null,
    upstream: v.upstream ? { remoto: remoto!, rama: rama.join('/'), nombre: v.upstream } : null,
    adelante: v.adelante, atras: v.atras, sinSubir: v.sinSubir,
    remotos: v.remotos.map((n) => ({ nombre: n, url: n === 'origin' ? (v.remoto ?? '') : '' })),
    grupos, conteo: todos.filter((c) => !c.interno).length, internos: todos.filter((c) => c.interno).length, stashes: v.stashes,
    operacion: v.aMedias ? 'fusion' : null, mensajeSugerido: '', ultimoMensaje: '',
  }
}
const viejo = async (id: string, que: string, cuerpo?: object) => desdeViejo(await llamar<EstadoViejo>(`/apps/${id}/${que}`, cuerpo))
const rutas = (x: Record<string, unknown>) => (Array.isArray(x.rutas) ? { rutas: x.rutas } : {})
const VIEJAS_HACER: Record<string, (id: string, x: Record<string, unknown>) => Promise<EstadoScm>> = {
  almacenar: (id, x) => viejo(id, 'preparar', rutas(x)),
  quitar: (id, x) => viejo(id, 'quitar', rutas(x)),
  descartar: (id, x) => viejo(id, 'descartar', rutas(x)),
  confirmar: (id, x) => viejo(id, 'commit', { mensaje: x.mensaje }),
  'deshacer-confirmacion': (id) => viejo(id, 'deshacer-commit', {}),
  'rama-crear': (id, x) => viejo(id, 'rama', { nombre: x.nombre, crear: true }),
  'rama-cambiar': (id, x) => viejo(id, 'rama', { nombre: x.nombre }),
  'rama-borrar': (id, x) => viejo(id, 'borrar-rama', { nombre: x.nombre }),
  sincronizar: (id) => viejo(id, 'sincronizar', {}),
  subir: (id) => viejo(id, 'subir', {}),
  publicar: (id) => viejo(id, 'subir', {}),
  bajar: (id) => viejo(id, 'bajar', {}),
  traer: (id) => viejo(id, 'traer', {}),
  'stash-guardar': (id) => viejo(id, 'stash', { que: 'guardar' }),
  'stash-aplicar': (id) => viejo(id, 'stash', { que: 'aplicar' }),
  'stash-sacar': (id) => viejo(id, 'stash', { que: 'sacar' }),
  'remoto-agregar': (id, x) => viejo(id, 'remoto', { nombre: x.nombre, url: x.url }),
  resolver: (id, x) => viejo(id, 'resolver', { ruta: x.ruta, cual: x.cual }),
}
const VIEJAS_LEER: Record<string, (id: string, q: Record<string, string | number | undefined>) => Promise<unknown>> = {
  estado: async (id, q) => desdeViejo(await llamar<EstadoViejo>(`/apps/${id}/cambios${q.traer ? '?traer=1' : ''}`)),
  salida: (id) => llamar<{ texto: string }>(`/apps/${id}/git-salida`),
  ramas: async (id): Promise<{ ramas: Rama[]; actual: string | null }> => {
    const v = await llamar<EstadoViejo>(`/apps/${id}/cambios`)
    return { actual: v.rama, ramas: v.ramas.map((n) => ({ nombre: n, completo: `refs/heads/${n}`, tipo: 'local', hash: '', asunto: '', cuando: '', actual: n === v.rama })) }
  },
  stashes: async (id): Promise<{ stashes: Stash[] }> => {
    const v = await llamar<EstadoViejo>(`/apps/${id}/cambios`)
    return { stashes: Array.from({ length: v.stashes }, (_, i) => ({ indice: i, ref: `stash@{${i}}`, mensaje: `stash@{${i}}`, rama: '', cuando: '', hash: '' })) }
  },
}
