/**
 * «Infraestructura»: lo que muestran la Tabla y el Mapa global, sacado del modelo de arquitectura del motor
 * (docs/arquitectura/contrato.md). Funciones puras, sin React, para poder probarlas. Nada se inventa: si el modelo no trae
 * un dato (región, plan, costo), se dice que no se sabe.
 */
import { locale, t as tr } from '@/lib/idioma'
import { esGlobal, idaYVuelta, KM_AL_BORDE, distanciaKm, lugarDePais, lugarDeRegion, type Lugar } from './infra-regiones'
import type { Arquitectura, Componente, Costo, Escenario, EstadoFuente, Interaccion, Nota, Origen, Unidad } from './infra-tipos'

// ---------------------------------------------------------------- costos
/** Un número en el idioma de la pantalla, con separador de miles siempre (5.000) y a lo más un decimal. */
export const numero = (x: number) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 1, useGrouping: 'always' } as Intl.NumberFormatOptions).format(x)
/** «US$0», «≈ US$5», «US$20–45». */
export function dinero(mes: number, estimado = false, hasta?: number): string {
  const n = (x: number) => numero(x >= 100 ? Math.round(x) : x)
  const base = hasta != null && hasta > mes ? `US$${n(mes)}–${n(hasta)}` : `US$${n(mes)}`
  return estimado && !(hasta != null && hasta > mes) && mes > 0 ? `≈ ${base}` : base
}
export interface TextoCosto { cifra: string; nota: string; gratis: boolean; deLaCuenta: boolean }
/**
 * El costo de un componente como se lee en la tabla. Lo leído en la cuenta o lo que indicó la persona no se estima:
 * se muestra tal cual, con «según tu cuenta» / «lo que indicaste».
 */
export function textoCosto(c: Costo | undefined, origen: Origen | undefined): TextoCosto {
  if (origen === 'cuenta') return { cifra: c && c.mes > 0 ? dinero(c.mes) : '—', nota: tr('arquitectura-infra.costo.segun_cuenta'), gratis: false, deLaCuenta: true }
  if (origen === 'persona') return { cifra: c && (c.mes > 0 || c.nota) ? dinero(c.mes) : '—', nota: tr('arquitectura-infra.costo.lo_que_indicaste'), gratis: false, deLaCuenta: true }
  if (!c) return { cifra: '—', nota: tr('arquitectura-infra.costo.sin_dato'), gratis: false, deLaCuenta: false }
  // costo desconocido (p. ej. un servicio que solo está en la consola): el motor manda mes null
  if (c.mes == null || !Number.isFinite(c.mes)) return { cifra: '—', nota: c.nota ?? tr('arquitectura-infra.costo.sin_dato'), gratis: false, deLaCuenta: false }
  const nota = c.nota ?? (c.mes === 0 ? tr('arquitectura-infra.costo.plan_gratis') : c.estimado ? tr('arquitectura-infra.costo.estimado') : tr('arquitectura-infra.costo.precio_publico'))
  return { cifra: dinero(c.mes, c.estimado), nota, gratis: c.mes === 0, deLaCuenta: false }
}

// ---------------------------------------------------------------- etiquetas
export const ORIGENES: Origen[] = ['codigo', 'config', 'cuenta', 'persona', 'recomendado']
export function etiquetaOrigen(o: Origen, fecha?: string): string {
  if (o === 'cuenta' && fecha) return tr('arquitectura-infra.origen.cuenta_fecha', { fecha: fechaCorta(fecha) })
  return tr(`arquitectura-infra.origen.${o}`)
}
export const fechaCorta = (iso: string) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
const ZONAS = ['na-este', 'na-centro', 'na-oeste', 'mexico', 'sudamerica', 'europa', 'asia', 'oceania', 'africa', 'medio-oriente'] as const
export const nombreZona = (l: Lugar) => (ZONAS.includes(l.zona) ? tr(`arquitectura-infra.zona.${l.zona}`) : l.zona)
/** «EE. UU. Este · us-east-1», o la región tal cual si no se conoce. */
export function textoRegion(region?: string): string | null {
  if (!region) return null
  if (esGlobal(region)) return tr('arquitectura-infra.region.global')
  const l = lugarDeRegion(region)
  return l ? `${nombreZona(l)} · ${region}` : region
}

