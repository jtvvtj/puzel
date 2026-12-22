/**
 * Reglas de calidad de apps completas (data/reglas/reglas.json, sacadas de apps grandes de código abierto): cuáles le
 * tocan a cada app según el pedido y el proyecto, y el ciclo «lista corta → construir → comprobar → corregir de a 4».
 * Las de cada pieza suelta (idempotencia de efectos, accesibilidad…) están en rules.ts.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PUZEL_ROOT } from './paths'
import { readEstado, updateEstado, type EstadoRegla } from './estado'
import { t as tr } from './idioma'
import { fold } from './lexicon'
import type { Resultado, Sonda } from './comprobar/arnes'
import { GUIAS } from './comprobar/guias'
import { huella, sinEnlaces } from './comprobar/codigo'

export interface Regla {
  n: number
  grupo: string
  cuando: string[]
  regla: string
  prueba: string
  ejemplos: { repo: string; url: string }[]
}
let cache: Regla[] | undefined
export const REGLAS_PATH = join(PUZEL_ROOT, 'data', 'reglas', 'reglas.json')
export const reglas = (): Regla[] => (cache ??= JSON.parse(readFileSync(REGLAS_PATH, 'utf8')) as Regla[])

/** Tipo de app y rasgos que se reconocen en el pedido. */
export const TIPOS = ['tienda', 'aprendizaje', 'reservas', 'chat', 'suscripciones', 'contabilidad', 'salud', 'archivos', 'contenido', 'ia', 'celular', 'delivery', 'juego', 'video'] as const
const RASGOS: [string, RegExp][] = [
  ['tienda', /\b(tienda|ecommerce|e-commerce|carrito|catalogo de productos|vender productos|shop|store)\b/],
  ['aprendizaje', /\b(aprend\w+|cursos?|lecciones|tarjetas de estudio|flashcards|duolingo|quiz|examenes)\b/],
  ['reservas', /\b(reservas?|reservar|citas?|agendar|agenda de horas|entradas para|booking)\b/],
  ['chat', /\b(chat|mensajeria|mensajes entre|red social|comunidad|foro)\b/],
  ['suscripciones', /\b(suscripcion(es)?|saas|planes mensuales|por equipo|multiempresa)\b/],
  ['contabilidad', /\b(contabilidad|contable|asientos|libro mayor|facturacion|billetera)\b/],
  ['salud', /(?<!\/)\b(salud|pacientes?|fichas? medicas?|clinica|medico)\b/],
  ['archivos', /\b(subir archivos|archivos compartidos|galeria de fotos|fotos|drive|almacenamiento de archivos)\b/],
  ['contenido', /\b(blog|noticias|revista|articulos|publicaciones|cms)\b/],
  ['ia', /\b(inteligencia artificial|asistente (de|con) ia|\bia\b|chatbot|gpt|llm)\b/],
  ['celular', /\b(app movil|celular|android|iphone|ios|expo|react native)\b/],
  ['delivery', /\b(delivery|repartos?|repartidor\w*|a domicilio)\b/],
  ['juego', /\b(juegos?|videojuegos?|multijugador|batalla naval)\b/],
  ['video', /\b(videos?|streaming|youtube)\b/],
  ['login', /\b(login|cuentas?|iniciar sesion|registro|registrarse|usuarios|api\/cuentas)\b/],
  ['pagos', /\b(pagos?|pagar|cobr\w+|checkout|pasarela|stripe|webpay|mercado ?pago|suscripcion(es)?)\b/],
  ['correo', /\b(correos?|email|e-mail)\b/],
]
const SIN_SERVIDOR = /\b(sin|no hace falta|no necesita|no hay) (un )?(backend|servidor|base de datos)\b/
/** ¿El pedido necesita servidor y base de datos? (y no dice lo contrario) */
export function pideServidor(pedido: string): boolean {
  const t = fold(pedido)
  if (SIN_SERVIDOR.test(t)) return false
  return /\b(servidor|backend|base de datos|sqlite|postgres|api rest)\b|\/api\//.test(t)
}
export function rasgosDe(pedido: string): Set<string> {
  const t = fold(pedido)
  const r = new Set(RASGOS.filter(([, re]) => re.test(t)).map(([k]) => k))
  if (pideServidor(pedido)) r.add('servidor')
  // de los tipos de app vale solo el principal: sus reglas suponen que la app completa es de eso
  const tipo = tipoDe(pedido)
  for (const k of TIPOS) if (k !== tipo) r.delete(k)
  if (tipo !== 'celular') r.add('web')
  return r
}
/** El tipo principal: el que se nombra primero («asistente con IA para una tienda» es de IA). */
export function tipoDe(pedido: string): string | null {
  const t = fold(pedido)
  const donde = RASGOS.filter(([k]) => (TIPOS as readonly string[]).includes(k)).map(([k, re]) => [k, t.search(re)] as const).filter(([, i]) => i >= 0)
  return donde.sort((a, b) => a[1] - b[1])[0]?.[0] ?? null
}
export const aplicables = (rasgos: Set<string>): Regla[] => reglas().filter((r) => r.cuando.some((k) => rasgos.has(k)))

