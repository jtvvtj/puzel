/**
 * `base`: para partir de cero, una app o plantilla del catálogo de tgh (11.600 repos con puntaje de calidad y
 * seguridad) que ya resuelva buena parte del pedido. Prefiere plantillas/boilerplates con licencia permisiva, del
 * stack del proyecto y verificadas (T2).
 */
import MiniSearch from 'minisearch'
import { expandQuery, fold } from './lexicon'
import type { Fingerprint } from './types'

/** Fila del índice compacto del catálogo (data/apps/index.json), solo los campos que usa Puzel. */
export interface AppRow {
  id: string
  r: string
  d: string
  k: 'app' | 'template' | 'boilerplate' | 'example'
  p: string[]
  c: string[]
  s: string[]
  l: string | null
  st: number
  sc: number
  t: 'T0' | 'T1' | 'T2' | 'T3'
  pu: string
  sha: string | null
}

export interface BaseHit {
  app: AppRow
  score: number
  why: string[]
}

/**
 * Solo licencias permisivas: tgh + Puzel es un proyecto abierto y lo que sugiere termina en apps de otros. Las copyleft
 * (GPL/AGPL) y las de licencia propia o sin licencia siguen en el catálogo (nunca se borran); se decide al final qué
 * hacer con ellas.
 */
export const PERMISSIVE = /^(MIT|Apache-2\.0|BSD-[23]-Clause|ISC|0BSD|Unlicense|CC0-1\.0)$/

/** Palabras del pedido → categorías del catálogo (un blog quiere apps de blog/CMS, no un PaaS que «publica» blogs). */
const WANT: [RegExp, string][] = [
  [/\b(blog|articulos?|noticias|revista|cms|contenido)\b/, 'blog-cms'],
  [/\b(tienda|ecommerce|e-commerce|carrito|checkout|productos)\b/, 'ecommerce'],
  [/\b(dashboard|panel|admin|backoffice|metricas|kpi)\b/, 'dashboard'],
  [/\b(landing|pagina de inicio|marketing)\b/, 'landing'],
  [/\b(saas|suscripcion|suscripciones)\b/, 'saas'],
  [/\b(chat|mensajes|mensajeria)\b/, 'chat'],
  [/\b(crm|clientes|erp|facturas?|facturacion)\b/, 'crm-erp'],
  [/\b(docs|documentacion|wiki)\b/, 'docs'],
  [/\b(finanzas|gastos|presupuesto|contabilidad)\b/, 'finance'],
  [/\b(login|registro|autenticacion|auth)\b/, 'auth'],
  [/\b(formulario|formularios|encuesta)\b/, 'forms'],
  [/\b(reservas?|agenda|citas|turnos|calendario)\b/, 'productivity'],
  [/\b(curso|cursos|educacion|escuela)\b/, 'education'],
  [/\b(salud|clinica|pacientes|gimnasio|entrenamiento)\b/, 'health'],
]

export function wantedCategories(request: string): string[] {
  const t = ` ${fold(request)} `
  return [...new Set(WANT.filter(([re]) => re.test(t)).map(([, c]) => c))]
}

/**
 * Palabras que no dicen de qué trata la app: con OR pesaban más que lo importante («para», «con» y «web» ganaban a
 * «bookmark», y un pedido de enlaces devolvía un starter de i18n).
 */
const BASE_STOP = new Set(['app', 'apps', 'aplicacion', 'aplicaciones', 'web', 'sitio', 'pagina', 'paginas', 'para', 'con', 'sin', 'y', 'o', 'e', 'de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'unas', 'que', 'en', 'al', 'a', 'mi', 'mis', 'tu', 'su', 'por', 'como', 'quiero', 'necesito', 'crear', 'crea', 'hacer', 'haz', 'armar', 'nueva', 'nuevo', 'simple', 'sencilla', 'the', 'an', 'for', 'with', 'and', 'of', 'to', 'my', 'command'])

/** Búsqueda de `base`: el pedido con sinónimos en inglés, sin las palabras de relleno. */
export function baseQuery(request: string): string {
  const words = expandQuery(request).split(' ').filter((w) => w && !BASE_STOP.has(w))
  return words.length ? words.join(' ') : expandQuery(request)
}

export class AppFinder {
  private readonly ms: MiniSearch<AppRow>
  private readonly byId: Map<string, AppRow>
  constructor(rows: AppRow[]) {
    this.byId = new Map(rows.map((r) => [r.id, r]))
    this.ms = new MiniSearch<AppRow>({
      idField: 'id',
      fields: ['d', 'c', 's', 'name'],
      storeFields: [],
      processTerm: (t) => fold(t),
      extractField: (doc, f) => (f === 'name' ? doc.r.split('/')[1]!.replace(/[-_]/g, ' ') : Array.isArray((doc as never)[f]) ? ((doc as never)[f] as string[]).join(' ') : String((doc as never)[f] ?? '')),
      searchOptions: { prefix: true, boost: { name: 2, c: 1.5, s: 1.5, d: 1 } },
    })
    this.ms.addAll(rows)
  }

  find(request: string, project: Fingerprint | null, limit = 3): BaseHit[] {
    const raw = this.ms.search(baseQuery(request), { combineWith: 'OR' })
    const max = raw[0]?.score ?? 1
    const wantRn = project?.runtime === 'react-native' || /\b(expo|react native|movil|mobile)\b/.test(fold(request))
    const wanted = wantedCategories(request)
    const hits: BaseHit[] = []
    for (const r of raw.slice(0, 400)) {
      const a = this.byId.get(String(r.id))
      if (!a || a.k === 'example' || !a.l || !PERMISSIVE.test(a.l)) continue
      const why: string[] = []
      let s = (r.score / max) * 45 + a.sc * 0.35
      if (a.k === 'template' || a.k === 'boilerplate') ((s += 8), why.push(a.k === 'template' ? 'plantilla' : 'boilerplate'))
      if (a.t === 'T2' || a.t === 'T3') ((s += 10), why.push('verificada por tgh (compila y pasa escáneres)'))
      if (wanted.length) {
        const hit = wanted.filter((c) => a.c.includes(c))
        if (hit.length) ((s += 20), why.push(hit.join(', ')))
        else s -= 12
      }
      const react = a.s.some((x) => ['react', 'nextjs', 'remix'].includes(x))
      const rn = a.s.some((x) => ['react-native', 'expo'].includes(x))
      if (wantRn ? rn : react) ((s += 10), why.push(wantRn ? 'React Native/Expo' : 'React'))
      else s -= 15 // otro stack: sirve de inspiración, no de base para encajar piezas
      if (a.s.includes('tailwind')) ((s += 4), why.push('Tailwind'))
      if (a.s.includes('shadcn')) s += 3
      hits.push({ app: a, score: s, why })
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, limit)
  }
}

export const cloneCommand = (a: AppRow) => `git clone --depth 1 https://github.com/${a.r}${a.sha ? `  # SHA revisado por tgh: ${a.sha}` : ''}`