// ---------------------------------------------------------------- filas de la tabla
export type DestinoCambiar = { to: '/mi/terminar'; search: { pestana: 'internet' } } | { to: '/conexiones'; search: { ver: string } } | { to: '/conectar' }
export interface Fila {
  c: Componente
  unidad: Unidad | null
  /** dónde corre hoy, en palabras */
  ahora: string
  ahoraLocal: boolean
  costo: TextoCosto
  /** los tres costos de este componente (ahora / al publicar / con N personas) */
  escenarios: { id: Escenario['id']; costo: TextoCosto; plan?: string }[]
  origen: Origen
  cambiar: DestinoCambiar
}
/** Lo que corre en los aparatos de las personas no se publica en ningún lado: no lleva fila salvo que tenga dónde publicarse. */
const conFila = (c: Componente, u: Unidad | null) => c.capa !== 'cliente' || !!u

export function destinoCambiar(c: Componente): DestinoCambiar {
  if (c.capa === 'terceros' || c.capa === 'observabilidad') return c.proveedor?.conexion ? { to: '/conexiones', search: { ver: c.proveedor.conexion } } : { to: '/conectar' }
  return { to: '/mi/terminar', search: { pestana: 'internet' } }
}

export function dondeAhora(c: Componente, m: Arquitectura): { texto: string; local: boolean } {
  const plan = escenario(m, 'ahora')?.unidades.find((u) => u.componente === c.id)?.plan
  // local: localhost o algo sin dirección de internet (un archivo, «en tu computador»)
  if (plan) return { texto: plan, local: /localhost|127\.0\.0\.1/i.test(plan) || !/https?:|\b[a-z0-9-]+\.(co|com|app|io|dev|net|org|cloud|sh|run)\b/i.test(plan) }
  if (c.origen === 'cuenta' || (c.origenes.includes('cuenta') && c.cuenta)) return { texto: tr('arquitectura-infra.ahora.en_tu_cuenta', { region: c.cuenta?.region ?? c.detalle?.region ?? '' }).replace(/ · $/, ''), local: false }
  if (c.capa === 'terceros' || c.capa === 'observabilidad') {
    if (c.estado === 'prueba') return { texto: tr('arquitectura-infra.ahora.de_prueba'), local: true }
    if (c.estado === 'falta') return { texto: tr('arquitectura-infra.ahora.falta_conectar'), local: true }
    if (c.estado === 'funciona') return { texto: tr('arquitectura-infra.ahora.conectado'), local: false }
    return { texto: tr('arquitectura-infra.ahora.no_se'), local: true }
  }
  if (c.origen === 'persona') return { texto: tr('arquitectura-infra.ahora.lo_indicaste'), local: false }
  // un servicio de una nube o plataforma que el código ya usa (SDK, hostname): corre allá, no en el computador
  if (c.proveedor && c.proveedor.id !== 'computador') {
    const region = c.detalle?.region ?? c.cuenta?.region
    return { texto: region ? tr('arquitectura-infra.ahora.en_proveedor_region', { proveedor: c.proveedor.nombre, region }) : tr('arquitectura-infra.ahora.en_proveedor', { proveedor: c.proveedor.nombre }), local: false }
  }
  const puerto = c.detalle?.puertos?.[0]
  if (puerto && (c.capa === 'servidor' || c.capa === 'cliente')) return { texto: `localhost:${puerto}`, local: true }
  if (c.tipo === 'base' && /sqlite/i.test(`${c.id} ${c.tecnologia ?? ''}`)) return { texto: tr('arquitectura-infra.ahora.archivo_sqlite'), local: true }
  if (c.id.startsWith('compose:') || c.detalle?.imagen) return { texto: tr('arquitectura-infra.ahora.docker'), local: true }
  return { texto: tr('arquitectura-infra.ahora.tu_computador'), local: true }
}

