/**
 * Benchmark sin agente: las piezas que pasaron a recibir contenido por props (transformadores «campos desde contenido
 * fijo» y «desde datos»). Se renderiza cada una en el servidor con textos de prueba en cada prop de contenido: ¿el
 * texto aparece en el HTML? Detecta props que existen pero no llegan a la vista.
 *
 *   cd packages/registry && TSX_TSCONFIG_PATH=tsconfig.json npx tsx ../bench/src/offline/campos.ts
 */
import { execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Puzel } from '../../../puzel/src/index'

const ROOT = resolve(import.meta.dirname, '..', '..', '..', '..')
const REG = join(ROOT, 'packages', 'registry')
const req = createRequire(join(REG, 'package.json'))
type El = unknown
const React = req('react') as { createElement: (c: unknown, p: Record<string, unknown>) => El }
const { renderToString } = req('react-dom/server') as { renderToString: (e: El) => string }
// las piezas se compilan con JSX clásico en este contexto: necesitan React global
;(globalThis as { React?: unknown }).React = React

// piezas tocadas por los transformadores (commits de campos desde contenido fijo y desde datos)
const ids = [...new Set(execSync('git show --name-only --format= 6caf77bd6 7ccd89fbe', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((l) => l.startsWith('packages/registry/items/')).map((l) => l.split('/').slice(3, 5).join('/')))]
const pz = new Puzel()
const manifest = JSON.parse((await import('node:fs')).readFileSync(join(REG, 'dist', 'manifest.json'), 'utf8')) as { items: { id: string; dir: string; files: string[] }[] }
const fileOf = new Map(manifest.items.map((i) => [i.id, join(REG, i.dir, i.files[0]!)]))
// claves que no se muestran (identificadores, orden, valores internos) o que esperan otra cosa que texto (íconos, listas)
const NO_TEXT = /^(id|key|z|value|index|order|icon|icons|features|points|socials|items|images|tags|children)$/i
const rows: { id: string; props: number; aparecen: number; faltan: string[]; error?: string }[] = []
for (const id of ids) {
  const p = pz.finder.byId.get(id)
  if (!p) continue
  const props: Record<string, unknown> = {}
  const marks: [string, string][] = []
  for (const s of p.props) {
    const [name = '', type = ''] = s.split(/:(.*)/s)
    const list = /^list\((.*)\)$/.exec(type)
    if (list) {
      const keys = list[1]!.split('|')
      // las claves que no son texto conservan el valor de la lista original de la pieza (si se puede leer), o una lista vacía
      props[name] = [0, 1].map((k) => Object.fromEntries(keys.map((key) => [key, NO_TEXT.test(key) ? (/^(id|key|z|index|order|value)$/i.test(key) ? k : []) : `zq${name}${key}${k}`.replace(/[^a-z0-9]/gi, '')])))
      for (const key of keys) if (!NO_TEXT.test(key)) marks.push([`${name}.${key}`, `zq${name}${key}0`.replace(/[^a-z0-9]/gi, '')])
    } else if (type === 'text' || type === 'textarea') {
      const v = `zq${name}`.replace(/[^a-z0-9]/gi, '')
      props[name] = v
      marks.push([name, v])
    }
  }
  if (!marks.length) continue
  try {
    const mod = (await import(pathToFileURL(fileOf.get(id)!).href)) as Record<string, unknown>
    const Comp = p.exportName === 'default' ? mod.default : mod[p.exportName]
    const html = renderToString(React.createElement(Comp, props))
    const faltan = marks.filter(([, v]) => !html.includes(v)).map(([k]) => k)
    rows.push({ id, props: marks.length, aparecen: marks.length - faltan.length, faltan })
  } catch (e) {
    rows.push({ id, props: marks.length, aparecen: 0, faltan: [], error: (e as Error).message.split('\n')[0]!.slice(0, 160) })
  }
}
const ok = rows.filter((r) => !r.error)
const total = ok.reduce((n, r) => n + r.props, 0)
const llegan = ok.reduce((n, r) => n + r.aparecen, 0)
const out = {
  fecha: new Date().toISOString(),
  piezas: rows.length,
  renderizadas: ok.length,
  conError: rows.length - ok.length,
  props: total,
  llegan,
  porcentaje: total ? Math.round((llegan / total) * 1000) / 10 : null,
  piezasCompletas: ok.filter((r) => !r.faltan.length).length,
  conFaltantes: ok.filter((r) => r.faltan.length).map((r) => ({ id: r.id, faltan: r.faltan })),
  errores: rows.filter((r) => r.error).map((r) => ({ id: r.id, error: r.error })),
}
const file = join(homedir(), 'comparaciones', 'benchmarks', 'offline', 'campos.json')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, JSON.stringify(out, null, 2))
console.log(`campos: ${out.renderizadas}/${out.piezas} piezas renderizadas · ${out.llegan}/${out.props} props llegan a la vista (${out.porcentaje} %) · ${out.piezasCompletas} piezas completas → ${file}`)
for (const r of out.conFaltantes.slice(0, 12)) console.log(`  ${r.id}: no llegan ${r.faltan.join(', ')}`)
for (const r of out.errores.slice(0, 8)) console.log(`  ✖ ${r.id}: ${r.error}`)
