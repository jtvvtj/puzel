/**
 * Benchmark sin agente: `puzel analizar` en apps reales. Apps React+Vite del catálogo con licencia permisiva y CI
 * verde, clonadas de a una en /dev/shm (git seguro: sin hooks ni enlaces simbólicos) y borradas al terminar. En cada
 * una se borra un componente propio que otro archivo importa, y se mide:
 *  - si `analizar` encuentra el hueco (el import roto) con el nombre del componente,
 *  - si el tipo del hueco coincide con el del componente original (cuando el original tenía tipo),
 *  - cuántas de las props que le pasan recibe la mejor pieza sugerida.
 *
 *   pnpm --filter @puzel/bench exec tsx src/offline/analizar.ts [--apps 100]
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { Puzel } from '../../../puzel/src/index'

const argv = process.argv.slice(2)
const N = Number(argv[argv.indexOf('--apps') + 1] || 100)
const ROOT = join(import.meta.dirname, '..', '..', '..', '..')
const WORK = '/dev/shm/analizar-apps'
const PERM = new Set(['MIT', 'Apache-2.0', 'BSD-3-Clause', 'BSD-2-Clause', 'ISC', '0BSD', 'Unlicense'])
type Row = { id: string; r: string; s: string[]; p: string[]; l: string | null; ci?: string; st: number }
const rows = (JSON.parse(readFileSync(join(ROOT, 'data', 'apps', 'index.json'), 'utf8')) as { rows: Row[] }).rows
const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
const candidates = rows
  .filter((r) => r.s.includes('react') && r.s.includes('vite') && !r.s.includes('nextjs') && PERM.has(r.l ?? '') && r.ci === 'success' && r.p.includes('web'))
  .sort((a, b) => hash(a.id) - hash(b.id))

const git = (args: string[], cwd?: string) =>
  spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'protocol.file.allow=never', '-c', 'core.symlinks=false', ...args], { cwd, encoding: 'utf8', timeout: 120_000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } })
const du = (d: string) => Number(spawnSync('du', ['-sm', d], { encoding: 'utf8' }).stdout.split('\t')[0] || 0)

const pz = new Puzel()
type Res = { app: string; componente?: string; archivo?: string; hallado: boolean; tipoOriginal?: string | null; tipoHueco?: string | null; tipoCoincide?: boolean | null; props?: number; recibeMejor?: number; motivo?: string }
const res: Res[] = []
mkdirSync(WORK, { recursive: true })
for (const app of candidates) {
  if (res.filter((r) => !r.motivo).length >= N) break
  const dir = join(WORK, app.id)
  rmSync(dir, { recursive: true, force: true })
  try {
    const c = git(['clone', '--depth', '1', '--single-branch', '--no-tags', `https://github.com/${app.r}.git`, dir])
    if (c.status !== 0) {
      res.push({ app: app.r, hallado: false, motivo: 'no se pudo clonar' })
      continue
    }
    if (du(dir) > 400) {
      res.push({ app: app.r, hallado: false, motivo: 'repo muy grande' })
      continue
    }
    // monorepos: la app suele estar en apps/web, packages/app, frontend…: se analiza la carpeta con más .tsx
    const target = [dir, ...['apps/web', 'web', 'frontend', 'client', 'app', 'packages/app', 'packages/web', 'apps/frontend'].map((s) => join(dir, s))].find((d) => existsSync(join(d, 'src')))
    if (!target) {
      res.push({ app: app.r, hallado: false, motivo: 'sin carpeta src/' })
      continue
    }
    const antes = pz.analyze(target)
    // componentes que otro archivo importa por su nombre de archivo
    const src = spawnSync('grep', ['-rlE', '--include=*.tsx', '--include=*.ts', '--include=*.jsx', 'from [\'"]', join(target, 'src')], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean)
    const usados = antes.componentes.filter((k) => {
      const name = basename(k.archivo).replace(/\.\w+$/, '')
      return name !== 'index' && src.some((f) => !f.endsWith(k.archivo) && new RegExp(`from ['"][^'"]*/${name}['"]`).test(readFileSync(f, 'utf8')))
    })
    if (!usados.length) {
      res.push({ app: app.r, hallado: false, motivo: 'ningún componente importado por otro archivo' })
      continue
    }
    // preferir uno con tipo (para medir el tipo), si hay
    const conTipo = usados.filter((k) => k.kind)
    const pool = conTipo.length ? conTipo : usados
    const elegido = pool[hash(app.id) % pool.length]!
    rmSync(join(target, elegido.archivo))
    const despues = pz.analyze(target)
    const hueco = despues.huecos.find((h) => elegido.nombres.includes(h.componente))
    const mejor = hueco?.sugerencias[0]
    res.push({
      app: app.r,
      componente: elegido.nombres[0],
      archivo: elegido.archivo,
      hallado: !!hueco,
      tipoOriginal: elegido.kind?.id ?? null,
      tipoHueco: hueco?.kind?.id ?? null,
      tipoCoincide: elegido.kind ? hueco?.kind?.id === elegido.kind.id : null,
      props: hueco ? hueco.props.length + (hueco.hijos ? 1 : 0) : undefined,
      recibeMejor: mejor ? mejor.recibe.length : undefined,
    })
    console.log(`${hueco ? '✔' : '✖'} ${app.r}: ${elegido.archivo} (${elegido.kind?.label ?? 'propio'})${hueco ? ` → ${hueco.kind?.label ?? 'sin tipo'} · ${mejor?.id ?? 'sin pieza'} recibe ${mejor?.recibe.length ?? 0}/${(hueco.props.length + (hueco.hijos ? 1 : 0))}` : ''}`)
  } catch (e) {
    res.push({ app: app.r, hallado: false, motivo: `error: ${(e as Error).message.slice(0, 120)}` })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
rmSync(WORK, { recursive: true, force: true })
const probadas = res.filter((r) => !r.motivo)
const conTipo = probadas.filter((r) => r.tipoOriginal)
const conProps = probadas.filter((r) => r.hallado && (r.props ?? 0) > 0)
const pct = (x: number, n: number) => (n ? Math.round((x / n) * 1000) / 10 : null)
const out = {
  fecha: new Date().toISOString(),
  apps: probadas.length,
  descartadas: res.filter((r) => r.motivo).length,
  huecoHallado: pct(probadas.filter((r) => r.hallado).length, probadas.length),
  tipoCoincide: { casos: conTipo.length, porcentaje: pct(conTipo.filter((r) => r.tipoCoincide).length, conTipo.length) },
  propsRecibidas: { casos: conProps.length, mediaRecibe: conProps.length ? Math.round((conProps.reduce((n, r) => n + (r.recibeMejor ?? 0) / (r.props ?? 1), 0) / conProps.length) * 1000) / 10 : null, recibenTodo: conProps.filter((r) => r.recibeMejor === r.props).length },
  resultados: res,
}
const file = join(homedir(), 'comparaciones', 'benchmarks', 'offline', 'analizar.json')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, JSON.stringify(out, null, 2))
console.log(`analizar en apps reales: ${out.apps} apps (${out.descartadas} descartadas) · hueco hallado ${out.huecoHallado} % · tipo correcto ${out.tipoCoincide.porcentaje} % (${out.tipoCoincide.casos}) · la mejor pieza recibe en promedio ${out.propsRecibidas.mediaRecibe} % de las props → ${file}`)