export const escenario = (m: Arquitectura, id: Escenario['id']) => m.despliegue.escenarios.find((e) => e.id === id)
export const unidadDe = (m: Arquitectura, id: string) => m.despliegue.unidades.find((u) => u.componente === id) ?? null

const ORDEN_CAPA: Record<Componente['capa'], number> = { cliente: 0, borde: 1, servidor: 2, datos: 3, terceros: 4, observabilidad: 5 }
export function filas(m: Arquitectura): Fila[] {
  return m.componentes
    .map((c) => ({ c, u: unidadDe(m, c.id) }))
    .filter(({ c, u }) => conFila(c, u))
    .sort((a, b) => ORDEN_CAPA[a.c.capa] - ORDEN_CAPA[b.c.capa])
    .map(({ c, u }) => {
      const origenCosto = u?.origen === 'cuenta' || u?.origen === 'persona' ? u.origen : c.origen === 'cuenta' || c.origen === 'persona' ? c.origen : undefined
      const a = dondeAhora(c, m)
      return {
        c,
        unidad: u,
        ahora: a.texto,
        ahoraLocal: a.local,
        costo: textoCosto(u?.costo, origenCosto),
        escenarios: m.despliegue.escenarios.map((e) => {
          const x = e.unidades.find((y) => y.componente === c.id)
          return { id: e.id, costo: textoCosto(x?.costo, origenCosto), plan: x?.plan }
        }),
        // el origen de DÓNDE corre: el de la unidad de despliegue (declarado, recomendado…), salvo que la parte misma venga de la cuenta o de la persona
        origen: c.origen === 'cuenta' || c.origen === 'persona' || !u ? c.origen : u.origen,
        cambiar: destinoCambiar(c),
      }
    })
}

// ---------------------------------------------------------------- las tres cifras
export interface Cifra { id: Escenario['id']; cifra: string; detalle: string; supuestos: string[]; personas: number | null; deLaCuenta: boolean }
export function cifras(m: Arquitectura): Cifra[] {
  const tieneCuenta = m.despliegue.unidades.some((u) => u.origen === 'cuenta' || u.origen === 'persona')
  return (['ahora', 'publicar', 'crecer'] as const).map((id) => {
    const e = escenario(m, id)
    if (!e) return { id, cifra: '—', detalle: tr('arquitectura-infra.cifras.sin_dato'), supuestos: [], personas: null, deLaCuenta: false }
    const hasta = id === 'crecer' ? rangoHasta(e) : undefined
    const cifra = dinero(e.total.mes, e.total.estimado, hasta)
    const todoLocal = id === 'ahora' && e.total.mes === 0 && m.componentes.filter((c) => c.capa === 'servidor' || c.capa === 'datos').every((c) => dondeAhora(c, m).local)
    const detalle =
      id === 'ahora' ? (todoLocal ? tr('arquitectura-infra.cifras.todo_local') : tr('arquitectura-infra.cifras.al_mes'))
      : id === 'publicar' ? (e.total.estimado ? tr('arquitectura-infra.cifras.al_mes_estimado') : tr('arquitectura-infra.cifras.al_mes'))
      : e.personas != null ? tr('arquitectura-infra.cifras.con_personas', { n: numero(e.personas) }) : tr('arquitectura-infra.cifras.al_mes_estimado')
    return { id, cifra, detalle, supuestos: e.supuestos, personas: e.personas, deLaCuenta: tieneCuenta && id !== 'ahora' }
  })
}
/** El motor puede dar un rango en la nota del total («hasta 45»); si no, sin rango. */
const rangoHasta = (e: Escenario) => {
  const x = /(?:hasta|–|-)\s*(?:US\$)?\s*(\d+(?:[.,]\d+)?)/i.exec(e.total.nota ?? '')
  return x ? Number(x[1]!.replace(',', '.')) : undefined
}

