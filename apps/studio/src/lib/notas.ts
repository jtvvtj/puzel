/** «Notas de cada app»: las notas de la app elegida, para la página «Notas», los puntitos de los mapas y «Anotar». */
import { create } from 'zustand'
import { t } from '@/lib/idioma'
import { dejarBorrador } from './borrador-chat'
import { pedir } from './taller'

export type Ligada =
  | { tipo: 'app' }
  | { tipo: 'pieza'; nombre: string }
  | { tipo: 'infra'; id: string; nombre: string }
  | { tipo: 'archivo'; ruta: string; desde?: number; hasta?: number; texto?: string }
  | { tipo: 'pagina'; ruta: string }
export type Donde = { esta: true; desde: number; hasta: number; movida: boolean } | { esta: false; por: 'sin-archivo' | 'sin-renglones' }
export const COLORES_NOTA = ['amarillo', 'rosado', 'celeste', 'verde', 'naranjo'] as const
export type ColorNota = (typeof COLORES_NOTA)[number]
/** `color` puede faltar si el motor es de antes de los colores: se ve amarilla. */
export interface NotaT { id: string; texto: string; ligada: Ligada; estado: 'pendiente' | 'hecha'; color?: ColorNota; creada: string; cambiada: string; donde?: Donde }

interface S {
  app: string | null
  notas: NotaT[] | null
  error: string
  cargar: (app: string) => Promise<void>
  crear: (app: string, texto: string, ligada: Ligada, color?: ColorNota) => Promise<NotaT>
  cambiar: (app: string, id: string, x: { texto?: string; estado?: NotaT['estado']; color?: ColorNota }) => Promise<void>
  borrar: (app: string, id: string) => Promise<void>
}
export const useNotas = create<S>((set, get) => ({
  app: null,
  notas: null,
  error: '',
  cargar: async (app) => {
    if (get().app !== app) set({ app, notas: null, error: '' })
    try {
      const r = await pedir<{ notas: NotaT[] }>(`/apps/${app}/notas`)
      if (get().app === app) set({ notas: r.notas, error: '' })
    } catch (e) {
      if (get().app === app) set({ error: e instanceof Error ? e.message : t('pantalla-textos-lib.notas.error_leer') })
    }
  },
  crear: async (app, texto, ligada, color) => {
    const n = await pedir<NotaT>(`/apps/${app}/notas`, color ? { texto, ligada, color } : { texto, ligada })
    void get().cargar(app)
    return n
  },
  cambiar: async (app, id, x) => {
    await pedir(`/apps/${app}/notas/${id}/cambiar`, x)
    await get().cargar(app)
  },
  borrar: async (app, id) => {
    await pedir(`/apps/${app}/notas/${id}/borrar`, {})
    await get().cargar(app)
  },
}))

/** Cuántas notas pendientes tiene lo que cumpla `es`. */
export const pendientes = (notas: NotaT[] | null, es: (l: Ligada) => boolean) => notas?.filter((n) => n.estado === 'pendiente' && es(n.ligada)).length ?? 0

/** A qué va ligada, en palabras. */
export function ligadaEnPalabras(l: Ligada): string {
  if (l.tipo === 'pieza') return t('pantalla-textos-lib.notas.ligada.pieza', { nombre: l.nombre })
  if (l.tipo === 'infra') return t('pantalla-textos-lib.notas.ligada.infra', { nombre: l.nombre })
  if (l.tipo === 'pagina') return t('pantalla-textos-lib.notas.ligada.pagina', { ruta: l.ruta })
  if (l.tipo === 'archivo') return l.desde ? t(l.desde === l.hasta ? 'pantalla-textos-lib.notas.ligada.renglon_uno' : 'pantalla-textos-lib.notas.ligada.renglon_varios', { ruta: l.ruta, desde: l.desde, hasta: l.hasta }) : t('pantalla-textos-lib.notas.ligada.archivo', { ruta: l.ruta })
  return t('pantalla-textos-lib.notas.ligada.app')
}
/** Qué pasó con los renglones si el archivo cambió. Vacío si siguen donde estaban. */
export function dondeEnPalabras(n: NotaT): string {
  const d = n.donde
  if (!d) return ''
  if (!d.esta) return d.por === 'sin-archivo' ? t('pantalla-textos-lib.notas.donde.sin_archivo') : t('pantalla-textos-lib.notas.donde.sin_renglones')
  return d.movida ? t(d.desde === d.hasta ? 'pantalla-textos-lib.notas.donde.movido_uno' : 'pantalla-textos-lib.notas.donde.movido_varios', { desde: d.desde, hasta: d.hasta }) : ''
}

