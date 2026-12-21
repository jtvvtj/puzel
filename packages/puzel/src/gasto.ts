/** Cuánto uso de IA lleva una app, explicado en simple: en qué se fue, si va bien y cuándo conviene preguntar. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { distancia, PARECIDA, type Arreglo, type Rasgos } from './diagnostico'
import { SEMILLA } from './gasto-semilla'

/** en qué se gasta: armarla, conservar lo de la original (o arreglar lo que se ve) y cumplir las reglas */
export interface Gasto { armar: number; conservar: number; reglas: number }
export const GASTO_CERO: Gasto = { armar: 0, conservar: 0, reglas: 0 }
/** Hasta dónde se llega sin preguntar, en dólares de uso. */
export const TOPE = 0.5

export type Cobro = 'gratis' | 'plan' | 'cuenta' | 'uso'
export const cobroDe = (agente: string, modelo: string): Cobro => (modelo.endsWith('-free') ? 'gratis' : modelo.startsWith('opencode-go/') ? 'plan' : agente === 'claude' ? 'cuenta' : 'uso')
export const QUE_ES_EL_COBRO: Record<Cobro, string> = {
  gratis: 'Es gratis. Puede acabarse a la mitad: en ese caso guardo lo hecho y te aviso.',
  plan: 'Se descuenta del uso de tu plan OpenCode Go. No es un cobro aparte.',
  cuenta: 'Se descuenta del uso de tu cuenta de Claude. No es un cobro aparte, salvo que tu cuenta cobre por uso.',
  uso: 'Esta IA cobra por uso: es plata extra.',
}
/** 0.044 → «4 centavos de dólar»; 1.2 → «1,20 dólares» */
export function plata(d: number): string {
  const c = Math.round(d * 100)
  if (d <= 0) return 'nada'
  if (c < 1) return 'menos de 1 centavo de dólar'
  if (c < 100) return `${c} ${c === 1 ? 'centavo' : 'centavos'} de dólar`
  return `${(c / 100).toFixed(2).replace('.', ',')} dólares`
}