// ---------------------------------------------------------------- cuentas y lo configurado a mano
export interface AvisoCuenta { f: EstadoFuente; tipo: 'leida' | 'leer' | 'conectar' | 'error' | 'sin-adaptador' }
/**
 * Una franja por proveedor de nube que importa: los leídos (con fecha y «Volver a leer mi cuenta») y los que tienen
 * señales en el código pero sin detalle («Puede haber servicios configurados a mano…»).
 */
export function avisosCuenta(m: Arquitectura): AvisoCuenta[] {
  const consola = new Set(m.notas.filter((n) => n.tipo === 'consola').flatMap((n) => n.componentes.map((id) => m.componentes.find((c) => c.id === id)?.proveedor?.id).filter(Boolean) as string[]))
  return m.fuentes
    .filter((f) => f.estado === 'leida' || f.estado === 'error' || f.señales.length > 0 || consola.has(f.proveedor))
    .map((f) => ({ f, tipo: f.estado === 'leida' ? 'leida' : f.estado === 'conectada' ? 'leer' : f.estado === 'error' ? 'error' : f.estado === 'sin-adaptador' ? 'sin-adaptador' : 'conectar' }))
}
/** Notas «consola» sin proveedor de cuenta conocido (p. ej. un hostname de un panel que Puzel no sabe leer). */
export const notasConsola = (m: Arquitectura): Nota[] => m.notas.filter((n) => n.tipo === 'consola')

// ---------------------------------------------------------------- notas de un componente
export const notasDe = (m: Arquitectura, id: string) => m.notas.filter((n) => n.componentes.includes(id))
export const interaccionesDe = (m: Arquitectura, id: string) => ({ salen: m.interacciones.filter((i) => i.de === id), llegan: m.interacciones.filter((i) => i.a === id) })

// ---------------------------------------------------------------- el Mapa global
export const TARJETA = { w: 232, h: 76 }
const GAP_FRANJA = 8
const PAD_X = 46
/** espacio entre las tarjetas de dos franjas vecinas: cabe una etiqueta como «abren la app» */
const PASILLO = PAD_X * 2 + GAP_FRANJA
const PAD_Y = 52
const SEP_Y = 22
export type IdFranja = 'personas' | 'borde' | `servidor:${string}` | 'datos'
export interface Franja { id: IdFranja; titulo: string; x: number; w: number }
export interface Tarjeta { id: string; franja: IdFranja; x: number; y: number; w: number; h: number; componentes: string[]; region: string | null; ci?: boolean }
export interface Flecha { id: string; de: string; a: string; puntos: { x: number; y: number }[]; estilo: 'pedido' | 'publicacion' | 'falta'; etiqueta: string; etiquetaEn: { x: number; y: number }; aria: string; interacciones: Interaccion[] }
export interface Plano { w: number; h: number; franjas: Franja[]; tarjetas: Tarjeta[]; flechas: Flecha[] }

/** A qué franja va cada componente, según dónde correría al publicarla. */
export function franjaDe(c: Componente, u: Unidad | null): IdFranja {
  if (c.capa === 'cliente' && !u) return 'personas'
  if (c.capa === 'borde' || (u && esGlobal(u.region)) || (c.capa === 'cliente' && u)) return 'borde'
  if (c.capa === 'servidor') {
    const l = lugarDeRegion(u?.region ?? c.detalle?.region)
    return `servidor:${l ? `${l.zona}|${l.ciudad}` : (u?.region ?? c.detalle?.region ?? '?')}`
  }
  return 'datos'
}

/** La región que comparten las tarjetas de una franja, o null si son varias o ninguna. */
const regionComun = (ts: Tarjeta[]) => {
  const rs = [...new Set(ts.map((t) => t.region).filter(Boolean))]
  return rs.length === 1 && ts.every((t) => t.region) ? rs[0]! : null
}

