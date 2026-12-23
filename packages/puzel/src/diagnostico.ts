/**
 * Diagnóstico de una copia recién hecha (sin IA) y su presupuesto: qué se ve, qué falta, qué errores tiene y qué partes
 * necesitan su servidor; y cuánto podría costar y tardar que la IA la arregle, comparando con arreglos de apps con fallas
 * parecidas (no solo por tamaño). Sin datos parecidos lo dice, en vez de inventar un número.
 */
import { t as tr } from './idioma'
import type { Inventario } from './partir/inventario'

/** Lo que se mide de una copia. Todo son números para poder comparar apps entre sí. */
export interface Rasgos {
  paginas: number
  /** páginas que quedan en blanco o no cargan */
  noSeVen: number
  /** piezas de otros (paquetes) que usaba y no vinieron */
  paquetes: number
  /** errores al armarla (de tipos o de compilación) */
  errores: number
  /** 1 si Vite la arma y se puede mirar; 0 si ni eso */
  arma: number
  /** archivos que dependen de su servidor y conecta la IA */
  servidor: number
  /** textos por pasar al español (0 si se queda en su idioma) */
  textos: number
  lineas: number
}
export interface Diagnostico extends Rasgos {
  /** nombres de las páginas que no se ven (las primeras) */
  cuales: string[]
  /** nombres de los paquetes que faltan (los primeros) */
  faltan: string[]
  /** las primeras líneas de error, para quien quiera mirarlas */
  muestra: string[]
  /** se pudieron sacar las fotos de sus páginas (si no, no se sabe cuáles se ven) */
  mirada: boolean
}

export const soloRasgos = (d: Rasgos): Rasgos => ({ paginas: d.paginas, noSeVen: d.noSeVen, paquetes: d.paquetes, errores: d.errores, arma: d.arma, servidor: d.servidor, textos: d.textos, lineas: d.lineas })

/** Paquetes que faltan, de las notas de la copia y de lo que dijo el armado. */
export function paquetesQueFaltan(notas: string[], salida = ''): string[] {
  const xs = new Set<string>()
  for (const n of notas) {
    const m = /paquete «([^»]{1,80})»/.exec(n) ?? /^(@?[\w.-]{1,60}(?:\/[\w.-]{1,60})?) es del servidor/.exec(n)
    if (m) xs.add(m[1]!)
  }
  for (const m of salida.matchAll(/(?:Rollup failed to resolve import|Failed to resolve import|Could not resolve|Cannot find module) ["']([^"'./][^"']{0,80})["']/g)) xs.add(nombrePaquete(m[1]!))
  return [...xs]
}
const nombrePaquete = (s: string) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0]!)

/** Errores al armarla: cada «error TS…» cuenta; si no hay de tipos pero no armó, al menos uno. */
export function erroresDe(salida: string, armo: boolean): { n: number; muestra: string[] } {
  const ts = salida.split('\n').filter((l) => /\berror TS\d+/.test(l))
  const otros = ts.length ? [] : salida.split('\n').filter((l) => /\b(error|failed)\b/i.test(l) && !/^\s*at /.test(l))
  const n = ts.length || (armo ? 0 : Math.max(1, Math.min(otros.length, 20)))
  return { n, muestra: (ts.length ? ts : otros).slice(0, 3).map((l) => l.trim().slice(0, 200)) }
}

export function diagnosticar(o: {
  inv: Pick<Inventario, 'paginas' | 'huecos' | 'notas'> | null
  base: { paginas: number; lineas: number; textos: number; traducir: boolean; porConectar: number }
  /** lo que dijo «npm run build», y si armó (al menos con Vite) */
  salida: string
  compila: boolean
  arma: boolean
  fotos: { malas: number; dice: string; cuales?: string[] } | null
}): Diagnostico {
  const paginas = o.inv?.paginas.length || o.base.paginas || 1
  const faltan = paquetesQueFaltan(o.inv?.notas ?? [], o.salida)
  const e = o.compila ? { n: 0, muestra: [] } : erroresDe(o.salida, o.arma)
  // sin armar no se pudo mirar ninguna: no se ve ninguna
  const noSeVen = !o.arma ? paginas : Math.min(paginas, o.fotos?.malas ?? 0)
  const cuales = [...new Set(o.fotos?.cuales ?? (o.fotos?.dice ?? '').split(' · ').flatMap((x) => x.split(': ')[0]!.split(/,\s*/)).map((x) => x.replace(/ en (el|la) \w+$/, '').trim()))].filter(Boolean).slice(0, 4)
  return {
    paginas,
    noSeVen,
    paquetes: faltan.length,
    errores: e.n,
    arma: o.arma ? 1 : 0,
    servidor: Math.max(o.inv?.huecos.length ?? 0, o.base.porConectar),
    textos: o.base.traducir ? o.base.textos : 0,
    lineas: o.base.lineas,
    cuales,
    faltan: faltan.slice(0, 6),
    muestra: e.muestra,
    mirada: !o.arma || !!o.fotos,
  }
}

