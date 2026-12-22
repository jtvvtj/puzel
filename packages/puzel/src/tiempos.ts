/**
 * Cuánto le falta a una app que está trabajando. Cada app anota cuándo empezó y terminó cada paso (`tiempos`); la
 * estimación es la mediana de lo que tardó ese mismo paso en las apps anteriores (de tamaño parecido si se sabe), y si
 * todavía no hay pasos medidos, la mediana del proceso entero, sembrada con la calibración (tiempos-semilla.ts).
 * Siempre es aproximada; sin datos se dice que todavía no se sabe.
 */
import { t } from './idioma'
import { SEMILLA_TIEMPOS } from './tiempos-semilla'

/**
 * Qué está haciendo la app. Los pasos son los mismos que ve la persona en «Tu app» (índices de PASOS o PASOS_BASE, ver
 * etapasDe en taller.ts): cada proceso recorre una parte de esa lista. Copiar es solo el primero («Copio la original
 * completa»); después la app espera que la persona decida, así que su tiempo es solo el de la copia.
 */
export type Proceso = 'copiar' | 'crear' | 'arreglar' | 'cambiar' | 'volver'
export const PASOS_DE: Record<Proceso, readonly number[]> = { copiar: [0], crear: [0, 1, 2, 3, 4], arreglar: [1, 2, 3, 4], cambiar: [2, 3, 4], volver: [3] }
export const esProceso = (x: unknown): x is Proceso => typeof x === 'string' && Object.hasOwn(PASOS_DE, x)

/** Un tramo de un paso. `vez`: cuándo empezó la vuelta entera (sirve para juntar sus tramos). `fin`: con este terminó la vuelta. */
export interface Tiempo { proceso: Proceso; paso: number; desde: number; hasta?: number; vez: number; tam?: number; fin?: boolean }
/** Lo que tardó un proceso entero (minutos), para la semilla. */
export interface MuestraTiempo { proceso: Proceso; minutos: number; tam?: number }

const MAX = 80
const anda = (f: string | undefined) => f === 'trabajando' || f === 'probando'

/**
 * Pone al día los tiempos de una app al guardar un cambio. Solo mira lo que el cambio dice de verdad (fase, paso,
 * proceso): lo demás puede venir de una lectura que todavía no sabe que alguien trabaja.
 * - empezar un proceso (cambio.proceso) descarta un tramo que quedó abierto de antes (se cortó sin aviso);
 * - mientras anda, un paso distinto cierra el tramo y abre otro de la misma vuelta;
 * - al quedar lista, con pendientes o esperando revisar la copia, el tramo se cierra y la vuelta termina;
 * - detenida o con fallo: el tramo abierto no dice cuánto tarda ese paso, así que se descarta.
 */
export function anotarTiempo(
  antes: Tiempo[] | undefined,
  cambio: { fase?: string; paso?: number; proceso?: Proceso; pausa?: string },
  p: { fase: string; paso: number; proceso?: Proceso; tam?: number },
  ahora = Date.now(),
): Tiempo[] {
  const ts = (antes ?? []).slice(-MAX)
  const ult = ts.at(-1)
  let abierto = ult && ult.hasta === undefined ? ult : undefined
  const cerrar = (vale: boolean, fin = false) => {
    if (!abierto) return
    ts.pop()
    if (vale) ts.push({ ...abierto, hasta: ahora, ...(fin ? { fin } : {}) })
    abierto = undefined
  }
  if (cambio.proceso) cerrar(false)
  if (cambio.fase !== undefined && !anda(cambio.fase)) {
    cerrar(cambio.fase === 'lista' || cambio.fase === 'con_pendientes' || (cambio.pausa ?? '') === 'copia', true)
    return ts
  }
  if ((cambio.fase !== undefined || cambio.paso !== undefined || cambio.proceso) && anda(p.fase) && p.proceso) {
    if (abierto && abierto.paso === p.paso && abierto.proceso === p.proceso) return ts
    const vez = abierto?.vez ?? ahora
    cerrar(true)
    ts.push({ proceso: p.proceso, paso: p.paso, desde: ahora, vez, ...(p.tam ? { tam: p.tam } : {}) })
  }
  return ts.slice(-MAX)
}

export function mediana(xs: number[]): number | null {
  if (!xs.length) return null
  const a = [...xs].sort((x, y) => x - y)
  const m = a.length >> 1
  return a.length % 2 ? a[m]! : (a[m - 1]! + a[m]!) / 2
}
/** Las muestras de tamaño más parecido (la mitad más cercana, al menos 3); sin tamaño, todas. */
export function parecidas<T extends { tam?: number }>(xs: T[], tam?: number): T[] {
  if (!tam) return xs
  const con = xs.filter((x) => x.tam)
  if (con.length < 3) return xs
  const d = (x: T) => Math.abs(Math.log1p(x.tam!) - Math.log1p(tam))
  return [...con].sort((a, b) => d(a) - d(b)).slice(0, Math.max(3, Math.ceil(con.length / 2)))
}