export function planoMapa(m: Arquitectura): Plano {
  const porComp = new Map<string, string>() // componente → tarjeta
  const tarjetas: Tarjeta[] = []
  // las personas: una sola tarjeta con todos los clientes sin dónde publicarse
  const clientes = m.componentes.filter((c) => franjaDe(c, unidadDe(m, c.id)) === 'personas')
  tarjetas.push({ id: 'personas', franja: 'personas', x: 0, y: 0, ...TARJETA, componentes: clientes.map((c) => c.id), region: null })
  clientes.forEach((c) => porComp.set(c.id, 'personas'))
  for (const c of m.componentes) {
    if (porComp.has(c.id)) continue
    const u = unidadDe(m, c.id)
    // un componente dentro de otro (worker en un servicio de compose) va en la tarjeta de su padre si comparten unidad
    const padre = c.padre && porComp.get(c.padre)
    if (padre && !u) {
      porComp.set(c.id, padre)
      tarjetas.find((t) => t.id === padre)!.componentes.push(c.id)
      continue
    }
    tarjetas.push({ id: c.id, franja: franjaDe(c, u), x: 0, y: 0, ...TARJETA, componentes: [c.id], region: u?.region ?? c.detalle?.region ?? c.cuenta?.region ?? null })
    porComp.set(c.id, c.id)
  }
  // la publicación: GitHub Actions si el repo lo declara
  const ci = m.despliegue.declarado.find((d) => d.tipo === 'github-actions')
  if (ci) tarjetas.push({ id: 'ci', franja: 'borde', x: 0, y: 0, ...TARJETA, componentes: [], region: null, ci: true })

  // franjas, de izquierda a derecha
  const servidores = [...new Set(tarjetas.filter((t) => t.franja.startsWith('servidor:')).map((t) => t.franja))].sort()
  const orden: IdFranja[] = ['personas', 'borde', ...(servidores as IdFranja[]), 'datos']
  const usadas = orden.filter((f) => f === 'personas' || tarjetas.some((t) => t.franja === f && !t.ci))
  if (ci && !usadas.includes('borde')) usadas.splice(1, 0, 'borde')
  const franjas: Franja[] = []
  let x = 0
  const MAX_FILAS = 5
  let alto = 0
  for (const f of usadas) {
    const ts = tarjetas.filter((t) => t.franja === f && !t.ci)
    const cols = Math.max(1, Math.ceil(ts.length / MAX_FILAS))
    const w = cols * TARJETA.w + (cols - 1) * 16 + PAD_X * 2
    franjas.push({ id: f, titulo: tituloFranja(f, ts), x, w })
    const filasN = Math.min(MAX_FILAS, Math.max(1, ts.length))
    alto = Math.max(alto, filasN * TARJETA.h + (filasN - 1) * SEP_Y)
    x += w + GAP_FRANJA
  }
  const ancho = x - GAP_FRANJA
  const hayCi = tarjetas.some((t) => t.ci)
  const altoTotal = PAD_Y + alto + (hayCi ? TARJETA.h + 70 : 0) + 56
  const medio = PAD_Y + alto / 2
  for (const f of franjas) {
    const ts = tarjetas.filter((t) => t.franja === f.id && !t.ci)
    const filasN = Math.min(MAX_FILAS, Math.max(1, ts.length))
    ts.forEach((t, i) => {
      const col = Math.floor(i / MAX_FILAS)
      const fila = i % MAX_FILAS
      const enCol = Math.min(MAX_FILAS, ts.length - col * MAX_FILAS)
      const h = enCol * TARJETA.h + (enCol - 1) * SEP_Y
      t.x = f.x + PAD_X + col * (TARJETA.w + 16)
      t.y = Math.round(medio - h / 2 + fila * (TARJETA.h + SEP_Y))
      void filasN
    })
  }
  const ciT = tarjetas.find((t) => t.ci)
  if (ciT) {
    // entre el borde y el servidor, abajo
    const b = franjas.find((f) => f.id === 'borde')!
    const sig = franjas[franjas.indexOf(b) + 1]
    ciT.x = Math.round(sig ? b.x + b.w - TARJETA.w / 2 : b.x + PAD_X)
    ciT.y = PAD_Y + alto + 56
  }
  const flechas = trazarFlechas(m, tarjetas, porComp, ci ? m.despliegue.unidades.filter((u) => ['vercel', 'netlify', 'cloudflare', 'render', 'railway', 'fly', 'aws'].includes(u.proveedor)).map((u) => porComp.get(u.componente)).filter((x): x is string => !!x) : [])
  return { w: ancho, h: altoTotal, franjas, tarjetas, flechas }
}

