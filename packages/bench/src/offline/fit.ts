/**
 * Benchmark sin agente: `puzel fit` nivel 0 (reglas fijas, 0 tokens). Sobre una base de Puzel con dependencias
 * instaladas (en /dev/shm), se rompe algo a propósito, se corre fit y se restaura:
 *  - alias: el proyecto pierde el alias @/ y N archivos lo usan → ¿quedan compilando? (debe arreglarlo)
 *  - paquete: un archivo importa un paquete no instalado → ¿fit lo detecta para instalarlo?
 *  - control (tipos, ruta inexistente): fit no debe «arreglar» nada ni romper más.
 *
 *   pnpm --filter @puzel/bench exec tsx src/offline/fit.ts
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fit, runTypecheck } from '../../../puzel/src/fit'
import { Puzel } from '../../../puzel/src/index'

const BASE = '/dev/shm/fit-base'
const pz = new Puzel()
if (!existsSync(join(BASE, 'node_modules'))) {
  rmSync(BASE, { recursive: true, force: true })
  console.log(await pz.planAndAddText('landing con hero', BASE))
  console.log(await pz.addText(['shadcn/button', 'shadcn/card', 'shadcn/badge'], BASE))
}
const before = runTypecheck(BASE)
if (!before || before.length) throw new Error(`la base no compila limpia: ${before?.slice(0, 3).map((e) => e.message).join(' | ')}`)

// copia de src/ para restaurar después de cada caso (sin reinstalar dependencias)
const walkSrc = (d: string, out: string[] = []): string[] => {
  for (const e of readdirSync(d)) {
    const p = join(d, e)
    if (statSync(p).isDirectory()) walkSrc(p, out)
    else out.push(p)
  }
  return out
}
const snapshot = new Map(walkSrc(join(BASE, 'src')).map((f) => [f, readFileSync(f)]))
const restore = () => {
  rmSync(join(BASE, 'src'), { recursive: true, force: true })
  for (const [f, c] of snapshot) {
    mkdirSync(dirname(f), { recursive: true })
    writeFileSync(f, c)
  }
}
const tsconfig = join(BASE, 'tsconfig.json')
const tsOrig = readFileSync(tsconfig, 'utf8')
type Caso = { tipo: string; n: number; antes: number; despues: number; ok: boolean; detalle: string }
const casos: Caso[] = []
const write = (rel: string, code: string) => {
  mkdirSync(dirname(join(BASE, rel)), { recursive: true })
  writeFileSync(join(BASE, rel), code)
}
const clean = (files: string[]) => {
  for (const f of files) rmSync(join(BASE, f), { force: true })
  writeFileSync(tsconfig, tsOrig)
}

// alias: sin @/ en tsconfig y k archivos nuevos que lo usan (más los de la base, que ya lo usan)
for (let k = 1; k <= 10; k++) {
  const files = Array.from({ length: k }, (_, i) => `src/casos/alias-${i}.tsx`)
  for (const f of files) write(f, `import { Button } from "@/components/shadcn/button/button"\nexport function C() { return <Button>Hola</Button> }\n`)
  const cfg = JSON.parse(tsOrig) as { compilerOptions: Record<string, unknown> }
  delete cfg.compilerOptions.paths
  delete cfg.compilerOptions.baseUrl
  writeFileSync(tsconfig, JSON.stringify(cfg, null, 2))
  const r = fit(BASE, { maxLevel: 0 })
  casos.push({ tipo: 'alias', n: k, antes: r.errorsBefore, despues: r.errorsAfter, ok: r.errorsAfter === 0, detalle: r.steps.flatMap((s) => s.did).length + ' archivos reescritos' })
  // restaurar: fit reescribió imports de la base a relativos; se vuelve a la copia de src/
  clean(files)
  restore()
}

// paquete no instalado: ¿fit dice cuál instalar?
for (const pkg of ['date-fns', 'zod', 'dayjs', 'lodash-es', 'uuid', 'nanoid', 'zustand', 'react-hook-form', 'sonner', 'recharts']) {
  const f = `src/casos/pkg-${pkg}.ts`
  write(f, `import * as m from "${pkg}"\nexport const x = m\n`)
  const r = fit(BASE, { maxLevel: 0 })
  casos.push({ tipo: 'paquete', n: 1, antes: r.errorsBefore, despues: r.errorsAfter, ok: !!r.install?.includes(pkg), detalle: r.install ?? 'sin instalación propuesta' })
  clean([f])
}

// control: fit no toca lo que no sabe arreglar
const controles: [string, string][] = [
  ...Array.from({ length: 5 }, (_, i) => [`src/casos/tipo-${i}.ts`, `export const x${i}: number = "texto ${i}"\n`] as [string, string]),
  ...Array.from({ length: 5 }, (_, i) => [`src/casos/ruta-${i}.tsx`, `import { Nada } from "./no-existe-${i}"\nexport const y = Nada\n`] as [string, string]),
]
for (const [f, code] of controles) {
  write(f, code)
  const r = fit(BASE, { maxLevel: 0 })
  const tocado = readFileSync(join(BASE, f), 'utf8') !== code
  casos.push({ tipo: f.includes('tipo') ? 'control-tipos' : 'control-ruta', n: 1, antes: r.errorsBefore, despues: r.errorsAfter, ok: !tocado && r.errorsAfter === r.errorsBefore, detalle: tocado ? 'fit cambió el archivo' : 'sin cambios' })
  clean([f])
}

const por = new Map<string, { casos: number; ok: number }>()
for (const c of casos) {
  const p = por.get(c.tipo) ?? { casos: 0, ok: 0 }
  p.casos++
  p.ok += Number(c.ok)
  por.set(c.tipo, p)
}
const out = { fecha: new Date().toISOString(), resumen: Object.fromEntries(por), casos }
const file = join(homedir(), 'comparaciones', 'benchmarks', 'offline', 'fit.json')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, JSON.stringify(out, null, 2))
console.log(`fit nivel 0 → ${file}`)
console.table([...por.entries()].map(([tipo, v]) => ({ tipo, casos: v.casos, bien: v.ok })))
rmSync(BASE, { recursive: true, force: true })
