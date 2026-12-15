/**
 * `puzel infra`: 1–3 formas de publicar la app, con precio aproximado. Determinista (0 tokens del modelo):
 * - rasgos del proyecto (framework, servidor, base de datos, Docker, tiempo real) por su package.json y su raíz,
 * - recetas curadas (`data/infra/recetas.yml`, con `para` / `evitar_si`, precios en 3 escalas, fecha y fuentes),
 * - lo que usan las apps parecidas del catálogo (`data/apps/infra.json`, todas las apps: solo se mira qué archivos
 *   tienen, no se copia código).
 * Una receta con un rasgo de `evitar_si` presente no se recomienda nunca (p. ej. la de contenido estático para una
 * app de tiempo real).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { detectInfra, INFRA_LABEL, type InfraId } from '../../catalog/src/infra'
import { clip } from './format'
import { TGH_ROOT } from './paths'
import { scan } from './scan'

export interface Receta {
  id: string
  nombre: string
  servicios: string[]
  para: string[]
  evitar_si: string[]
  sirve_para: string
  no_sirve_para: string
  precio: { prototipo: number; medio: number; alto: number }
  extra?: string
  trampas?: string[]
  catalogo: InfraId[]
  fuentes: string[]
}

export interface Recetas {
  revisado: string
  recetas: Receta[]
}

export const RECETAS_PATH = join(TGH_ROOT, 'data', 'infra', 'recetas.yml')
const INFRA_INDEX = join(TGH_ROOT, 'data', 'apps', 'infra.json')
const APPS_INDEX = join(TGH_ROOT, 'data', 'apps', 'index.json')

export function loadRecetas(path = RECETAS_PATH): Recetas {
  return parse(readFileSync(path, 'utf8')) as Recetas
}

const has = (deps: Set<string>, ...names: (string | RegExp)[]) => names.some((n) => (typeof n === 'string' ? deps.has(n) : [...deps].some((d) => n.test(d))))

/** Rasgos del proyecto, con el mismo vocabulario que `para` / `evitar_si` de las recetas. */
export function traitsOf(dir: string): { traits: Set<string>; deps: string[]; rootFiles: string[]; framework: string } {
  const fp = scan(dir)
  const deps = new Set(fp.deps)
  let rootFiles: string[] = []
  try {
    rootFiles = readdirSync(dir)
  } catch {
    /* carpeta inexistente */
  }
  const t = new Set<string>()
  if (fp.framework === 'next') t.add('nextjs')
  if (fp.framework === 'vite') t.add('vite')
  if (fp.framework === 'astro') t.add('astro')
  if (fp.framework === 'expo') t.add('expo')
  const server = fp.framework === 'next' || has(deps, 'express', 'hono', 'fastify', 'koa', 'elysia', '@nestjs/core', '@trpc/server') || rootFiles.some((f) => /^(server|backend|api)$/.test(f))
  if (server) t.add('servidor')
  if (has(deps, 'prisma', '@prisma/client', 'drizzle-orm', 'pg', 'postgres', 'mysql2', 'mongoose', 'mongodb', 'better-sqlite3', 'kysely', /^@supabase\//, 'firebase')) t.add('db')
  if (rootFiles.some((f) => /^(docker-)?compose\.ya?ml$/i.test(f))) t.add('docker')
  if (has(deps, 'socket.io', 'socket.io-client', 'ws', 'pusher', 'pusher-js', 'ably', 'partykit', 'y-websocket')) t.add('tiempo-real')
  if (has(deps, 'multer', 'uploadthing', '@uploadthing/react', 'react-dropzone', '@aws-sdk/client-s3')) t.add('muchos-archivos')
  if (!server && !t.has('docker') && (t.has('vite') || t.has('astro'))) t.add('estatica')
  return { traits: t, deps: [...deps], rootFiles, framework: fp.framework }
}

/** De las apps del catálogo con el mismo framework, qué parte usa cada infra (0–1). */
export function similarShare(framework: string): Map<InfraId, { share: number; n: number }> {
  const out = new Map<InfraId, { share: number; n: number }>()
  if (!existsSync(INFRA_INDEX) || !existsSync(APPS_INDEX)) return out
  const stackKey = framework === 'next' ? 'nextjs' : framework
  const rows = (JSON.parse(readFileSync(APPS_INDEX, 'utf8')) as { rows: { id: string; s?: string[] }[] }).rows.filter((r) => r.s?.includes(stackKey))
  const infra = (JSON.parse(readFileSync(INFRA_INDEX, 'utf8')) as { apps: Record<string, InfraId[]> }).apps
  const count = new Map<InfraId, number>()
  for (const r of rows) for (const i of infra[r.id] ?? []) count.set(i, (count.get(i) ?? 0) + 1)
  for (const [i, n] of count) out.set(i, { share: rows.length ? n / rows.length : 0, n })
  return out
}

export interface InfraPick {
  receta: Receta
  score: number
  why: string[]
}

export function recommend(dir: string, recetas: Recetas, o: { similar?: Map<InfraId, { share: number; n: number }>; limit?: number } = {}): { picks: InfraPick[]; traits: Set<string>; current: InfraId[]; framework: string } {
  const { traits, deps, rootFiles, framework } = traitsOf(dir)
  const current = detectInfra(rootFiles, deps)
  const similar = o.similar ?? similarShare(framework)
  const picks: InfraPick[] = []
  for (const r of recetas.recetas) {
    if (r.evitar_si.some((x) => traits.has(x))) continue
    const why: string[] = []
    const matched = r.para.filter((p) => traits.has(p))
    let score = matched.length * 3
    // lo que la app necesita y la receta no cubre: servidor o base de datos
    if (traits.has('servidor') && !r.para.includes('servidor')) score -= 6
    if (traits.has('db') && !r.para.includes('db')) score -= 4
    if (matched.length) why.push(`calza con tu app (${matched.join(', ')})`)
    const used = r.catalogo.filter((i) => current.includes(i))
    if (used.length) {
      score += 6
      why.push(`ya tienes archivos de ${used.map((i) => INFRA_LABEL[i]).join(' y ')}`)
    }
    const best = r.catalogo.map((i) => ({ i, s: similar.get(i) })).filter((x) => x.s && x.s.n >= 3).sort((a, b) => b.s!.n - a.s!.n)[0]
    if (best) {
      score += Math.min(4, best.s!.share * 40)
      why.push(`${best.s!.n} apps parecidas del catálogo usan ${INFRA_LABEL[best.i]}`)
    }
    // a igualdad, la más barata
    score -= r.precio.medio / 50
    picks.push({ receta: r, score, why })
  }
  picks.sort((a, b) => b.score - a.score)
  return { picks: picks.filter((p) => p.score > 0).slice(0, o.limit ?? 3), traits, current, framework }
}

const usd = (n: number) => (n === 0 ? '0' : `${n}`)

export function formatInfra(dir: string, recetas: Recetas, res: ReturnType<typeof recommend>): string {
  const t = [...res.traits]
  const lines = [`Infra para ${dir} (${res.framework === 'none' ? 'sin framework detectado' : res.framework}${t.length ? ` · ${t.join(', ')}` : ''}):`]
  if (!res.picks.length) lines.push('Ninguna receta calza con seguridad. Describe qué necesita la app (servidor, base de datos, tiempo real) o revisa data/infra/recetas.yml.')
  res.picks.forEach((p, k) => {
    const r = p.receta
    lines.push(`${k + 1}. ${r.nombre} — US$ ${usd(r.precio.prototipo)} / ${usd(r.precio.medio)} / ${usd(r.precio.alto)} al mes (prototipo · ~25 mil · ~250 mil visitas)`)
    lines.push(`   Servicios: ${r.servicios.join(', ')}`)
    if (p.why.length) lines.push(`   Por qué: ${p.why.join('; ')}`)
    lines.push(`   No sirve para: ${r.no_sirve_para}`)
    if (r.extra) lines.push(`   Nota: ${r.extra.trim()}`)
    if (r.trampas?.length) lines.push(`   Ojo: ${r.trampas[0]}`)
  })
  if (res.current.length) lines.push(`Infra que ya trae el proyecto: ${res.current.map((i) => INFRA_LABEL[i]).join(', ')}`)
  lines.push(`Precios aproximados al ${recetas.revisado}; cambian seguido: revisa las fuentes en data/infra/recetas.yml antes de contratar.`)
  return clip(lines.join('\n'))
}

/** Una línea para `puzel mapa`. */
export function infraLine(dir: string, recetas: Recetas = loadRecetas()): string | null {
  const best = recommend(dir, recetas, { limit: 1 }).picks[0]
  return best ? `Infra sugerida: ${best.receta.nombre} (~US$${best.receta.precio.prototipo}–${best.receta.precio.medio}/mes) · más en «puzel infra»` : null
}
