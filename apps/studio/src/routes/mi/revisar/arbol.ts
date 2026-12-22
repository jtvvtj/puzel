/**
 * «Revisar tu app» como árbol (diseño B): junta lo que encontró cada revisión (cómo está hecha, pruebas de uso, reglas
 * generales, código limpio y las reglas de la persona) en una lista de hallazgos, los agrupa por tipo, por archivo o por urgencia, y arma las
 * filas visibles del árbol con su manejo de teclado. Sin React: se prueba en arbol.test.ts.
 */
import type { DatosLimpio } from '@/escritorio/Limpio'
import type { DatosPerfil } from '@/escritorio/Perfil'
import type { DatosPruebas, Revision } from '../paginas'
import type { MisReglas } from './mis-reglas-tipos'
import { avanceMias, pedidoDe, queFallan } from './mis-reglas'
import { temaLimpio, textoLimpio, textoRegla } from '@/lib/textos-reglas'

export type Tipo = 'estructura' | 'pruebas' | 'reglas' | 'limpio' | 'mias'
export const TIPOS: readonly Tipo[] = ['reglas', 'estructura', 'pruebas', 'limpio', 'mias']
export type Urgencia = 'alta' | 'media' | 'baja'
export const URGENCIAS: readonly Urgencia[] = ['alta', 'media', 'baja']
export type Modo = 'tipo' | 'archivo' | 'urgencia'
export const MODOS: readonly Modo[] = ['tipo', 'archivo', 'urgencia']

/** Un lugar del código: la ruta (relativa a la app), el renglón si se sabe y una nota corta. */
export interface Lugar { ruta: string; linea?: number; nota?: string }
/** Lo que falta hacer cuando la revisión todavía no se corrió. */
export type Accion = 'probar' | 'perfil' | 'limpio'
export interface Hallazgo {
  clave: string
  tipo: Tipo
  titulo: string
  detalle: string
  /** Más alto, más urgente (los mismos pesos que tenía «Lo más urgente»). */
  peso: number
  /** Lo que va a la derecha de la fila si no hay archivo (el tema de la prueba, la sección…). */
  tema: string
  lugares: Lugar[]
  porque?: string
  /** El id de la regla (UNI-01, TER-08…), si tiene. */
  regla?: string
  fuente?: { url: string; nombre?: string }
  /** Cómo lo hace un programa conocido (pruebas de uso). */
  ejemplo?: { repo: string; url: string }
  /** Lo que se le deja escrito a la IA con «Pedir que lo arregle». */
  pedido?: string
  /** Si en vez de un arreglo hay que correr la revisión. */
  accion?: Accion
  /** Una regla de la persona: su id, cómo se comprobó y si la app cambió desde entonces. */
  mia?: { id: string; prueba: string; vieja: boolean }
}

export interface Datos {
  deCarpeta: boolean
  pagina: boolean
  rev: Revision | null
  pru: DatosPruebas | null
  per: DatosPerfil | null
  lim: DatosLimpio | null
  mias?: MisReglas | null
}
type T = (clave: string, vars?: Record<string, string | number>) => string

/** Las que importan más: ataques, claves, permisos, plata y datos de la gente. */
const DELICADO = new Set(['ataques', 'secretos', 'permisos', 'pagos', 'privacidad', 'cuentas', 'contabilidad', 'suscripciones'])

/**
 * Las reglas generales que van en «urgente»: las de claves, secretos y fallas. Por su id y no por su título, que viene en
 * el idioma en que se revisó. Al agregar una regla de esas en packages/puzel/src/perfiles, se suma aquí (lo vigila
 * arbol-urgencia.test.ts).
 */
export const URGENTES: ReadonlySet<string> = new Set([
  'UNI-01', 'UNI-02', 'UNI-03', 'UNI-08', 'UNI-09', 'UNI-30', 'TER-08',
  'AG06', 'AG23', 'AG27', 'AG38', 'BIB-26', 'BIB-37',
  'EL-CLAVE-1', 'EL-OTA-1', 'EL-OTA-4', 'EL-OTA-5', 'EL-RED-3',
])

