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

const PERMISSIVE = /^(MIT|Apache-2\.0|BSD-[23]-Clause|ISC|0BSD|Unlicense|CC0-1\.0|MPL-2\.0)$/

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
    const raw = this.ms.search(expandQuery(request), { combineWith: 'OR' })
    const max = raw[0]?.score ?? 1
    const wantRn = project?.runtime === 'react-native' || /\b(expo|react native|movil|mobile)\b/.test(fold(request))
    const hits: BaseHit[] = []
    for (const r of raw.slice(0, 400)) {
      const a = this.byId.get(String(r.id))
      if (!a || a.k === 'example') continue
      const why: string[] = []
      let s = (r.score / max) * 45 + a.sc * 0.35
      if (a.k === 'template' || a.k === 'boilerplate') ((s += 8), why.push(a.k === 'template' ? 'plantilla' : 'boilerplate'))
      if (a.t === 'T2' || a.t === 'T3') ((s += 10), why.push('verificada por tgh (compila y pasa escáneres)'))
      if (a.l && PERMISSIVE.test(a.l)) s += 6
      else s -= 15
      const react = a.s.some((x) => ['react', 'nextjs', 'vite', 'remix'].includes(x))
      const rn = a.s.some((x) => ['react-native', 'expo'].includes(x))
      if (wantRn ? rn : react) ((s += 10), why.push(wantRn ? 'React Native/Expo' : 'React'))
      if (a.s.includes('tailwind')) ((s += 4), why.push('Tailwind'))
      if (a.s.includes('shadcn')) s += 3
      hits.push({ app: a, score: s, why })
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, limit)
  }
}

export const cloneCommand = (a: AppRow) => `git clone --depth 1 https://github.com/${a.r}${a.sha ? `  # SHA revisado por tgh: ${a.sha}` : ''}`