/** Comprobaciones automáticas que existen para un tipo de app. */
export async function sondasDe(tipo: string | null): Promise<Record<number, Sonda>> {
  const { SONDAS } = await import('./comprobar/indice')
  return SONDAS[tipo ?? ''] ?? {}
}

const linea = (r: Regla) => `${r.n}. ${GUIAS[r.n] ?? `${r.regla}.`}`
const LOTE = 4

/** Lista corta antes de construir: solo lo que el modelo tiene que hacer; lo que ya trae la base va en una línea. */
export async function listaReglas(pedido: string, conBase: boolean): Promise<string> {
  const rasgos = rasgosDe(pedido)
  const toca = aplicables(rasgos)
  const sondas = await sondasDe(tipoDe(pedido))
  const probadas = toca.filter((r) => sondas[r.n])
  const propias = probadas.filter((r) => GUIAS[r.n])
  const deBase = conBase ? probadas.filter((r) => !GUIAS[r.n]) : []
  const otras = toca.filter((r) => !sondas[r.n])
  return [
    tr('servicios-gasto.reglas.lista_titulo', { n: probadas.length }),
    ...propias.map(linea),
    ...(conBase ? (deBase.length ? [tr('servicios-gasto.reglas.lista_base', { n: deBase.length })] : []) : probadas.filter((r) => !GUIAS[r.n]).map(linea)),
    ...(otras.length ? [tr('servicios-gasto.reglas.lista_mano', { n: otras.length })] : []),
    'Cuando la app compile y arranque, llama puzel_reglas con comprobar: true: la prueba de verdad y te devuelve solo lo que falla, de a 4.',
  ].join('\n')
}

