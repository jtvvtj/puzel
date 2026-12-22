/**
 * Proyectos del canvas guardados en IndexedDB (Dexie): varios proyectos con nombre,
 * lista / abrir / renombrar / duplicar / borrar, y el último abierto se recuerda.
 *
 * - Si IndexedDB no está disponible (modo privado estricto, sandbox) se usa localStorage como
 *   respaldo; si tampoco hay, todo queda en memoria (se pierde al recargar, pero no rompe).
 * - Migra el proyecto único de la versión anterior (`puzel:canvas:v1` en localStorage).
 * - Lo guardado NO es confiable (otra pestaña, extensiones, import): quien carga un proyecto
 *   debe pasarlo por `sanitizeData` antes de dárselo a Puck.
 */
import Dexie, { type Table } from 'dexie'
import { t } from '@/lib/idioma'

export interface CanvasProject {
  id: string
  name: string
  /** Data de Puck (sin sanear) */
  data: unknown
  /** ancho del viewport con que se dejó (para reabrir igual) */
  viewport?: number | '100%'
  template?: string
  /** diseño del canvas libre (sin sanear) */
  free?: unknown
  /** modo con que se dejó: libre (por defecto en proyectos nuevos) o estructura */
  mode?: 'free' | 'structure'
  createdAt: number
  updatedAt: number
}

export type ProjectSummary = Omit<CanvasProject, 'data' | 'free'> & { blocks: number }

const LEGACY_KEY = 'puzel:canvas:v1'
const CURRENT_KEY = 'puzel:canvas:current'
const FALLBACK_KEY = 'puzel:canvas:projects:v1'
export const MAX_NAME = 80

class CanvasDb extends Dexie {
  projects!: Table<CanvasProject, string>
  constructor() {
    // nombre de antes de llamarse Puzel: cambiarlo dejaría sin datos a quien ya los tiene guardados
    super('tgh-canvas')
    this.version(1).stores({ projects: 'id, updatedAt, name' })
  }
}

/* ───────────── backends ───────────── */

interface Backend {
  all(): Promise<CanvasProject[]>
  get(id: string): Promise<CanvasProject | undefined>
  put(p: CanvasProject): Promise<void>
  delete(id: string): Promise<void>
}

const ls = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v)
      return true
    } catch {
      return false
    }
  },
  del: (k: string) => {
    try {
      localStorage.removeItem(k)
    } catch {
      /* nada */
    }
  },
}

function dexieBackend(db: CanvasDb): Backend {
  return {
    all: () => db.projects.toArray(),
    get: (id) => db.projects.get(id),
    put: async (p) => void (await db.projects.put(p)),
    delete: (id) => db.projects.delete(id),
  }
}

/** localStorage (o memoria si no hay) con todos los proyectos en una sola clave. */
function storageBackend(): Backend {
  let mem: Record<string, CanvasProject> = {}
  const read = (): Record<string, CanvasProject> => {
    const raw = ls.get(FALLBACK_KEY)
    if (!raw) return mem
    try {
      const v = JSON.parse(raw) as unknown
      return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, CanvasProject>) : mem
    } catch {
      return mem
    }
  }
  const write = (all: Record<string, CanvasProject>) => {
    mem = all
    ls.set(FALLBACK_KEY, JSON.stringify(all))
  }
  return {
    all: async () => Object.values(read()),
    get: async (id) => (Object.hasOwn(read(), id) ? read()[id] : undefined),
    put: async (p) => write({ ...read(), [p.id]: p }),
    delete: async (id) => {
      const all = read()
      delete all[id]
      write(all)
    },
  }
}

let backend: Promise<Backend> | null = null
function getBackend(): Promise<Backend> {
  backend ??= (async () => {
    try {
      if (typeof indexedDB === 'undefined') throw new Error('sin IndexedDB')
      const db = new CanvasDb()
      await db.open()
      return dexieBackend(db)
    } catch {
      return storageBackend()
    }
  })()
  return backend
}

/* ───────────── validación mínima de lo leído ───────────── */

const isProject = (v: unknown): v is CanvasProject => {
  if (!v || typeof v !== 'object') return false
  const p = v as Record<string, unknown>
  return typeof p.id === 'string' && typeof p.name === 'string' && typeof p.updatedAt === 'number'
}

