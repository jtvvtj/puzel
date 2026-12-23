/** Dos IA en equipo, del lado de la pantalla: lo que contesta el motor (packages/puzel/src/equipo) y las cuentas simples para mostrarlo. */
import type { Opciones, Resumen } from './taller'

export type Papel = 'a' | 'b'
/** rotacion: se turnan. orquestacion: una piensa y la otra escribe */
export type Forma = 'rotacion' | 'orquestacion'
/** Las que se ofrecen. «orquestacion» está hecha y probada, pero al medirla en una tienda no ahorró cupo: se ofrece cuando ahorre. */
export const FORMAS: readonly Forma[] = ['rotacion']
export type EstadoEquipo = 'planificando' | 'por_aprobar' | 'trabajando' | 'esperando' | 'pausada' | 'terminada' | 'detenida'
export type Que = 'planificar' | 'hacer' | 'revisar' | 'corregir'
export interface Cupo { usado?: number; vuelve?: number; ventana?: number; agotado: boolean; corte?: number }
export interface IaEquipo { agente: string; modelo: string; nombre: string; /** null: el servicio no lo dice */ cupo: Cupo | null; disponible: boolean }
export interface Intento { que: Que; quien: Papel; empezo: number; termino: number; archivos: string[]; compila: boolean | null; costo: number; final: string; nota: string; resultado: string; /** se revisaron varias juntas: sus números */ grupo?: number[] }
export interface Tarea {
  id: number
  titulo: string
  que: string
  resumen?: string
  noTocar: string[]
  comoSeSabe: string
  delicada: boolean
  necesita: number[]
  estado: 'por_hacer' | 'en_curso' | 'sin_revisar' | 'aprobada' | 'devuelta'
  intentos: Intento[]
  archivos: string[]
  devuelta?: string
  porPersona?: boolean
  mia?: boolean
}
export interface Equipo {
  estado: EstadoEquipo
  pedido: string
  forma: Forma
  nueva: boolean
  a: IaEquipo
  b: IaEquipo
  opciones: { tope: number; delicadasConB: boolean; retomarSola: boolean }
  motivo: { clave: string; tarea?: number; nota?: string } | null
  porque: string
  tareas: Tarea[]
  plan: Intento[]
  enCurso: { que: Que; quien: Papel; tarea?: number; tareas?: number[]; empezo: number } | null
  espera: number | null
  costo: number
  hastaCosto: number
  andando: boolean
  ahora: string
  parando: string | null
  porRevisar: number
}
/** Lo que trae cada app de la lista. */
export interface ResumenEquipo { estado: EstadoEquipo; andando: boolean; hechas: number; de: number; motivo: string | null; porque: string; espera: number | null; retomarSola: boolean }

export type Quien = Opciones['constructores'][number]
const cupoDe = (q: Quien) => q.cupo ?? q.agente
/** Las que sirven de repuesto: gastan de otro cupo. Dos del mismo se acabarían juntas. */
export const deOtroCupo = (quienes: Quien[], a: Quien | undefined) => (a ? quienes.filter((q) => cupoDe(q) !== cupoDe(a)) : [])
/** La que se propone de repuesto: mejor de otro programa, que no comparte ni cuenta ni fallas con la principal. */
export const propuesta = (otras: Quien[], a: Quien | undefined) => otras.find((q) => q.agente !== a?.agente) ?? otras[0]
/** Los topes que se ofrecen, con el de Ajustes entre ellos. */
export const topes = (elDeSiempre: number) => [...new Set([0.5, 1, 2, 5, 10, 20, elDeSiempre])].sort((x, y) => x - y)

export const vivo = (e: { estado: EstadoEquipo } | null | undefined): boolean => !!e && e.estado !== 'terminada' && e.estado !== 'detenida'
/** No sigue hasta que la persona haga algo. Si lo pausó ella, ya lo sabe. */
export const teNecesita = (e: ResumenEquipo | null | undefined): boolean =>
  !!e && !e.andando && (e.estado === 'por_aprobar' || (e.estado === 'pausada' && e.motivo !== 'persona') || (e.estado === 'esperando' && (e.espera === null || !e.retomarSola)))

const HORA = 3_600_000
/** Más allá de esto no se tiene el computador despierto solo para esperar un cupo. */
export const MAX_VELA = 12 * HORA
/** ¿Hay que evitar que el computador se duerma? Mientras trabajan, y si falta poco para seguir solas. */
export const enVela = (apps: Pick<Resumen, 'equipo'>[], ahora: number): boolean =>
  apps.some(({ equipo: e }) => !!e && (e.andando || (e.estado === 'esperando' && e.retomarSola && e.espera !== null && e.espera - ahora < MAX_VELA)))

type T = (clave: string, v?: Record<string, string | number>) => string
/** «15:00», o «jueves 24, 15:00» si no es hoy. */
export function hora(ms: number, ahora: number, loc: string): string {
  const d = new Date(ms)
  const h = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
  return d.toDateString() === new Date(ahora).toDateString() ? h : `${new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric' }).format(d)}, ${h}`
}
/** Lo que le queda, de 0 a 100. null: no se sabe. */
export const queda = (ia: IaEquipo): number | null => (ia.cupo?.agotado ? 0 : ia.cupo?.usado === undefined ? null : Math.max(0, Math.round(100 - ia.cupo.usado)))
export function dichoCupo(ia: IaEquipo, ahora: number, t: T, loc: string): string {
  const q = queda(ia)
  const vuelve = ia.cupo?.vuelve
  if (ia.modelo.startsWith('local/')) return t('pantalla-equipo.cupo.local')
  if (ia.disponible) return q ? t('pantalla-equipo.cupo.queda', { n: q }) : t('pantalla-equipo.cupo.no_se')
  if (vuelve === undefined) return t('pantalla-equipo.cupo.sin_hora')
  return t(q ? 'pantalla-equipo.cupo.queda_poco' : 'pantalla-equipo.cupo.vuelve', { n: q ?? 0, hora: hora(vuelve, ahora, loc) })
}
/** Se acabó el cupo de la semana o del mes: no vuelve en unas horas. */
export const enDias = (ia: IaEquipo, ahora: number): boolean => !ia.disponible && (ia.cupo?.vuelve ?? 0) - ahora > 24 * HORA