export interface Comprobacion {
  resultados: Resultado[]
  rasgos: string[]
  tipo: string | null
}
/** Cuántas veces seguidas ya había fallado por lo mismo. */
const repetida = (r: Resultado, antes: Record<number, EstadoRegla>) => (antes[r.regla] && antes[r.regla]!.estado !== 'cumple' && antes[r.regla]!.detalle === r.detalle ? (antes[r.regla]!.veces ?? 1) : 0)
const INSISTE = 3
/** Levanta la app y corre las comprobaciones que le tocan. Guarda el avance en .puzel/estado.json. */
export async function comprobar(dirIn: string, pedido?: string, solo?: number[]): Promise<Comprobacion> {
  const dir = resolve(dirIn)
  if (!existsSync(join(dir, 'package.json'))) throw new Error(tr('servicios-gasto.reglas.no_hay_app', { dir }))
  // se leen desde afuera del encierro: un enlace dejado por el asistente mostraría archivos de la persona
  sinEnlaces(dir)
  const texto = pedido ?? readEstado(dir)?.pedidos.join('\n') ?? ''
  const rasgos = rasgosDe(texto)
  const tipo = tipoDe(texto)
  const sondas = await sondasDe(tipo)
  const todas = aplicables(rasgos).filter((r) => sondas[r.n] && (!solo?.length || solo.includes(r.n)))
  // desde la segunda vez, lo que trae la base y ya cumplía se vuelve a probar solo al final (cuando lo demás está bien)
  const antes = readEstado(dir)?.reglas ?? {}
  const yaBien = (r: Regla) => !GUIAS[r.n] && antes[r.n]?.estado === 'cumple'
  const lista = solo?.length ? todas : todas.filter((r) => !yaBien(r))
  const { correrSondas } = await import('./comprobar/arnes')
  let rutas: Record<string, string> = {}
  try {
    rutas = (JSON.parse(readFileSync(join(dir, '.puzel', 'contrato.json'), 'utf8')) as { rutas?: Record<string, string> }).rutas ?? {}
  } catch {}
  const correr = (l: Regla[]) => correrSondas(l.map((r) => [r.n, sondas[r.n]!]), dir, { rutas, aLaVez: 8 })
  let resultados = await correr(lista)
  const resto = todas.filter((r) => !lista.includes(r))
  if (resto.length) {
    if (resultados.every((r) => r.estado === 'cumple')) resultados = [...resultados, ...(await correr(resto))]
    else resultados = [...resultados, ...resto.map((r) => ({ regla: r.n, estado: 'cumple' as const, detalle: '', ms: 0 }))]
  }
  resultados.sort((a, b) => a.regla - b.regla)
  const version = huella(dir)
  updateEstado(dir, (e) => {
    const antes = e.reglas ?? {}
    e.reglas = { ...antes, ...Object.fromEntries(resultados.map((r): [number, EstadoRegla] => [r.regla, { estado: r.estado, detalle: r.detalle, version, cumplio: r.estado === 'cumple' || !!antes[r.regla]?.cumplio, ...(r.estado === 'cumple' ? {} : { veces: repetida(r, antes) + 1 }) }])) }
  })
  // las pruebas fijas de seguridad (hallazgos de ataques anteriores) se vuelven a correr al final, solo si lo demás cumple
  if (resultados.every((r) => r.estado === 'cumple')) {
    try {
      const { correrFijasGuardadas } = await import('./ciber/repetir')
      await correrFijasGuardadas(dir)
    } catch {}
  }
  return { resultados, rasgos: [...rasgos], tipo }
}

export function formatComprobacion(c: Comprobacion, antes: Record<number, EstadoRegla> = {}, o: { todas?: boolean } = {}): string {
  const total = c.resultados.length
  if (!total) return tr('servicios-gasto.reglas.comp_no_auto', { rasgos: c.rasgos.join(', ') || tr('servicios-gasto.reglas.ningun_rasgo') })
  const bien = c.resultados.filter((r) => r.estado === 'cumple')
  const mal = c.resultados.filter((r) => r.estado !== 'cumple')
  if (!mal.length) return tr('servicios-gasto.reglas.comp_cumple_las', { n: total })
  const por = new Map(reglas().map((r) => [r.n, r]))
  // si casi todo está sin comprobar, la causa suele ser una sola (no arranca, falta una ruta): se dice una vez
  const causas = new Map<string, number[]>()
  for (const r of mal.filter((x) => x.estado === 'no_comprobada')) causas.set(r.detalle, [...(causas.get(r.detalle) ?? []), r.regla])
  const comun = [...causas].sort((a, b) => b[1].length - a[1].length)[0]
  const out = [tr('servicios-gasto.reglas.comp_n_de_total', { bien: bien.length, total })]
  if (comun && comun[1].length >= 3) out.push(tr('servicios-gasto.reglas.comp_primero', { n: comun[1].length, detalle: comun[0] }))
  const propias = mal.filter((r) => !(comun && comun[1].length >= 3 && comun[1].includes(r.regla)))
  // a la cuarta vez por lo mismo, seguir intentando solo gasta: se deja dicho y la persona decide
  const trabadas = o.todas ? [] : propias.filter((r) => repetida(r, antes) >= INSISTE)
  const resto = propias.filter((r) => !trabadas.includes(r))
  // primero lo que antes cumplía y se rompió, luego las fallas, al final lo que no se pudo comprobar
  const peso = (r: Resultado) => (antes[r.regla]?.cumplio ? 0 : r.estado === 'falta' ? 1 : 2)
  resto.sort((a, b) => peso(a) - peso(b) || a.regla - b.regla)
  // si falta mucho, de a 8: de a 4 serían decenas de vueltas, y cada una relee toda la conversación
  const ver = o.todas ? resto : resto.slice(0, resto.length > 12 ? LOTE * 2 : LOTE)
  for (const r of ver) {
    const g = por.get(r.regla)!
    out.push(tr('servicios-gasto.reglas.comp_linea', { n: r.regla, regla: g.regla, antes: antes[r.regla]?.cumplio ? tr('servicios-gasto.reglas.comp_antes') : '', paso: r.detalle, debe: GUIAS[r.regla] ?? g.prueba }))
  }
  if (resto.length > ver.length) out.push(tr('servicios-gasto.reglas.comp_quedan', { n: resto.length - ver.length }))
  else if (resto.length || !trabadas.length) out.push(tr('servicios-gasto.reglas.comp_corrige'))
  if (trabadas.length) out.push(tr('servicios-gasto.reglas.comp_trabadas', { n: INSISTE, lista: trabadas.map((r) => `  ${r.regla}. ${por.get(r.regla)!.regla}: ${r.detalle}`).join('\n') }))
  return out.join('\n')
}