/** Cuánto tardó cada paso en cada vuelta terminada de antes (ms), juntando sus tramos. */
function porPaso(historia: Tiempo[]): Map<string, { ms: number; tam?: number }[]> {
  const vueltas = new Map<string, { ms: number; tam?: number }>()
  for (const x of historia) {
    if (x.hasta === undefined) continue
    const k = `${x.proceso}:${x.paso}:${x.vez}`
    const v = vueltas.get(k) ?? { ms: 0, ...(x.tam ? { tam: x.tam } : {}) }
    v.ms += Math.max(0, x.hasta - x.desde)
    vueltas.set(k, v)
  }
  const r = new Map<string, { ms: number; tam?: number }[]>()
  for (const [k, v] of vueltas) {
    const pk = k.slice(0, k.lastIndexOf(':'))
    r.set(pk, [...(r.get(pk) ?? []), v])
  }
  return r
}
/** Lo que tardaron las vueltas enteras que terminaron (minutos). */
function vueltasEnteras(historia: Tiempo[]): MuestraTiempo[] {
  return historia.filter((x) => x.fin && x.hasta !== undefined).map((x) => ({ proceso: x.proceso, minutos: (x.hasta! - x.vez) / 60_000, ...(x.tam ? { tam: x.tam } : {}) }))
}

/**
 * Minutos que faltan (null: no se sabe). `historia`: los tramos de todas las apps; `actual`: los tiempos de esta app,
 * con su último tramo abierto.
 */
export function estimar(historia: Tiempo[], actual: Tiempo[] | undefined, ahora = Date.now(), semilla: MuestraTiempo[] = SEMILLA_TIEMPOS, etapas?: readonly number[]): number | null {
  const ab = actual?.at(-1)
  if (!ab || ab.hasta !== undefined) return null
  const orden = PASOS_DE[ab.proceso].filter((x) => !etapas || etapas.includes(x) || x === ab.paso)
  const hechos = new Set((actual ?? []).filter((x) => x.vez === ab.vez && x.hasta !== undefined).map((x) => x.paso))
  const i = orden.indexOf(ab.paso)
  const quedan = orden.filter((p, j) => j > i && !hechos.has(p))
  // paso a paso, si se midieron todos los que faltan
  const pasos = porPaso(historia.filter((x) => x.vez !== ab.vez))
  const med = (paso: number) => mediana(parecidas(pasos.get(`${ab.proceso}:${paso}`) ?? [], ab.tam).map((x) => x.ms))
  const ms = [ab.paso, ...quedan].map(med)
  if (ms.every((x) => x !== null)) {
    const [este, ...resto] = ms as number[]
    const enEste = ahora - ab.desde
    return Math.max(0, este! - enEste, este! * 0.1) / 60_000 + resto.reduce((a, b) => a + b, 0) / 60_000
  }
  // si no, el proceso entero: lo medido aquí y la calibración
  const enteras = [...vueltasEnteras(historia), ...semilla].filter((x) => x.proceso === ab.proceso)
  const total = mediana(parecidas(enteras, ab.tam).map((x) => x.minutos))
  if (total === null) return null
  const ya = (ahora - ab.vez) / 60_000
  return Math.max(total - ya, total * 0.1)
}

/** «faltan ~5 min aprox.»; sin datos, «todavía no sé cuánto tarda». */
export function textoFalta(min: number | null): string {
  if (min === null) return t('tiempos.no-se')
  const m = Math.max(1, Math.round(min))
  if (m < 60) return t('tiempos.faltan-min', { n: m })
  const h = Math.floor(m / 60)
  const r = Math.round((m % 60) / 5) * 5
  return r ? t('tiempos.faltan-h-min', { h, n: r }) : t('tiempos.faltan-h', { h })
}

/** Lo que muestra la pantalla de una app que anda: en qué paso va, de cuántos, y cuánto falta. */
export interface Avance { proceso: Proceso; n: number; de: number; falta: string; minutos: number | null }
/**
 * `etapas`: los pasos que ve la persona (índices), los mismos de la lista de «Tu app»: «paso n de de» sale de ahí. Lo que
 * falta cubre hasta el final de esa lista, salvo al copiar, que cubre solo la copia (y lo dice).
 */
export function avanceDe(p: { fase: string; paso: number; tiempos?: Tiempo[] }, historia: Tiempo[], etapas: readonly number[], ahora = Date.now()): Avance | null {
  const ab = p.tiempos?.at(-1)
  if (!anda(p.fase) || !ab || ab.hasta !== undefined) return null
  // el número de paso no retrocede dentro de una misma vuelta: la revisión marca «probar» antes de «abrir las páginas»
  const posicion = (paso: number) => {
    const i = etapas.indexOf(paso)
    return i < 0 ? Math.max(1, Math.min(etapas.length, etapas.filter((x) => x < paso).length)) : i + 1
  }
  const n = Math.max(posicion(p.paso), ...p.tiempos!.filter((x) => x.vez === ab.vez).map((x) => posicion(x.paso)))
  const minutos = estimar(historia, p.tiempos, ahora, SEMILLA_TIEMPOS, etapas)
  const r = minutos === null ? null : Math.round(minutos * 10) / 10
  const falta = textoFalta(r)
  return { proceso: ab.proceso, n, de: etapas.length, falta: ab.proceso === 'copiar' ? t('tiempos.solo-copia', { falta }) : falta, minutos: r }
}
