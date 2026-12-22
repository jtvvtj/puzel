/**
 * Benchmark sin agente: reglas de calidad con fallas inyectadas. Se toman piezas que cumplen todas las reglas, se les
 * mete UNA falla conocida al comienzo del componente principal y se mira si la regla correspondiente la detecta
 * (sensibilidad). También guarda una muestra de fallas reales para revisar a mano (precisión).
 *
 *   pnpm --filter @puzel/bench exec tsx src/offline/reglas.ts [--sample 300]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { checkRules, failedRules, type RuleId } from '../../../puzel/src/rules'

const argv = process.argv.slice(2)
const sample = Number(argv[argv.indexOf('--sample') + 1] || 300)
const REG = join(import.meta.dirname, '..', '..', '..', 'registry')
const manifest = JSON.parse(readFileSync(join(REG, 'dist', 'manifest.json'), 'utf8')) as { items: { id: string; dir: string; files: string[]; exportName: string; status: string; dependencies: string[] }[] }

/** Una falla por regla, como sentencias al comienzo del cuerpo del componente. */
const FALLAS: Record<RuleId, string> = {
  idempotente: `useEffect(() => { window.addEventListener('keydown', () => {}) }, [])`,
  pura: `const __azar = Math.random()`,
  tema: `const __colores = <div className="bg-blue-500 text-red-600 border-green-300 ring-amber-400 shadow-rose-200 from-sky-300 to-lime-300" />`,
  latencia: `useEffect(() => { const __i = setInterval(() => {}, 16); return () => clearInterval(__i) }, [])`,
  keys: `const __lista = [1, 2].map((n) => <span>{n}</span>)`,
  accesible: `const __img = <img src="/x.png" />`,
  tipada: `const __x: any = 1`,
}

const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
const deps = (d: string[]) => d.map((x) => (x.startsWith('@') ? x.split('@').slice(0, 2).join('@') : x.split('@')[0]!))

const limpias: { id: string; files: { path: string; code: string }[]; deps: string[] }[] = []
const reales: { id: string; reglas: string[]; detalle: string[] }[] = []
for (const it of [...manifest.items].sort((a, b) => hash(a.id) - hash(b.id))) {
  if (it.status === 'broken' || !/\.(tsx|jsx)$/.test(it.files[0] ?? '')) continue
  const files = it.files.map((f) => ({ path: f, code: readFileSync(join(REG, it.dir, f), 'utf8') }))
  const r = checkRules(files, deps(it.dependencies))
  const failed = r.filter((x) => !x.ok)
  if (failed.length) {
    if (reales.length < 50) reales.push({ id: it.id, reglas: failed.map((x) => x.id), detalle: failed.map((x) => `${x.id}: ${x.detalle[0]}`) })
  } else if (limpias.length < sample) limpias.push({ id: it.id, files, deps: deps(it.dependencies) })
}

const res: Record<string, { probadas: number; detectadas: number; otrasReglas: number; ejemplosNoDetectadas: string[] }> = {}
for (const [regla, falla] of Object.entries(FALLAS) as [RuleId, string][]) {
  const r = (res[regla] = { probadas: 0, detectadas: 0, otrasReglas: 0, ejemplosNoDetectadas: [] as string[] })
  for (const p of limpias) {
    const main = p.files[0]!
    // cuerpo del componente principal: primera función con nombre en Mayúscula (declaración o flecha con bloque)
    const m = /(export\s+(default\s+)?function\s+[A-Z]\w*\s*(<[^>]*>)?\s*\([^]*?\)\s*(:\s*[^{]+)?\{)|((const|let)\s+[A-Z]\w*\s*(:[^=]+)?=\s*(React\.)?(forwardRef|memo)?\(?\s*(<[^>]*>)?\s*\([^]*?\)\s*(:\s*[^=]+)?=>\s*\{)/.exec(main.code)
    if (!m) continue
    const at = m.index + m[0].length
    const code = `${main.code.slice(0, at)}\n  ${falla}\n${main.code.slice(at)}`
    const got = failedRules(checkRules([{ path: main.path, code }, ...p.files.slice(1)], p.deps))
    r.probadas++
    if (got.includes(regla)) r.detectadas++
    else if (r.ejemplosNoDetectadas.length < 5) r.ejemplosNoDetectadas.push(p.id)
    if (got.some((g) => g !== regla)) r.otrasReglas++
  }
}
const out = {
  fecha: new Date().toISOString(),
  piezasLimpias: limpias.length,
  sensibilidad: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { ...v, porcentaje: v.probadas ? Math.round((v.detectadas / v.probadas) * 1000) / 10 : null }])),
  muestraFallasReales: reales,
}
const file = join(homedir(), 'comparaciones', 'benchmarks', 'offline', 'reglas.json')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, JSON.stringify(out, null, 2))
console.log(`reglas: ${limpias.length} piezas limpias → ${file}`)
console.table(Object.entries(out.sensibilidad).map(([regla, v]) => ({ regla, probadas: v.probadas, detectadas: v.detectadas, '%': v.porcentaje, 'disparó otra': v.otrasReglas })))
