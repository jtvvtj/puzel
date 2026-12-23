/** Cuánto uso de IA lleva una app, explicado en simple: en qué se fue, si va bien y cuándo conviene preguntar. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { distancia, PARECIDA, type Arreglo, type Rasgos } from './diagnostico'
import { t as tr } from './idioma'
import { SEMILLA } from './gasto-semilla'

/** en qué se gasta: armarla, conservar lo de la original (o arreglar lo que se ve) y cumplir las reglas */
export interface Gasto { armar: number; conservar: number; reglas: number }
export const GASTO_CERO: Gasto = { armar: 0, conservar: 0, reglas: 0 }
/** Hasta dónde se llega sin preguntar, en dólares de uso. */
export const TOPE = 0.5

export type Cobro = 'gratis' | 'local' | 'plan' | 'cuenta' | 'uso'
export const cobroDe = (agente: string, modelo: string): Cobro => (modelo.startsWith('local/') ? 'local' : modelo.endsWith('-free') ? 'gratis' : modelo.startsWith('opencode-go/') ? 'plan' : agente === 'claude' || agente === 'codex' ? 'cuenta' : 'uso')
/** ¿Se puede medir en dinero? Lo gratis no se paga, y Codex informa lo que usó pero no un costo: ahí el tope no corta. */
export const pagaPorUso = (agente: string, modelo: string): boolean => agente !== 'codex' && !['gratis', 'local'].includes(cobroDe(agente, modelo))
export const QUE_ES_EL_COBRO: Record<Cobro, string> = {
  get gratis() { return tr('servicios-gasto.gasto.cobro_gratis') },
  get local() { return tr('ia-local.cobro') },
  get plan() { return tr('servicios-gasto.gasto.cobro_plan') },
  get cuenta() { return tr('servicios-gasto.gasto.cobro_cuenta') },
  get uso() { return tr('servicios-gasto.gasto.cobro_uso') },
}
/** 0.044 → «4 centavos de dólar»; 1.2 → «1,20 dólares» */
export function plata(d: number): string {
  const c = Math.round(d * 100)
  if (d <= 0) return tr('servicios-gasto.gasto.nada')
  if (c < 1) return tr('servicios-gasto.gasto.menos_de_1_centavo')
  if (c < 100) return tr('servicios-gasto.gasto.centavos', { n: c })
  return tr('servicios-gasto.gasto.dolares', { d: (c / 100).toFixed(2).replace('.', ',') })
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
  const cuanto = o.esperado === null ? tr('servicios-gasto.gasto.no_se_cuanto') : tr('servicios-gasto.gasto.parecidas', { m: plata(o.esperado) })
  return [o.base ? (grande ? tr('servicios-gasto.gasto.app_grande', { n: o.paginas }) : tr('servicios-gasto.gasto.tiene_paginas', { n: o.paginas })) : '', cuanto, QUE_ES_EL_COBRO[o.cobro]].filter(Boolean).join(' ')
}
/** Mientras trabaja, si pasó lo normal: cuánto va y por qué. */
export function avisoDurante(o: { costo: number; esperado: number | null; faltan: number; haciendo: string }): string {
  const limite = o.esperado === null ? TOPE / 2 : o.esperado * 1.5
  if (o.costo < limite) return ''
  return `${tr('servicios-gasto.gasto.voy_en', { m: plata(o.costo) })}${o.esperado === null ? '' : tr('servicios-gasto.gasto.mas_que_lo_normal')}. ${o.faltan ? tr('servicios-gasto.gasto.corrigiendo', { n: o.faltan }) : o.haciendo}`
}
export function preguntaTope(o: { costo: number; faltan: number; perdidas: number }): string {
  const queda = [o.faltan ? (o.faltan === 1 ? tr('servicios-gasto.gasto.falta_1_prueba') : tr('servicios-gasto.gasto.faltan_pruebas', { n: o.faltan })) : '', o.perdidas ? (o.perdidas === 1 ? tr('servicios-gasto.gasto.queda_1_detalle') : tr('servicios-gasto.gasto.quedan_detalles', { n: o.perdidas })) : ''].filter(Boolean).join(tr('servicios-gasto.gasto.join_y'))
  return `${tr('servicios-gasto.gasto.ya_use', { m: plata(o.costo) })}${queda ? ` ${queda[0]!.toUpperCase()}${queda.slice(1)}.` : ''} ${tr('servicios-gasto.gasto.hecho_guardado')}`
}
export function resumen(g: Gasto, base: boolean): string {
  const c = (n: number) => Math.round(n * 100) / 100
  const total = g.armar + g.conservar + g.reglas
  if (total <= 0) return tr('servicios-gasto.gasto.no_uso_nada')
  const partes = ([[base ? tr('servicios-gasto.gasto.resumen_conectarla') : tr('servicios-gasto.gasto.resumen_armarla'), g.armar], [base ? tr('servicios-gasto.gasto.resumen_conservar') : tr('servicios-gasto.gasto.resumen_arreglar'), g.conservar], [tr('servicios-gasto.gasto.resumen_reglas'), g.reglas]] as [string, number][]).filter(([, n]) => n >= 0.005)
  // redondeadas, las partes tienen que sumar lo mismo que el total: la diferencia la lleva la más grande
  const mayor = partes.reduce((m, p) => (p[1] > (m?.[1] ?? 0) ? p : m), partes[0])
  if (mayor) mayor[1] = c(total) - partes.reduce((s, p) => s + (p === mayor ? 0 : c(p[1])), 0)
  const lista = partes.map(([t, n]) => `${plata(n).replace(' de dólar', '')} ${tr('servicios-gasto.gasto.resumen_en')} ${t}`)
  const juntas = lista.length > 1 ? `${lista.slice(0, -1).join(tr('servicios-gasto.gasto.join_coma'))}${tr('servicios-gasto.gasto.join_y')}${lista.at(-1)}` : lista.join('')
  return tr('servicios-gasto.gasto.uso', { m: plata(total), partes: partes.length > 1 ? `: ${juntas}` : '' })
}
