/**
 * Diagnóstico de una copia recién hecha (sin IA) y su presupuesto: qué se ve, qué falta, qué errores tiene y qué partes
 * necesitan su servidor; y cuánto podría costar y tardar que la IA la arregle, comparando con arreglos de apps con fallas
 * parecidas (no solo por tamaño). Sin datos parecidos lo dice, en vez de inventar un número.
 */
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

/** El diagnóstico en frases simples, una por renglón. */
export function enSimple(d: Diagnostico): string[] {
  const n = (k: number, uno: string, varios: string) => `${k} ${k === 1 ? uno : varios}`
  if (perfecta(d)) return [d.paginas === 1 ? 'Su página se ve y no le falta nada.' : `Se ven sus ${d.paginas} páginas y no le falta nada.`]
  const xs: string[] = []
  if (!d.arma) xs.push('Todavía no se puede abrir: le faltan cosas para armarse.')
  else if (!d.mirada) xs.push('Se arma, pero no pude mirar sus páginas para ver cuáles se ven.')
  else if (!d.noSeVen) xs.push(d.paginas === 1 ? 'Su página se ve.' : `Se ven sus ${d.paginas} páginas.`)
  else if (d.noSeVen >= d.paginas) xs.push(d.paginas === 1 ? 'Su página todavía no se ve.' : `Ninguna de sus ${d.paginas} páginas se ve todavía.`)
  else xs.push(`Se ven ${d.paginas - d.noSeVen} de ${n(d.paginas, 'página', 'páginas')}.${d.cuales.length ? ` No se ven: ${d.cuales.join(', ')}.` : ''}`)
  if (d.paquetes) xs.push(`Usa ${n(d.paquetes, 'pieza de otros que no vino', 'piezas de otros que no vinieron')} con ella${d.faltan.length ? ` (${d.faltan.join(', ')}${d.paquetes > d.faltan.length ? '…' : ''})` : ''}.`)
  if (d.errores) xs.push(`Tiene ${n(d.errores, 'error', 'errores')} al armarla.`)
  if (d.servidor) xs.push(`${d.servidor === 1 ? '1 parte necesita' : `${d.servidor} partes necesitan`} su servidor (guardar datos, cuentas, pedidos): esas las conecta la IA.`)
  if (d.textos) xs.push(`Tiene ${n(d.textos, 'texto', 'textos')} por pasar al español.`)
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
 * se miran las de otros modelos y se dice. Con menos de 2 parecidas, no se inventa.
 */
export function presupuestar(d: Rasgos & { mirada?: boolean }, modelo: string, hechos: Arreglo[], gratis = modelo.endsWith('-free')): Presupuesto {
  if (perfecta(d)) return { que: 'lista', dice: 'Está lista: no hay nada que arreglar, así que no cuesta nada.' }
  const vecinos = (xs: Arreglo[]) => xs.map((h) => ({ h, dist: distancia(d, h.rasgos) })).filter((x) => x.dist <= PARECIDA).sort((a, b) => a.dist - b.dist).slice(0, 5)
  let v = vecinos(hechos.filter((h) => familia(h.modelo) === familia(modelo)))
  const mismaIA = v.length >= 2
  if (!mismaIA) v = vecinos(hechos)
  if (v.length < 2) return { que: 'sin-datos', dice: 'Es la primera vez con una app así: no tengo con qué comparar, así que no te puedo decir cuánto costaría. Puedes probar igual; si pasa de lo normal, me detengo y te pregunto.' }
  const rango = (xs: number[]): [number, number] => {
    const s = [...xs].sort((a, b) => a - b)
    // con pocas, se abre un poco el rango: es una estimación, no una promesa
    return [redondeo(s[0]! * 0.85), redondeo(s[s.length - 1]! * 1.15)]
  }
  const costo = gratis ? ([0, 0] as [number, number]) : rango(v.map((x) => x.h.costo).filter((c) => c > 0).concat(v.every((x) => !(x.h.costo > 0)) ? [0] : []))
  const minutos = rango(v.map((x) => x.h.minutos)).map((m) => Math.max(1, Math.round(m))) as [number, number]
  const cuanto = gratis ? 'No cuesta: usa un modelo gratis.' : `Costaría entre ${plataCorta(costo[0])} y ${plataCorta(costo[1])}.`
  return { que: 'estimado', costo, minutos, parecidas: v.length, mismaIA, dice: `${cuanto} Tardaría entre ${minutos[0]} y ${minutos[1]} minutos. Lo calculo con ${v.length} apps con fallas parecidas${mismaIA ? '' : ' arregladas con otra IA'}.` }
}
/** 0.034 → «3 centavos»; 0.004 → «menos de 1 centavo»; 1.5 → «1,50 dólares» */
export function plataCorta(d: number): string {
  const c = Math.round(d * 100)
  if (d <= 0) return 'nada'
  if (c < 1) return 'menos de 1 centavo'
  if (c < 100) return `${c} ${c === 1 ? 'centavo' : 'centavos'}`
  return `${(c / 100).toFixed(2).replace('.', ',')} dólares`
}