/** Una app que no necesita nada de la IA. */
export const perfecta = (d: Rasgos & { mirada?: boolean }) => d.mirada !== false && d.arma === 1 && !d.noSeVen && !d.paquetes && !d.errores && !d.servidor && !d.textos

/**
 * Una página dicha como la entendería alguien que no programa: «/» es la portada; «/precios», la página «precios»; una
 * con parte variable («/blog/[slug]», «/p/:id»), la de cada «blog».
 */
export function nombreDePagina(r: string): string {
  const t = r.trim()
  if (!t.startsWith('/')) return `«${t}»`
  const partes = t.split(/[?#]/)[0]!.split('/').filter(Boolean)
  const fijas = partes.filter((x) => !/^(\[.*\]|:.+|\*.*|\(.*\))$/.test(x)).map((x) => decodeURIComponent(x).replace(/[-_]+/g, ' ').trim()).filter(Boolean)
  if (!partes.length) return tr('diagnostico-tiempos.pagina.portada')
  if (!fijas.length) return tr('diagnostico-tiempos.pagina.cada_elemento')
  return fijas.length < partes.length ? tr('diagnostico-tiempos.pagina.cada', { nombre: fijas.join(' › ') }) : tr('diagnostico-tiempos.pagina.con_nombre', { nombre: fijas.join(' › ') })
}
/** «a», «a y b», «a, b y c», «a, b, c y 4 más» */
const enLista = (xs: string[], total = xs.length) => {
  const vistos = xs.slice(0, total > 3 ? 3 : xs.length)
  const resto = total - vistos.length
  const todos = resto > 0 ? [...vistos, tr('diagnostico-tiempos.lista.mas', { n: resto })] : vistos
  return todos.length === 1 ? todos[0]! : `${todos.slice(0, -1).join(', ')} ${tr('diagnostico-tiempos.lista.y')} ${todos.at(-1)}`
}

/** El diagnóstico en frases simples, una por renglón, para alguien que no programa: qué pasa y quién lo arregla. */
export function enSimple(d: Diagnostico): string[] {
  if (perfecta(d)) return [d.paginas === 1 ? tr('diagnostico-tiempos.simple.perfecta_una') : tr('diagnostico-tiempos.simple.perfecta_muchas', { n: d.paginas })]
  const xs: string[] = []
  if (!d.arma) xs.push(tr('diagnostico-tiempos.simple.no_arma'))
  else if (!d.mirada) xs.push(tr('diagnostico-tiempos.simple.no_mirada'))
  else if (!d.noSeVen) xs.push(d.paginas === 1 ? tr('diagnostico-tiempos.simple.ve_una') : tr('diagnostico-tiempos.simple.ve_muchas', { n: d.paginas }))
  else if (d.noSeVen >= d.paginas) xs.push(d.paginas === 1 ? tr('diagnostico-tiempos.simple.no_ve_una') : tr('diagnostico-tiempos.simple.no_ve_muchas', { n: d.paginas }))
  else {
    const nombres = [...new Set(d.cuales.map(nombreDePagina))]
    const no = nombres.length ? ` ${d.noSeVen === 1 ? tr('diagnostico-tiempos.simple.no_ve_frag_una') : tr('diagnostico-tiempos.simple.no_ve_frag_muchas')} ${enLista(nombres, Math.max(d.noSeVen, nombres.length))}: ${d.noSeVen === 1 ? tr('diagnostico-tiempos.simple.blanco_una') : tr('diagnostico-tiempos.simple.blanco_muchas')}.` : ''
    xs.push(`${tr('diagnostico-tiempos.simple.ven_de', { vistas: d.paginas - d.noSeVen, total: d.paginas })}${no}`)
  }
  if (d.paquetes) {
    const cuales = d.faltan.length ? ` (${d.faltan.slice(0, 3).join(', ')}${d.paquetes > Math.min(3, d.faltan.length) ? ` ${tr('diagnostico-tiempos.lista.y')} ${tr('diagnostico-tiempos.lista.mas', { n: d.paquetes - Math.min(3, d.faltan.length) })}` : ''})` : ''
    xs.push(d.paquetes === 1 ? tr('diagnostico-tiempos.simple.falta_pieza_una', { cuales }) : tr('diagnostico-tiempos.simple.falta_pieza_muchas', { n: d.paquetes, cuales }))
  }
  if (d.errores) xs.push(d.errores === 1 ? tr('diagnostico-tiempos.simple.error_una') : tr('diagnostico-tiempos.simple.error_muchas', { n: d.errores }))
  if (d.servidor) xs.push(d.servidor === 1 ? tr('diagnostico-tiempos.simple.servidor_una') : tr('diagnostico-tiempos.simple.servidor_muchas', { n: d.servidor }))
  if (d.textos) xs.push(d.textos === 1 ? tr('diagnostico-tiempos.simple.textos_una') : tr('diagnostico-tiempos.simple.textos_muchas', { n: d.textos }))
  return xs
}

// ---- presupuesto

/** Un arreglo ya hecho: lo que costó y tardó, con el diagnóstico que tenía la app antes. */
export interface Arreglo { modelo: string; costo: number; minutos: number; rasgos: Rasgos }
export type Presupuesto =
  | { que: 'lista'; dice: string }
  | { que: 'sin-datos'; dice: string }
  | { que: 'estimado'; costo: [number, number]; minutos: [number, number]; parecidas: number; mismaIA: boolean; dice: string }

/** Qué tan distintas son dos apps según sus fallas: 0 es igual. Lo que más pesa es lo que más trabajo da. */
export function distancia(a: Rasgos, b: Rasgos): number {
  const l = (x: number, y: number) => Math.abs(Math.log1p(x) - Math.log1p(y))
  return 1.5 * Math.abs(a.arma - b.arma) + 1 * l(a.noSeVen, b.noSeVen) + 0.8 * l(a.paquetes, b.paquetes) + 0.7 * l(a.errores, b.errores) + 1 * l(a.servidor, b.servidor) + 0.4 * l(a.textos, b.textos) + 0.3 * l(a.paginas, b.paginas) + 0.3 * l(a.lineas / 100, b.lineas / 100)
}
/** Hasta aquí dos apps se consideran parecidas. */
export const PARECIDA = 2.2
const familia = (m: string) => m.replace(/^opencode(-go)?\//, '').replace(/-free$/, '')
const redondeo = (x: number) => Math.round(x * 1000) / 1000

/**
 * Rango de costo y de minutos con las 3 a 5 apps arregladas más parecidas. Primero las del mismo modelo; si no alcanzan,
 * se miran las de otros modelos y se dice. Con menos de 2 parecidas, no se inventa. `sinPlata`: lo que se dice en vez del
 * costo cuando la IA no lo informa.
 */
export function presupuestar(d: Rasgos & { mirada?: boolean }, modelo: string, hechos: Arreglo[], gratis = modelo.endsWith('-free'), sinPlata = ''): Presupuesto {
  if (perfecta(d)) return { que: 'lista', dice: tr('diagnostico-tiempos.presupuesto.lista') }
  const vecinos = (xs: Arreglo[]) => xs.map((h) => ({ h, dist: distancia(d, h.rasgos) })).filter((x) => x.dist <= PARECIDA).sort((a, b) => a.dist - b.dist).slice(0, 5)
  let v = vecinos(hechos.filter((h) => familia(h.modelo) === familia(modelo)))
  const mismaIA = v.length >= 2
  if (!mismaIA) v = vecinos(hechos)
  if (v.length < 2) return { que: 'sin-datos', dice: sinPlata || tr('diagnostico-tiempos.presupuesto.sin_datos') }
  const rango = (xs: number[]): [number, number] => {
    const s = [...xs].sort((a, b) => a - b)
    // con pocas, se abre un poco el rango: es una estimación, no una promesa
    return [redondeo(s[0]! * 0.85), redondeo(s[s.length - 1]! * 1.15)]
  }
  const costo = gratis || sinPlata ? ([0, 0] as [number, number]) : rango(v.map((x) => x.h.costo).filter((c) => c > 0).concat(v.every((x) => !(x.h.costo > 0)) ? [0] : []))
  const minutos = rango(v.map((x) => x.h.minutos)).map((m) => Math.max(1, Math.round(m))) as [number, number]
  const cuanto = sinPlata ? sinPlata : gratis ? tr('diagnostico-tiempos.presupuesto.gratis') : tr('diagnostico-tiempos.presupuesto.costaria', { desde: plataCorta(costo[0]), hasta: plataCorta(costo[1]) })
  return { que: 'estimado', costo, minutos, parecidas: v.length, mismaIA, dice: `${cuanto} ${tr('diagnostico-tiempos.presupuesto.tardaria', { desde: minutos[0], hasta: minutos[1] })} ${mismaIA ? tr('diagnostico-tiempos.presupuesto.calculo_misma_ia', { n: v.length }) : tr('diagnostico-tiempos.presupuesto.calculo_otra_ia', { n: v.length })}.` }
}
/** 0.034 → «3 centavos»; 0.004 → «menos de 1 centavo»; 1.5 → «1,50 dólares» */
export function plataCorta(d: number): string {
  const c = Math.round(d * 100)
  if (d <= 0) return tr('diagnostico-tiempos.plata.nada')
  if (c < 1) return tr('diagnostico-tiempos.plata.menos_centavo')
  if (c < 100) return tr('diagnostico-tiempos.plata.centavos', { n: c })
  return tr('diagnostico-tiempos.plata.dolares', { n: (c / 100).toFixed(2).replace('.', ',') })
}