const guardar = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
  } catch {}
}
/** Lo deja anotado una sola vez para la página que se abre (el mapa, Archivos o tu app). */
export function tomarIr<T = string>(k: string, json = false): T | null {
  try {
    const v = localStorage.getItem(k)
    if (v === null) return null
    localStorage.removeItem(k)
    return (json ? JSON.parse(v) : v) as T
  } catch {
    return null
  }
}
export const IR = { mapa: 'puzel-ir-mapa', infra: 'puzel-ir-infra', renglon: (app: string) => `puzel-ir-renglon:${app}`, pagina: (app: string) => `puzel-ir-pagina:${app}` }

/** Abrir un archivo en «Archivos»: se suma a sus pestañas y queda a la vista. */
export function abrirEnArchivos(app: string, ruta: string) {
  const k = `puzel-pestanas:${app}`
  let antes: { pestanas: string[]; activa: string | null } = { pestanas: [], activa: null }
  try {
    antes = JSON.parse(localStorage.getItem(k) ?? 'null') ?? antes
  } catch {}
  const pestanas = antes.pestanas.includes(ruta) ? antes.pestanas : [...antes.pestanas, ruta].slice(-20)
  guardar(k, { pestanas, activa: ruta })
}

/** Lleva a lo ligado: la pieza en el mapa, el archivo en su renglón o la página en tu app. Devuelve a dónde ir. */
export function irA(app: string, n: NotaT): string | null {
  const l = n.ligada
  if (l.tipo === 'pieza') return (guardar(IR.mapa, l.nombre), '/mi/mapa')
  if (l.tipo === 'infra') return (guardar(IR.infra, l.id), '/mi/mapa-app')
  if (l.tipo === 'pagina') return (guardar(IR.pagina(app), l.ruta), '/')
  if (l.tipo === 'archivo') {
    abrirEnArchivos(app, l.ruta)
    const d = n.donde
    if (d?.esta) guardar(IR.renglon(app), { ruta: l.ruta, desde: d.desde, hasta: d.hasta })
    return '/archivos'
  }
  return null
}

/** «Pedírselo a la IA»: la nota queda escrita en el chat, con lo ligado, y la persona decide si la envía. */
export function pedirALaIa(app: string, n: NotaT): string {
  const l = n.ligada
  const partes = [n.texto]
  if (l.tipo === 'archivo') {
    const d = n.donde?.esta ? n.donde : null
    partes.push(`\nEs sobre el archivo ${l.ruta}${l.desde ? `, ${d ? (d.desde === d.hasta ? `renglón ${d.desde}` : `renglones ${d.desde} a ${d.hasta}`) : `renglones que estaban en ${l.desde} a ${l.hasta}`}` : ''}.`)
    if (l.texto) partes.push(`Esto decían:\n\`\`\`\n${l.texto.slice(0, 2500)}\n\`\`\``)
  } else if (l.tipo === 'pieza') partes.push(`\nEs sobre la parte «${l.nombre}» de mi app.`)
  else if (l.tipo === 'infra') partes.push(`\nEs sobre «${l.nombre}» de la arquitectura de mi app.`)
  else if (l.tipo === 'pagina') partes.push(`\nEs sobre la página ${l.ruta} de mi app.`)
  dejarBorrador(app, partes.join('\n'))
  return '/archivos'
}
