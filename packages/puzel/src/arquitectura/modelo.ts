/**
 * Donde se va armando la arquitectura: componentes e interacciones que se FUSIONAN si se ven dos veces (por id), con
 * todas sus evidencias y capas de origen.
 */
import type { Componente, Confianza, Evidencia, Interaccion, Nota, Origen, Protocolo, Ruta, Tabla } from './tipos'

const FUERZA: Origen[] = ['codigo', 'config', 'cuenta', 'persona', 'recomendado']
const CONF: Confianza[] = ['alta', 'media', 'baja']
export const masFuerte = (a: Origen, b: Origen): Origen => (FUERZA.indexOf(a) <= FUERZA.indexOf(b) ? a : b)
const masConfianza = (a: Confianza, b: Confianza): Confianza => (CONF.indexOf(a) <= CONF.indexOf(b) ? a : b)
const MAX_EV = 12
const clave = (e: Evidencia) => `${e.archivo}:${e.linea}`

export function juntarEvidencia(xs: Evidencia[], ys: Evidencia[]): Evidencia[] {
  const vistas = new Set(xs.map(clave))
  const out = [...xs]
  for (const y of ys) if (!vistas.has(clave(y)) && out.length < MAX_EV) (vistas.add(clave(y)), out.push(y))
  return out
}

export type NuevoComponente = Omit<Componente, 'origenes' | 'estado' | 'evidencia' | 'confianza' | 'origen'> & Partial<Pick<Componente, 'estado' | 'evidencia' | 'confianza' | 'origen'>>
export type NuevaInteraccion = Omit<Interaccion, 'id' | 'origenes' | 'estado' | 'confianza' | 'origen' | 'evidencia'> & Partial<Pick<Interaccion, 'estado' | 'confianza' | 'origen' | 'evidencia'>>

export class Modelo {
  componentes = new Map<string, Componente>()
  interacciones = new Map<string, Interaccion>()
  notas: Nota[] = []
  noSupe: string[] = []
  /** variables del IaC que reciben recursos hechos fuera de él (bucket «override», nombres de reglas…) */
  consolaIaC: Evidencia[] = []

  comp(x: NuevoComponente): Componente {
    const origen = x.origen ?? 'codigo'
    const ya = this.componentes.get(x.id)
    if (ya) {
      ya.evidencia = juntarEvidencia(ya.evidencia, (x.evidencia ?? []).map((e) => (e.origen ? e : { ...e, origen })))
      ya.origen = masFuerte(ya.origen, origen)
      if (!ya.origenes.includes(origen)) ya.origenes.push(origen)
      ya.confianza = masConfianza(ya.confianza, x.confianza ?? 'media')
      ya.tecnologia ??= x.tecnologia
      ya.proveedor ??= x.proveedor
      if (ya.proveedor && x.proveedor && !ya.proveedor.aws && x.proveedor.aws) ya.proveedor.aws = x.proveedor.aws
      if (x.secretos?.length) ya.secretos = [...new Set([...(ya.secretos ?? []), ...x.secretos])]
      if (x.detalle) ya.detalle = juntarDetalle(ya.detalle, x.detalle)
      if (x.cuenta) ya.cuenta ??= x.cuenta
      if (ya.estado === 'desconocido' && x.estado && x.estado !== 'desconocido') ya.estado = x.estado
      if (x.estado === 'prueba' || x.estado === 'falta') ya.estado = x.estado
      return ya
    }
    const c: Componente = {
      ...x,
      estado: x.estado ?? 'funciona',
      evidencia: juntarEvidencia([], (x.evidencia ?? []).map((e) => (e.origen ? e : { ...e, origen }))),
      confianza: x.confianza ?? 'media',
      origen,
      origenes: [origen],
    }
    this.componentes.set(x.id, c)
    return c
  }
  hay(id: string) {
    return this.componentes.has(id)
  }
  get(id: string) {
    return this.componentes.get(id)
  }
  /** Una interacción entre dos componentes que existen (si falta uno, no se dibuja). */
  unir(x: NuevaInteraccion): Interaccion | null {
    if (!this.hay(x.de) || !this.hay(x.a) || x.de === x.a) return null
    const id = `${x.de}->${x.a}:${x.protocolo}`
    const origen = x.origen ?? 'codigo'
    const ya = this.interacciones.get(id)
    if (ya) {
      ya.evidencia = juntarEvidencia(ya.evidencia, x.evidencia ?? [])
      if (ya.acceso !== x.acceso) ya.acceso = 'ambas'
      ya.origen = masFuerte(ya.origen, origen)
      if (!ya.origenes.includes(origen)) ya.origenes.push(origen)
      ya.confianza = masConfianza(ya.confianza, x.confianza ?? 'media')
      ya.nota ??= x.nota
      return ya
    }
    const estadoA = this.get(x.a)!.estado
    const i: Interaccion = { ...x, id, estado: x.estado ?? (estadoA === 'falta' || estadoA === 'prueba' ? estadoA : 'funciona'), evidencia: juntarEvidencia([], x.evidencia ?? []), confianza: x.confianza ?? 'media', origen, origenes: [origen] }
    this.interacciones.set(id, i)
    return i
  }
  nota(n: Nota) {
    if (!this.notas.some((x) => x.id === n.id)) this.notas.push(n)
  }
}

function juntarDetalle(a: Componente['detalle'] = {}, b: NonNullable<Componente['detalle']>): NonNullable<Componente['detalle']> {
  const rutas = juntar<Ruta>(a.rutas, b.rutas, (r) => `${r.metodo} ${r.ruta} ${r.archivo}`, 200)
  const tablas = juntar<Tabla>(a.tablas, b.tablas, (t) => t.nombre.toLowerCase(), 60)
  return {
    ...a,
    ...b,
    ...(rutas ? { rutas } : {}),
    ...(tablas ? { tablas } : {}),
    ...(a.colas || b.colas ? { colas: [...new Set([...(a.colas ?? []), ...(b.colas ?? [])])] } : {}),
    ...(a.tareas || b.tareas ? { tareas: juntar(a.tareas, b.tareas, (t) => `${t.nombre}|${t.cada ?? ''}`, 50) } : {}),
    ...(a.recursos || b.recursos ? { recursos: [...new Set([...(a.recursos ?? []), ...(b.recursos ?? [])])].slice(0, 40) } : {}),
    ...(a.puertos || b.puertos ? { puertos: [...new Set([...(a.puertos ?? []), ...(b.puertos ?? [])])] } : {}),
  }
}
function juntar<T>(a: T[] | undefined, b: T[] | undefined, k: (x: T) => string, max: number): T[] | undefined {
  if (!a && !b) return undefined
  const m = new Map<string, T>()
  for (const x of [...(a ?? []), ...(b ?? [])]) if (!m.has(k(x))) m.set(k(x), x)
  return [...m.values()].slice(0, max)
}

export type { Protocolo }
