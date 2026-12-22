/**
 * Benchmark sin agente: búsqueda. Para cada pieza, se busca por su título y por su descripción: ¿sale ella (o una
 * casi igual, de su grupo) entre las 5 primeras? Mide si una pieza que existe se puede encontrar.
 *
 *   pnpm --filter @puzel/bench exec tsx src/offline/busqueda.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { Puzel } from '../../../puzel/src/index'

const pz = new Puzel()
const pieces = [...pz.finder.byId.values()]
const t0 = Date.now()
const res = { titulo: { n: 0, top1: 0, top5: 0 }, descripcion: { n: 0, top1: 0, top5: 0 } }
const porCategoria = new Map<string, { n: number; top5: number }>()
const fallos: string[] = []
for (const p of pieces) {
  for (const [k, q] of [['titulo', p.title], ['descripcion', p.description.slice(0, 160)]] as const) {
    if (!q.trim()) continue
    const hits = pz.finder.find(q, { limit: 5, licenses: ['permissive', 'attribution', 'restricted'], runtime: p.runtime })
    const rank = hits.findIndex((h) => h.piece.id === p.id || h.piece.group === p.group || h.alternatives.includes(p.id))
    const r = res[k]
    r.n++
    if (rank === 0) r.top1++
    if (rank >= 0) r.top5++
    if (k === 'titulo') {
      const c = porCategoria.get(p.categories[0] ?? 'otra') ?? { n: 0, top5: 0 }
      c.n++
      if (rank >= 0) c.top5++
      porCategoria.set(p.categories[0] ?? 'otra', c)
      if (rank < 0 && fallos.length < 40) fallos.push(`${p.id} «${p.title}» → ${hits.slice(0, 2).map((h) => h.piece.id).join(', ')}`)
    }
  }
}
const pct = (x: number, n: number) => Math.round((x / n) * 1000) / 10
const out = {
  fecha: new Date().toISOString(),
  piezas: pieces.length,
  segundos: Math.round((Date.now() - t0) / 1000),
  porTitulo: { ...res.titulo, top1pct: pct(res.titulo.top1, res.titulo.n), top5pct: pct(res.titulo.top5, res.titulo.n) },
  porDescripcion: { ...res.descripcion, top1pct: pct(res.descripcion.top1, res.descripcion.n), top5pct: pct(res.descripcion.top5, res.descripcion.n) },
  porCategoria: [...porCategoria.entries()].sort((a, b) => a[1].top5 / a[1].n - b[1].top5 / b[1].n).map(([c, v]) => ({ categoria: c, piezas: v.n, top5pct: pct(v.top5, v.n) })),
  ejemplosNoEncontradas: fallos,
}
const file = join(homedir(), 'comparaciones', 'benchmarks', 'offline', 'busqueda.json')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, JSON.stringify(out, null, 2))
console.log(`búsqueda: ${out.piezas} piezas (${out.segundos} s) · por título top1 ${out.porTitulo.top1pct} % top5 ${out.porTitulo.top5pct} % · por descripción top1 ${out.porDescripcion.top1pct} % top5 ${out.porDescripcion.top5pct} %`)
console.table(out.porCategoria.slice(0, 10))