/** Lo que costó una app. Las que partieron de una copia guardan también su diagnóstico de antes y los minutos que tardó. */
export interface Medida { tipo: string; base: boolean; modelo: string; paginas: number; costo: number; rasgos?: Rasgos; minutos?: number }
const archivo = (raiz: string) => join(raiz, '.puzel', 'gastos.json')
export function medidas(raiz: string): Medida[] {
  try {
    const x = JSON.parse(readFileSync(archivo(raiz), 'utf8'))
    return Array.isArray(x) ? x : []
  } catch {
    return []
  }
}
export function anotarMedida(raiz: string, m: Medida) {
  // con un modelo gratis no hay costo, pero los minutos con su diagnóstico sirven igual
  if (!(m.costo > 0) && !(m.rasgos && (m.minutos ?? 0) > 0)) return
  const f = archivo(raiz)
  if (!existsSync(dirname(f))) mkdirSync(dirname(f), { recursive: true })
  writeFileSync(f, JSON.stringify([...medidas(raiz), m].slice(-200), null, 1))
}
/** Lo normal para una app así, según las ya hechas en este computador. Con menos de tres no se inventa un número. */
export function esperado(raiz: string, x: Omit<Medida, 'costo'>): number | null {
  const familia = (m: string) => m.replace(/^opencode(-go)?\//, '').replace(/-free$/, '')
  // con diagnóstico: lo de las apps arregladas con fallas más parecidas, si hay al menos tres
  if (x.rasgos) {
    const r = x.rasgos
    const cerca = arreglos(raiz).filter((h) => h.costo > 0 && familia(h.modelo) === familia(x.modelo)).map((h) => ({ c: h.costo, d: distancia(r, h.rasgos) })).filter((h) => h.d <= PARECIDA).sort((a, b) => a.d - b.d).slice(0, 5)
    if (cerca.length >= 3) return cerca.map((h) => h.c).sort((a, b) => a - b)[Math.floor(cerca.length / 2)]!
  }
  const iguales = medidas(raiz).filter((m) => m.costo > 0).filter((m) => m.base === x.base && familia(m.modelo) === familia(x.modelo) && (x.base ? Math.abs(Math.log((m.paginas + 1) / (x.paginas + 1))) < 0.8 : m.tipo === x.tipo))
  if (iguales.length < 3) return null
  const cs = iguales.map((m) => m.costo).sort((a, b) => a - b)
  return cs[Math.floor(cs.length / 2)]!
}

/** Los arreglos de copias hechos en este computador y, detrás, los de la calibración que viene con Puzel. */
export function arreglos(raiz: string): Arreglo[] {
  const propios = medidas(raiz).flatMap((m) => (m.base && m.rasgos && (m.minutos ?? 0) > 0 ? [{ modelo: m.modelo, costo: m.costo, minutos: m.minutos!, rasgos: m.rasgos }] : []))
  return [...propios, ...SEMILLA]
}

/** Antes de empezar. */
export function avisoInicial(o: { paginas: number; base: boolean; esperado: number | null; cobro: Cobro }): string {
  const grande = o.paginas >= 12
  const cuanto = o.esperado === null ? 'Todavía no sé cuánto va a usar, porque no he hecho suficientes apps parecidas.' : `Las parecidas usaron cerca de ${plata(o.esperado)}.`
  return [o.base ? (grande ? `Esta app es grande: tiene ${o.paginas} páginas. Va a usar más que una app normal.` : `Tiene ${o.paginas} ${o.paginas === 1 ? 'página' : 'páginas'}.`) : '', cuanto, QUE_ES_EL_COBRO[o.cobro]].filter(Boolean).join(' ')
}
/** Mientras trabaja, si pasó lo normal: cuánto va y por qué. */
export function avisoDurante(o: { costo: number; esperado: number | null; faltan: number; haciendo: string }): string {
  const limite = o.esperado === null ? TOPE / 2 : o.esperado * 1.5
  if (o.costo < limite) return ''
  return `Voy en ${plata(o.costo)}${o.esperado === null ? '' : ', más que lo normal'}. ${o.faltan ? `Estoy corrigiendo ${o.faltan} ${o.faltan === 1 ? 'prueba que falta' : 'pruebas que faltan'}.` : o.haciendo}`
}
export function preguntaTope(o: { costo: number; faltan: number; perdidas: number }): string {
  const queda = [o.faltan ? `${o.faltan === 1 ? 'falta 1 prueba' : `faltan ${o.faltan} pruebas`}` : '', o.perdidas ? `${o.perdidas === 1 ? 'queda 1 detalle' : `quedan ${o.perdidas} detalles`} por arreglar` : ''].filter(Boolean).join(' y ')
  return `Ya usé ${plata(o.costo)}, más que lo normal, y me detuve para preguntarte.${queda ? ` ${queda[0]!.toUpperCase()}${queda.slice(1)}.` : ''} Lo hecho quedó guardado. ¿Sigo, o la dejo así?`
}
export function resumen(g: Gasto, base: boolean): string {
  const c = (n: number) => Math.round(n * 100) / 100
  const total = g.armar + g.conservar + g.reglas
  if (total <= 0) return 'No usó nada que se cobre.'
  const partes = ([[base ? 'conectarla' : 'armarla', g.armar], [base ? 'conservar la original' : 'arreglar lo que se ve', g.conservar], ['que cumpla las reglas', g.reglas]] as [string, number][]).filter(([, n]) => n >= 0.005)
  // redondeadas, las partes tienen que sumar lo mismo que el total: la diferencia la lleva la más grande
  const mayor = partes.reduce((m, p) => (p[1] > (m?.[1] ?? 0) ? p : m), partes[0])
  if (mayor) mayor[1] = c(total) - partes.reduce((s, p) => s + (p === mayor ? 0 : c(p[1])), 0)
  return `Usó ${plata(total)}${partes.length > 1 ? `: ${partes.map(([t, n]) => `${plata(n).replace(' de dólar', '')} en ${t}`).join(', ').replace(/, ([^,]*)$/, ' y $1')}` : ''}.`
}