function tituloFranja(f: IdFranja, ts: Tarjeta[]): string {
  if (f === 'personas') return tr('arquitectura-infra.franja.personas')
  if (f === 'borde') return tr('arquitectura-infra.franja.borde')
  const r = regionComun(ts)
  const l = r ? lugarDeRegion(r) : null
  if (f === 'datos') return l ? tr('arquitectura-infra.franja.datos_en', { lugar: nombreZona(l) }) : tr('arquitectura-infra.franja.datos')
  if (l) return tr('arquitectura-infra.franja.servidor_en', { lugar: nombreZona(l) })
  const raw = f.slice('servidor:'.length)
  return raw === '?' ? tr('arquitectura-infra.franja.servidor_sin_region') : tr('arquitectura-infra.franja.servidor_en', { lugar: raw })
}

const PROTO_CORTO: Record<string, string> = { sql: 'SQL', redis: 'Redis', graphql: 'GraphQL', trpc: 'tRPC', rsc: 'RSC', websocket: 'WebSocket', sse: 'SSE', smtp: 'SMTP', rest: 'REST', https: 'HTTPS', sdk: 'API', webhook: 'webhook', cola: 'cola', archivo: 'archivos', interno: 'interno' }
/** «abren la app» solo cuando la persona llega a la entrada (el borde, las páginas o donde se publican sus archivos). */
function etiquetaDe(is: Interaccion[], deTarjeta: string, destino?: Componente): string {
  const i = is[0]
  const entrada = !destino || destino.capa === 'borde' || destino.capa === 'cliente' || destino.tipo === 'web'
  if (!i || (deTarjeta === 'personas' && entrada && ['https', 'rsc'].includes(i.protocolo))) return tr('arquitectura-infra.flecha.abren_la_app')
  const p = PROTO_CORTO[i.protocolo] ?? i.protocolo
  return is.length > 1 && new Set(is.map((x) => x.protocolo)).size > 1 ? `${p} +${is.length - 1}` : p
}