export const cleanName = (s: unknown, fallback = t('pantalla-lienzo.proyecto.sin_titulo')) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, MAX_NAME) : '') || fallback

const countBlocks = (v: unknown): number => {
  if (Array.isArray(v)) return v.reduce<number>((n, x) => n + countBlocks(x), 0)
  if (!v || typeof v !== 'object') return 0
  const o = v as Record<string, unknown>
  let n = typeof o.type === 'string' && o.props ? 1 : 0
  const props = (o.props ?? (Array.isArray(o.content) ? { content: o.content } : null)) as Record<string, unknown> | null
  if (props) for (const val of Object.values(props)) if (Array.isArray(val)) n += countBlocks(val)
  return n
}

export const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`)

/* ───────────── API ───────────── */

export async function listProjects(): Promise<ProjectSummary[]> {
  const all = (await (await getBackend()).all()).filter(isProject)
  return all
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map(({ data, free, ...rest }) => ({
      ...rest,
      name: cleanName(rest.name),
      // en modo libre cuenta los elementos de la mesa
      blocks: rest.mode === 'free' ? ((free as { elements?: unknown[] })?.elements?.length ?? 0) : countBlocks((data as { content?: unknown })?.content),
    }))
}

export async function getProject(id: string): Promise<CanvasProject | null> {
  const p = await (await getBackend()).get(id)
  return isProject(p) ? { ...p, name: cleanName(p.name) } : null
}

export async function createProject(name: string, data: unknown, extra: Partial<Pick<CanvasProject, 'viewport' | 'template' | 'free' | 'mode'>> = {}): Promise<CanvasProject> {
  const now = Date.now()
  const p: CanvasProject = { id: newId(), name: cleanName(name), data, createdAt: now, updatedAt: now, ...extra }
  await (await getBackend()).put(p)
  setCurrentProjectId(p.id)
  return p
}

/** Guarda cambios de un proyecto existente (data, diseño libre, modo, nombre o viewport). */
export async function updateProject(id: string, patch: Partial<Pick<CanvasProject, 'data' | 'name' | 'viewport' | 'free' | 'mode'>>): Promise<void> {
  const b = await getBackend()
  const prev = await b.get(id)
  if (!isProject(prev)) return
  await b.put({ ...prev, ...patch, ...(patch.name !== undefined ? { name: cleanName(patch.name) } : {}), updatedAt: Date.now() })
}

export async function duplicateProject(id: string): Promise<CanvasProject | null> {
  const p = await getProject(id)
  if (!p) return null
  return createProject(t('pantalla-lienzo.proyecto.copia', { nombre: p.name }).slice(0, MAX_NAME), p.data, { viewport: p.viewport, template: p.template, free: p.free, mode: p.mode })
}

export async function deleteProject(id: string): Promise<void> {
  await (await getBackend()).delete(id)
  if (getCurrentProjectId() === id) ls.del(CURRENT_KEY)
}

export const getCurrentProjectId = () => ls.get(CURRENT_KEY)
export const setCurrentProjectId = (id: string) => void ls.set(CURRENT_KEY, id)

/**
 * Proyecto con el que abre el canvas: el pedido (?project=), el último abierto, el más
 * reciente, el migrado de la versión anterior o uno nuevo vacío.
 */
export async function openInitialProject(requested: string | undefined, empty: unknown): Promise<CanvasProject> {
  for (const id of [requested, getCurrentProjectId()]) {
    if (!id) continue
    const p = await getProject(id)
    if (p) {
      setCurrentProjectId(p.id)
      return p
    }
  }
  const list = await listProjects()
  if (list.length) {
    const p = await getProject(list[0]!.id)
    if (p) {
      setCurrentProjectId(p.id)
      return p
    }
  }
  const legacy = ls.get(LEGACY_KEY)
  if (legacy) {
    try {
      const data = JSON.parse(legacy) as unknown
      const p = await createProject(t('pantalla-lienzo.proyecto.nombre'), data)
      ls.del(LEGACY_KEY)
      return p
    } catch {
      /* JSON corrupto: se ignora */
    }
  }
  return createProject(t('pantalla-lienzo.proyecto.nombre'), empty)
}