/** Todas las reglas que le tocan, con su estado y un ejemplo real (para `puzel reglas --todas`). */
export async function tablaReglas(pedido: string, estado: Record<number, EstadoRegla> = {}): Promise<string> {
  const rasgos = rasgosDe(pedido)
  const sondas = await sondasDe(tipoDe(pedido))
  const marca = { cumple: '✔', falta: '✖', no_comprobada: '?' } as const
  return aplicables(rasgos)
    .map((r) => `${estado[r.n] ? marca[estado[r.n]!.estado] : sondas[r.n] ? '·' : tr('servicios-gasto.reglas.tabla_a_mano')} ${r.n}. ${r.regla}${r.ejemplos[0] ? ` — ${r.ejemplos[0].repo}: ${r.ejemplos[0].url}` : ''}`)
    .join('\n')
}

/** Una línea para `puzel mapa`: cuántas reglas cumple según la última comprobación. */
export function calidadLine(dir: string): string {
  const r = Object.values(readEstado(resolve(dir))?.reglas ?? {})
  if (!r.length) return ''
  const bien = r.filter((x) => x.estado === 'cumple').length
  return tr('servicios-gasto.reglas.calidad_linea', { bien, total: r.length, comprobar: bien < r.length ? tr('servicios-gasto.reglas.calidad_comprobar') : '' })
}

interface Owasp {
  fuente: string
  url: string
  requisitos: { id: string; que: string; reglas: number[]; nota?: string }[]
}
/** Los 70 requisitos básicos de OWASP con lo que dicen las reglas que los comprueban (`puzel reglas --owasp`). */
export function tablaOwasp(dir: string): string {
  const o = JSON.parse(readFileSync(join(PUZEL_ROOT, 'data', 'reglas', 'owasp.json'), 'utf8')) as Owasp
  const est = readEstado(resolve(dir))?.reglas ?? {}
  const cuenta = { cumple: 0, falta: 0, otra: 0 }
  const lineas = o.requisitos.map((r) => {
    const e = r.reglas.map((n) => est[n]?.estado).filter((x) => x !== undefined)
    // falta si alguna falla; cumple solo si todas las que aplican a esta app se probaron bien
    const v = e.includes('falta') ? 'falta' : e.length && e.every((x) => x === 'cumple') ? 'cumple' : 'otra'
    cuenta[v]++
    return `${{ cumple: '✔', falta: '✖', otra: '·' }[v]} ${r.id} ${r.que}${r.reglas.length ? tr('servicios-gasto.reglas.owasp_regla', { n: r.reglas.length, lista: r.reglas.join(', ') }) : ''}${r.nota && v !== 'cumple' ? ` — ${r.nota}` : ''}`
  })
  return `${lineas.join('\n')}\n\n${tr('servicios-gasto.reglas.owasp_cumple', { bien: cuenta.cumple, total: o.requisitos.length, falta: cuenta.falta, otra: cuenta.otra })}\n${o.fuente}\n${o.url}`
}
