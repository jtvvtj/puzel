/**
 * Apps de la persona que no hizo Puzel: se abren donde están (no se mueven ni se copian). Puzel solo anota la carpeta en
 * <raiz>/.puzel/abiertas.json; quitarla de la lista nunca borra la carpeta.
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve, sep } from 'node:path'

export interface Abierta { id: string; ruta: string; nombre: string; creado: string }
const archivo = (raiz: string) => join(raiz, '.puzel', 'abiertas.json')
const ID = /^[a-z0-9][a-z0-9-]{0,60}$/

export function abiertas(raiz: string): Abierta[] {
  try {
    const x = JSON.parse(readFileSync(archivo(raiz), 'utf8')) as Abierta[]
    return Array.isArray(x) ? x.filter((a) => a && ID.test(String(a.id)) && typeof a.ruta === 'string' && a.ruta.startsWith('/')) : []
  } catch {
    return []
  }
}
export const abiertaDe = (raiz: string, id: string): Abierta | null => abiertas(raiz).find((a) => a.id === id) ?? null
/** La carpeta de una app: la anotada si es de afuera, o la de siempre dentro de ~/Puzel. */
export const carpetaDe = (raiz: string, id: string): string => abiertaDe(raiz, id)?.ruta ?? join(raiz, id)

const dentroDe = (p: string, de: string) => p === de || p.startsWith(de.endsWith(sep) ? de : de + sep)
/** Que no sea todo el disco, tu carpeta personal entera ni carpetas del sistema. */
export function carpetaValida(pedida: string, raiz: string): string {
  if (typeof pedida !== 'string' || !pedida.startsWith('/') || pedida.length > 500) throw new Error('Elige una carpeta.')
  const p0 = resolve(pedida)
  if (!existsSync(p0)) throw new Error('Esa carpeta no existe.')
  if (lstatSync(p0).isSymbolicLink()) throw new Error('Esa carpeta es un enlace a otra. Abre la carpeta de verdad.')
  const p = realpathSync(p0)
  if (!statSync(p).isDirectory()) throw new Error('Eso es un archivo, no una carpeta.')
  const casa = realpathSync(homedir())
  const r = existsSync(raiz) ? realpathSync(raiz) : resolve(raiz)
  if (dentroDe(p, r) || dentroDe(r, p)) throw new Error('Esa es la carpeta de Puzel. Tus apps de Puzel ya aparecen en la lista.')
  const win = /^\/mnt\/[a-z]\/(.+)$/.exec(p)
  const enCasa = dentroDe(p, casa) && p !== casa && !/^\.[^/]*$/.test(p.slice(casa.length + 1).split('/')[0]!)
  const enWindows = !!win && !/^(windows|program files( \(x86\))?|programdata|\$recycle\.bin)(\/|$)/i.test(win[1]!) && !/^users(\/[^/]+)?$/i.test(win[1]!) && !/^users\/[^/]+\/appdata(\/|$)/i.test(win[1]!) && !/^users\/[^/]+\/\./i.test(win[1]!) && !/^users\/[^/]+\/(documents|desktop|downloads|onedrive[^/]*|escritorio|documentos|descargas)$/i.test(win[1]!)
  if (!enCasa && !enWindows) throw new Error('Esa carpeta es muy grande o es del sistema. Elige la carpeta de una app.')
  return p
}

export function anotar(raiz: string, pedida: string, nombre?: string): Abierta {
  const ruta = carpetaValida(pedida, raiz)
  const hay = abiertas(raiz)
  const ya = hay.find((a) => a.ruta === ruta)
  if (ya) return ya
  const base = (basename(ruta).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'app').slice(0, 50)
  let id = base
  for (let i = 2; existsSync(join(raiz, id)) || hay.some((a) => a.id === id) || !ID.test(id); i++) id = `${base}-${i}`.replace(/^-/, 'a-')
  const a: Abierta = { id, ruta, nombre: (nombre || basename(ruta)).slice(0, 60), creado: new Date().toISOString() }
  guardar(raiz, [...hay, a])
  return a
}
export const quitar = (raiz: string, id: string) => guardar(raiz, abiertas(raiz).filter((a) => a.id !== id))
function guardar(raiz: string, lista: Abierta[]) {
  const f = archivo(raiz)
  mkdirSync(dirname(f), { recursive: true })
  writeFileSync(`${f}.tmp`, JSON.stringify(lista, null, 2))
  renameSync(`${f}.tmp`, f)
}