/** «src/a.ts:12» → { ruta, linea }; un texto que no parece ruta → null. */
export function lugarDe(x: string): Lugar | null {
  const s = x.trim()
  const m = /^(.+?):(\d+)(?::\d+)?$/.exec(s)
  const ruta = m ? m[1]! : s
  if (!ruta || /\s/.test(ruta) || ruta.includes('..') || ruta.startsWith('/') || /^[a-z]+:\/\//i.test(ruta)) return null
  if (!/[./]/.test(ruta)) return null
  return m ? { ruta, linea: Number(m[2]) } : { ruta }
}

/** «app/(tienda)/mi página.tsx:3», tal como lo manda el motor: puede tener espacios o paréntesis. */
const lugarExacto = (x: string): Lugar => {
  const m = /^(.*):(\d+)$/.exec(x)
  return m ? { ruta: m[1]!, linea: Number(m[2]) } : { ruta: x }
}

/** Los lugares del código nombrados dentro de una frase («está en src/a.ts:12 y src/b.ts»), sin repetir. */
export function lugaresEn(frase: string): Lugar[] {
  const por = new Map<string, Lugar>()
  for (const x of frase.split(/[\s,;()«»"'`，；（）、。]+/)) {
    const l = lugarDe(x.replace(/[.:]+$/, ''))
    if (l && /\.[a-z]\w*$/i.test(l.ruta) && (l.linea || l.ruta.includes('/'))) por.set(`${l.ruta}:${l.linea ?? ''}`, l)
  }
  return [...por.values()]
}

/** Todo lo que hay por ver, de lo más urgente a lo menos. */
export function hallazgos(d: Datos, t: T, grupoPrueba: (g: string) => string): Hallazgo[] {
  const u: Hallazgo[] = []
  if (!d.deCarpeta && d.pru) {
    for (const g of d.pru.grupos)
      for (const p of g.lista)
        if (p.estado === 'falta')
          u.push({ clave: `p${p.n}`, tipo: 'pruebas', peso: 100 + (DELICADO.has(g.grupo) ? 30 : 0), titulo: textoRegla(t, p), detalle: p.detalle, tema: grupoPrueba(g.grupo), lugares: [], regla: `${g.grupo} ${p.n}`, ...(p.ejemplo ? { ejemplo: p.ejemplo, fuente: { url: p.ejemplo.url, nombre: p.ejemplo.repo } } : {}), pedido: `Arregla esto en mi app: ${p.regla}. ${p.detalle} Que no cambie nada más.` })
    if (!d.pagina && !d.pru.reglas?.total)
      u.push({ clave: 'p-sin-probar', tipo: 'pruebas', peso: 95, titulo: t('pantalla-mi-3.pruebas.todavia_no_pruebo'), detalle: t('pantalla-revisar.revisar.en_uso_descripcion'), tema: t('pantalla-revisar.arbol.toda_la_app'), lugares: [], accion: 'probar' })
  }
  if (d.per) {
    const r = d.per.resultado
    if (!r) u.push({ clave: 'r-sin-revisar', tipo: 'reglas', peso: 95, titulo: t('pantalla-revisar.perfil.todavia_no_la_reviso'), detalle: t('pantalla-revisar.perfil.primera_vez'), tema: t('pantalla-revisar.arbol.toda_la_app'), lugares: [], accion: 'perfil' })
    for (const s of r?.secciones ?? [])
      for (const x of s.reglas)
        if (x.estado === 'falta') {
          const lugares = (x.donde ?? []).map(lugarDe).filter((l): l is Lugar => !!l)
          u.push({ clave: `r${s.id}${x.id}`, tipo: 'reglas', peso: 90 + (URGENTES.has(x.id) ? 30 : 0), titulo: x.regla, detalle: x.detalle, tema: s.titulo, lugares, porque: x.porque, regla: x.id, fuente: { url: x.enlace }, pedido: `Arregla esto en mi app: ${x.regla}. ${x.detalle}${x.donde?.length ? ` Dónde: ${x.donde.slice(0, 6).join(', ')}.` : ''} Que no cambie lo que hace.` })
        }
  }
  if (d.lim) {
    const r = d.lim.resultado
    if (!r && d.lim.modo !== 'apagado') u.push({ clave: 'l-sin-revisar', tipo: 'limpio', peso: 45, titulo: t('pantalla-revisar.limpio.todavia_no_lo_reviso'), detalle: t('pantalla-revisar.limpio.primera_vez'), tema: t('pantalla-revisar.arbol.toda_la_app'), lugares: [], accion: 'limpio' })
    for (const x of r?.reglas ?? [])
      if (x.estado === 'falta') {
        const lugares = r!.problemas.filter((p) => p.regla === x.id).map((p) => ({ ruta: p.archivo, linea: p.linea, nota: p.explicacion }))
        u.push({ clave: `l${x.id}`, tipo: 'limpio', peso: 50 + Math.min(x.problemas, 30), titulo: textoLimpio(t, x), detalle: t('pantalla-revisar.revisar.lugares_del_codigo', { n: x.problemas }), tema: temaLimpio(t, x), lugares, regla: x.id, fuente: { url: x.enlace }, pedido: `Ordena el código de mi app para cumplir esta regla: ${x.regla}. Hay ${x.problemas} lugares. Que no cambie lo que hace.` })
      }
  }
  if (!d.deCarpeta && d.rev) {
    for (const p of d.rev.problemas)
      u.push({ clave: `o${p.archivo}`, tipo: 'estructura', peso: 40, titulo: t('pantalla-revisar.revisar.conviene_ordenar', { nombre: p.nombre }), detalle: p.que.join('. '), tema: p.nombre, lugares: [{ ruta: p.archivo }], pedido: `Ordena ${p.nombre} (${p.archivo}): ${p.que.join('. ')}. Que no cambie cómo se ve ni lo que hace.` })
    if (d.rev.colores.length)
      u.push({ clave: 'colores', tipo: 'estructura', peso: 30, titulo: t('pantalla-revisar.revisar.colores_sueltos'), detalle: `${t('pantalla-revisar.revisar.colores_sueltos_detalle', { n: d.rev.colores.length })} ${t('pantalla-mi-3.revisar.colores_detalle_muchos')}`, tema: t('pantalla-revisar.revisar.colores_sueltos'), lugares: d.rev.colores.map((c) => ({ ruta: c.archivo, nota: t('pantalla-mi-3.revisar.colores_cuenta', { n: c.colores }) })), pedido: `Junta los colores sueltos en un solo lugar, sin que cambie cómo se ve nada. Están en: ${d.rev.colores.slice(0, 12).map((c) => c.archivo).join(', ')}.` })
  }
  // las reglas que escribió la persona y no se cumplen: importantes (son suyas), sin adelantarse a una falla de seguridad
  for (const r of queFallan(d.mias, d.deCarpeta))
    u.push({ clave: `m${r.id}`, tipo: 'mias', peso: 110, titulo: r.texto, detalle: r.resultado.detalle, tema: t('pantalla-revisar.arbol.toda_la_app'), lugares: r.resultado.lugares?.map(lugarExacto) ?? lugaresEn(r.resultado.detalle), pedido: pedidoDe(r), mia: { id: r.id, prueba: r.prueba!.enPalabras, vieja: !!r.resultado.vieja } })
  return u.sort((x, y) => y.peso - x.peso)
}

export const urgenciaDe = (h: Pick<Hallazgo, 'peso'>): Urgencia => (h.peso >= 120 ? 'alta' : h.peso >= 90 ? 'media' : 'baja')

/** Cuánto cumple cada tipo (para «15/24» y la barrita). null: todavía no se sabe o no aplica. */
export function avances(d: Datos): Record<Tipo, { cumple: number; total: number } | null> {
  const per = d.per?.resultado
  const lim = d.lim?.resultado
  return {
    estructura: d.rev && !d.deCarpeta ? { cumple: Math.max(0, d.rev.partes - d.rev.problemas.length), total: d.rev.partes } : null,
    pruebas: d.pru && !d.deCarpeta ? { cumple: d.pru.reglas?.cumple ?? 0, total: d.pru.reglas?.total ?? 0 } : null,
    reglas: per ? per.secciones.reduce((s, x) => ({ cumple: s.cumple + x.puntaje.cumple, total: s.total + x.puntaje.total }), { cumple: 0, total: 0 }) : null,
    limpio: lim ? lim.puntaje : null,
    mias: avanceMias(d.mias, d.deCarpeta),
  }
}

export interface Grupo {
  clave: string
  /** tipo (Por tipo), la ruta del archivo (Por archivo; '' = toda la app) o la urgencia. */
  tipo?: Tipo
  ruta?: string
  urgencia?: Urgencia
  items: Hallazgo[]
}

/** Arma los grupos. Por tipo salen siempre los cinco (o los tres de una carpeta tuya), aunque estén vacíos. */
export function agrupar(lista: Hallazgo[], modo: Modo, deCarpeta = false): Grupo[] {
  if (modo === 'tipo')
    return TIPOS.filter((k) => !deCarpeta || k === 'reglas' || k === 'limpio' || k === 'mias').map((k) => ({ clave: `t:${k}`, tipo: k, items: lista.filter((h) => h.tipo === k) }))
  if (modo === 'urgencia') return URGENCIAS.map((k) => ({ clave: `u:${k}`, urgencia: k, items: lista.filter((h) => urgenciaDe(h) === k) })).filter((g) => g.items.length)
  // por archivo: un hallazgo sale en cada archivo que toca (una vez por archivo); los que no tocan uno, en «toda la app»
  const por = new Map<string, Hallazgo[]>()
  for (const h of lista) {
    const rutas = [...new Set(h.lugares.map((l) => l.ruta))]
    for (const r of rutas.length ? rutas : ['']) {
      const xs = por.get(r) ?? []
      xs.push(h)
      por.set(r, xs)
    }
  }
  const max = (xs: Hallazgo[]) => Math.max(...xs.map((h) => h.peso))
  return [...por.entries()]
    .sort(([ra, a], [rb, b]) => (ra === '' ? 1 : rb === '' ? -1 : max(b) - max(a) || b.length - a.length || ra.localeCompare(rb)))
    .map(([ruta, items]) => ({ clave: `a:${ruta}`, ruta, items }))
}

/** Una fila visible del árbol. Las de hallazgo llevan la clave de su grupo: en «Por archivo» uno puede repetirse. */
export type Fila = { nodo: string; nivel: 1; grupo: Grupo; abierto: boolean } | { nodo: string; nivel: 2; grupo: Grupo; h: Hallazgo }
export const nodoDe = (g: Grupo, h?: Hallazgo) => (h ? `${g.clave}|${h.clave}` : g.clave)

/** Las filas que se ven. Un grupo está abierto salvo que la persona lo haya cerrado (`cerrados`); vacío, se ve cerrado. */
export function filas(grupos: Grupo[], cerrados: ReadonlySet<string>): Fila[] {
  const f: Fila[] = []
  for (const g of grupos) {
    const abierto = g.items.length > 0 && !cerrados.has(g.clave)
    f.push({ nodo: nodoDe(g), nivel: 1, grupo: g, abierto })
    if (abierto) for (const h of g.items) f.push({ nodo: nodoDe(g, h), nivel: 2, grupo: g, h })
  }
  return f
}

/** Qué hace una tecla en el árbol (como el de VS Code): a qué fila va el foco, y si abre o cierra un grupo. */
export function tecla(fs: Fila[], foco: string, k: string): { foco: string; abrir?: string; cerrar?: string } | null {
  const i = Math.max(0, fs.findIndex((f) => f.nodo === foco))
  const f = fs[i]
  if (!f) return null
  if (k === 'ArrowDown') return { foco: fs[Math.min(fs.length - 1, i + 1)]!.nodo }
  if (k === 'ArrowUp') return { foco: fs[Math.max(0, i - 1)]!.nodo }
  if (k === 'Home') return { foco: fs[0]!.nodo }
  if (k === 'End') return { foco: fs[fs.length - 1]!.nodo }
  if (k === 'ArrowRight') {
    if (f.nivel === 1 && f.grupo.items.length && !f.abierto) return { foco: f.nodo, abrir: f.grupo.clave }
    if (f.nivel === 1 && f.abierto) return { foco: fs[i + 1]!.nodo }
    return { foco: f.nodo }
  }
  if (k === 'ArrowLeft') {
    if (f.nivel === 1) return f.abierto ? { foco: f.nodo, cerrar: f.grupo.clave } : { foco: f.nodo }
    return { foco: nodoDe(f.grupo) }
  }
  return null
}

/** Las dos vistas de Revisar. «?pestana=mias» es Mis reglas; cualquier otra (también las de antes), la revisión. */
export type Vista = 'revision' | 'mias'
export const vistaDePestana = (p: string | undefined): Vista => (p === 'mias' ? 'mias' : 'revision')

/** «?pestana=» de las direcciones de antes → qué queda elegido. */
export function elegidoDePestana(p: string | undefined): { grupo: Tipo } | 'fuentes' | null {
  if (p === 'como') return { grupo: 'estructura' }
  if (p === 'pruebas' || p === 'reglas' || p === 'limpio') return { grupo: p }
  if (p === 'fuentes') return 'fuentes'
  return null
}