function trazarFlechas(m: Arquitectura, ts: Tarjeta[], porComp: Map<string, string>, destinosCi: string[]): Flecha[] {
  const tarjeta = (id: string) => ts.find((t) => t.id === id)!
  const pares = new Map<string, Interaccion[]>()
  // lo que hace el navegador o el celular sale de los aparatos de las personas, aunque sus archivos se publiquen en el borde
  const capa = (id: string) => m.componentes.find((c) => c.id === id)?.capa
  for (const i of m.interacciones) {
    const a = capa(i.de) === 'cliente' ? 'personas' : porComp.get(i.de)
    const b = porComp.get(i.a)
    if (!a || !b || a === b) continue
    const k = `${a}→${b}`
    pares.set(k, [...(pares.get(k) ?? []), i])
  }
  // entradas por lado: para repartir las puntas y que no se monten
  const lados = new Map<string, number>()
  const usar = (k: string) => {
    const n = lados.get(k) ?? 0
    lados.set(k, n + 1)
    return n
  }
  const flechas: Flecha[] = []
  // las personas bajan la página desde donde se publican sus archivos
  for (const t of ts) {
    if (t.id === 'personas' || !t.componentes.some((id) => capa(id) === 'cliente')) continue
    const k = `personas→${t.id}`
    if (!pares.has(k)) pares.set(k, [])
  }
  for (const [k, is] of pares) {
    const [a, b] = k.split('→') as [string, string]
    const A = tarjeta(a)
    const B = tarjeta(b)
    const falta = is.length > 0 && is.every((i) => i.estado === 'falta')
    const puntos = codo(A, B, usar(`${a}:sale`), usar(`${b}:entra`), ts, usar('carril'))
    const etiqueta = etiquetaDe(is, a, m.componentes.find((c) => c.id === B.componentes[0]))
    // la etiqueta va sobre la línea de llegada, en el centro del pasillo (cabe entera); si rodea tarjetas, en el carril
    const fin = puntos[puntos.length - 1]!
    const antes = puntos[puntos.length - 2]!
    const horizontal = Math.abs(fin.y - antes.y) < 1 && Math.abs(fin.x - antes.x) > 1
    const ancho = etiqueta.length * 6.5 + 10
    const tramo = Math.abs(fin.x - antes.x)
    const etiquetaEn = puntos.length > 4 || !horizontal ? medioMasLargo(puntos)
      : tramo >= ancho && (puntos.length > 2 || tramo > PASILLO * 2) ? { x: (fin.x + antes.x) / 2, y: fin.y } // sobre la línea de llegada: con varias llegadas no se montan
      : { x: fin.x + (fin.x > antes.x ? -1 : 1) * (PASILLO / 2), y: fin.y - 10 }
    flechas.push({ id: k, de: a, a: b, puntos, estilo: falta ? 'falta' : 'pedido', etiqueta, etiquetaEn, aria: '', interacciones: is })
  }
  const ci = ts.find((t) => t.ci)
  if (ci) {
    ;[...new Set(destinosCi)].forEach((d, i) => {
      const B = tarjeta(d)
      const sx = ci.x + ci.w / 2 + (i - (destinosCi.length - 1) / 2) * 24
      const y1 = B.y + B.h
      const midY = ci.y - 22 - i * 8
      const puntos = [{ x: sx, y: ci.y }, { x: sx, y: midY }, { x: B.x + B.w / 2, y: midY }, { x: B.x + B.w / 2, y: y1 }]
      flechas.push({ id: `ci→${d}`, de: 'ci', a: d, puntos: limpiar(puntos), estilo: 'publicacion', etiqueta: i === 0 ? tr('arquitectura-infra.flecha.publica') : '', etiquetaEn: { x: sx + 8, y: midY + 14 }, aria: '', interacciones: [] })
    })
  }
  return flechas
}
type Pt = { x: number; y: number }
/** Una línea en ángulo recto de borde a borde: sale por el lado que mira al otro. */
function codo(A: Tarjeta, B: Tarjeta, nSale: number, nEntra: number, todas: Tarjeta[] = [], nCarril = 0): Pt[] {
  const desf = (n: number) => (n === 0 ? 0 : (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 18)
  const ay = A.y + A.h / 2 + desf(nSale)
  const by = B.y + B.h / 2 + desf(nEntra)
  if (Math.abs(A.x - B.x) < 4) {
    // misma columna: por abajo/arriba
    const [arr, aba] = A.y < B.y ? [A, B] : [B, A]
    const x = A.x + A.w / 2 + desf(nSale)
    return A === arr ? [{ x, y: arr.y + arr.h }, { x, y: aba.y }] : [{ x, y: aba.y }, { x, y: arr.y + arr.h }]
  }
  const derecha = B.x > A.x
  const x1 = derecha ? A.x + A.w : A.x
  const x2 = derecha ? B.x : B.x + B.w
  // el quiebre va en el pasillo justo antes de la tarjeta de llegada
  const xm = derecha ? x2 - PASILLO / 2 - desf(nEntra) / 3 : x2 + PASILLO / 2 + desf(nEntra) / 3
  // si hay tarjetas de otras franjas en el camino, se rodean por un carril bajo ellas (nunca se pasa por debajo de una)
  const [izq, der] = derecha ? [x1, xm] : [xm, x1]
  const enMedio = todas.filter((t) => t !== A && t !== B && t.x < der && t.x + t.w > izq)
  const choca = (y: number) => enMedio.some((t) => y > t.y - 6 && y < t.y + t.h + 6)
  if (enMedio.length && (choca(ay) || choca(by))) {
    // por arriba o por abajo, lo que quede más cerca (arriba no puede pisar los títulos de las franjas)
    const abajo = Math.max(...enMedio.map((t) => t.y + t.h)) + 16 + nCarril * 10
    const arriba = Math.min(...enMedio.map((t) => t.y)) - 16 - nCarril * 10
    const carril = arriba >= 36 && Math.abs(ay - arriba) + Math.abs(by - arriba) < Math.abs(ay - abajo) + Math.abs(by - abajo) ? arriba : abajo
    const xa = derecha ? x1 + PASILLO / 2 - 6 : x1 - PASILLO / 2 + 6
    return limpiar([{ x: x1, y: ay }, { x: xa, y: ay }, { x: xa, y: carril }, { x: xm, y: carril }, { x: xm, y: by }, { x: x2, y: by }])
  }
  if (Math.abs(ay - by) < 2) return [{ x: x1, y: ay }, { x: x2, y: ay }]
  return limpiar([{ x: x1, y: ay }, { x: xm, y: ay }, { x: xm, y: by }, { x: x2, y: by }])
}
const limpiar = (ps: Pt[]) => ps.filter((p, i) => i === 0 || p.x !== ps[i - 1]!.x || p.y !== ps[i - 1]!.y)
function medioMasLargo(ps: Pt[]): Pt {
  let mejor = { l: -1, p: ps[0]! }
  for (let i = 1; i < ps.length; i++) {
    const l = Math.hypot(ps[i]!.x - ps[i - 1]!.x, ps[i]!.y - ps[i - 1]!.y)
    if (l > mejor.l) mejor = { l, p: { x: (ps[i]!.x + ps[i - 1]!.x) / 2, y: (ps[i]!.y + ps[i - 1]!.y) / 2 } }
  }
  return mejor.p
}

// ---------------------------------------------------------------- latencia estimada
export interface Latencia { pagina: number | null; datos: number | null; base: { servidor: string | null; datos: string | null; borde: boolean } }
/**
 * Lo que tardaría, ida y vuelta, para una persona en `pais`: abrir la página (hasta el borde o el servidor) y un pedido
 * con datos (persona → servidor → base, una consulta). Solo con regiones conocidas; si falta una, null.
 */
export function latencia(m: Arquitectura, pais: string): Latencia {
  const p = lugarDePais(pais)
  const vacio: Latencia = { pagina: null, datos: null, base: { servidor: null, datos: null, borde: false } }
  if (!p) return vacio
  const reg = (c: Componente) => unidadDe(m, c.id)?.region ?? c.detalle?.region ?? c.cuenta?.region
  const servidor = m.componentes.find((c) => c.capa === 'servidor' && (c.tipo === 'web' || c.tipo === 'api' || c.tipo === 'funcion') && lugarDeRegion(reg(c)))
  const base = m.componentes.find((c) => c.capa === 'datos' && c.tipo === 'base' && lugarDeRegion(reg(c)))
  const borde = m.componentes.some((c) => c.capa === 'borde' || (c.capa === 'cliente' && esGlobal(unidadDe(m, c.id)?.region)) || esGlobal(unidadDe(m, c.id)?.region))
  const ls = servidor ? lugarDeRegion(reg(servidor)) : null
  const lb = base ? lugarDeRegion(reg(base)) : null
  const pagina = borde ? idaYVuelta(KM_AL_BORDE) : ls ? idaYVuelta(distanciaKm(p, ls)) : null
  // sin servidor propio, el navegador le pide directo a la base (p. ej. Supabase desde el navegador)
  const directo = !ls && lb && m.interacciones.some((i) => i.a === base!.id && m.componentes.find((c) => c.id === i.de)?.capa === 'cliente')
  const datos = ls && lb ? idaYVuelta(distanciaKm(p, ls)) + idaYVuelta(distanciaKm(ls, lb)) : directo ? idaYVuelta(distanciaKm(p, lb!)) : ls && !base ? idaYVuelta(distanciaKm(p, ls)) : null
  return { pagina, datos, base: { servidor: servidor ? (reg(servidor) ?? null) : null, datos: base ? (reg(base) ?? null) : null, borde } }
}