export interface Hecho extends Intento { /** los títulos de sus tareas */ titulos: string[] }
/** Todo lo que hizo cada una, lo último primero. Una revisión de varias tareas es un solo renglón. */
export function linea(e: Pick<Equipo, 'plan' | 'tareas'>): Hecho[] {
  const de = (n: number) => e.tareas.find((t) => t.id === n)
  const suyos = e.tareas.flatMap((t) => t.intentos.flatMap((i): Hecho[] => {
    if (!i.grupo) return [{ ...i, titulos: [t.titulo] }]
    if (i.grupo[0] !== t.id) return []
    const notas = i.grupo.flatMap((n) => (de(n)?.intentos ?? []).filter((x) => x.empezo === i.empezo && x.nota).map((x) => `${de(n)!.titulo}: ${x.nota}`))
    return [{ ...i, titulos: i.grupo.map((n) => de(n)?.titulo ?? ''), nota: i.final === 'bien' ? notas.join('\n\n') : i.nota }]
  }))
  return [...e.plan.map((i) => ({ ...i, titulos: [] })), ...suyos].sort((x, y) => y.empezo - x.empezo)
}

/** Lo que se dice cuando dejan de trabajar. null: no hace falta avisar. */
export function avisoEquipo(a: Pick<Resumen, 'nombre' | 'equipo'>, ahora: number, t: T, loc: string): string | null {
  const e = a.equipo
  if (!e || e.estado === 'detenida' || e.motivo === 'persona') return null
  const nombre = a.nombre
  if (e.estado === 'terminada' || e.estado === 'por_aprobar') return t(`pantalla-equipo.aviso.${e.estado}`, { nombre })
  if (e.estado === 'esperando' && e.espera !== null) return t(e.retomarSola ? 'pantalla-equipo.aviso.espera_sola' : 'pantalla-equipo.aviso.espera', { nombre, hora: hora(e.espera, ahora, loc) })
  return t('pantalla-equipo.aviso.te_necesita', { nombre, porque: e.porque })
}

/** El aviso sobra si la persona ya mira esa app en «Dos IA», o si lo que decía cambió: aprobó, descartó, siguió. */
export const sobraAviso = (e: Pick<ResumenEquipo, 'estado'> | null | undefined, decia: EstadoEquipo | undefined, laMira: boolean): boolean => laMira || e?.estado !== decia

/** Quién reemplaza a quién ahora mismo, para decirlo. En «se turnan» ya lo dice cada tarjeta. */
export const reemplazo = (e: Pick<Equipo, 'forma' | 'estado' | 'a' | 'b'>): 'escribe_a' | 'sin_revisar' | null =>
  e.forma !== 'orquestacion' || e.estado !== 'trabajando' || e.a.disponible === e.b.disponible ? null : e.a.disponible ? 'escribe_a' : 'sin_revisar'

// ---- la lista de tareas, antes de aprobarla. `clave` no cambia al mover: así no se pierde de qué depende cada una
export interface Borrador { clave: number; titulo: string; que: string; /** «que» dicho en una frase; se va si la persona cambia las instrucciones */ resumen?: string; noTocar: string[]; comoSeSabe: string; delicada: boolean; necesita: number[] }
export const borrador = (ts: Tarea[]): Borrador[] => ts.map(({ id, titulo, que, resumen, noTocar, comoSeSabe, delicada, necesita }) => ({ clave: id, titulo, que, ...(resumen ? { resumen } : {}), noTocar, comoSeSabe, delicada, necesita }))
export const quitar = (bs: Borrador[], clave: number) => bs.filter((b) => b.clave !== clave).map((b) => ({ ...b, necesita: b.necesita.filter((n) => n !== clave) }))
export const agregar = (bs: Borrador[]): Borrador[] => [...bs, { clave: Math.max(0, ...bs.map((b) => b.clave)) + 1, titulo: '', que: '', noTocar: [], comoSeSabe: '', delicada: false, necesita: [] }]
/** Subirla un lugar. No, si necesita la de arriba. */
export const puedeSubir = (bs: Borrador[], i: number) => i > 0 && !bs[i]!.necesita.includes(bs[i - 1]!.clave)
export const subir = (bs: Borrador[], i: number) => (puedeSubir(bs, i) ? [...bs.slice(0, i - 1), bs[i]!, bs[i - 1]!, ...bs.slice(i + 1)] : bs)
export const completa = (b: Borrador) => !!b.titulo.trim() && !!b.que.trim() && !!b.comoSeSabe.trim()
/** Como las recibe el motor: de qué depende cada una, por su número en la lista. */
export const paraMotor = (bs: Borrador[]) => bs.map(({ clave: _, ...b }) => ({ ...b, necesita: b.necesita.map((n) => bs.findIndex((x) => x.clave === n) + 1) }))
