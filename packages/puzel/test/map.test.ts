import { spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { addPieces } from '../src/add'
import { ESTADO_FILE, readEstado } from '../src/estado'
import { Puzel } from '../src/index'
import { lineDiff } from '../src/map'
import { renderMap } from '../src/map-view'
import { scan } from '../src/scan'

const dirs: string[] = []
function project(name = 'reservas') {
  const d = mkdtempSync(join(tmpdir(), 'puzel-mapa-'))
  dirs.push(d)
  writeFileSync(join(d, 'package.json'), JSON.stringify({ name, dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' }, devDependencies: { vite: '^8.0.0', tailwindcss: '^4.1.0', typescript: '^5.9.0' } }))
  writeFileSync(join(d, 'tsconfig.json'), JSON.stringify({ compilerOptions: { paths: { '@/*': ['./src/*'] } } }))
  mkdirSync(join(d, 'src'), { recursive: true })
  return d
}
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

const pz = new Puzel()
const libs = new Set(pz.index.pieces.map((p) => p.library))
const slot = (d: string, id: string) => pz.map(d).slots.find((s) => s.id === id)!

describe('puzel mapa', () => {
  it('un pedido sin piezas: todo son huecos con sugerencias', () => {
    const d = project()
    const m = pz.map(d, { request: 'landing con precios y preguntas frecuentes' })
    expect(m.nombre).toBe('reservas')
    expect(m.total).toBeGreaterThanOrEqual(3)
    expect(m.llenas).toBe(0)
    expect(m.slots.every((s) => s.state === 'falta')).toBe(true)
    expect(m.slots.find((s) => s.id === 'pricing')!.sugerencias.length).toBeGreaterThan(0)
    // un segundo pedido suma ranuras, no las reemplaza
    const m2 = pz.map(d, { request: 'y un calendario' })
    expect(m2.total).toBe(m.total + 1)
    expect(readEstado(d)!.pedidos).toHaveLength(2)
  })

  it('encajada → cambiada → borrada; y lo escrito a mano', async () => {
    const d = project()
    pz.map(d, { request: 'landing con precios y preguntas frecuentes' })
    const pick = slot(d, 'pricing').sugerencias[0]!
    const r = await addPieces([pick], scan(d, libs))
    expect(r.added).toEqual([pick])
    // add anota el sha de cada archivo de la pieza
    const files = Object.entries(readEstado(d)!.archivos).filter(([, f]) => f.pieza === pick)
    expect(files.length).toBeGreaterThan(0)

    expect(slot(d, 'pricing')).toMatchObject({ state: 'encajada', pieza: pick })
    appendFileSync(join(d, files[0]![0]), '\n// cambio del agente\n')
    expect(slot(d, 'pricing')).toMatchObject({ state: 'cambiada', cambios: { archivos: [files[0]![0]] } })

    for (const [rel] of files) rmSync(join(d, rel))
    expect(slot(d, 'pricing').state).toBe('falta')
    expect(pz.map(d).borrados).toHaveLength(files.length)

    mkdirSync(join(d, 'src/components'), { recursive: true })
    writeFileSync(join(d, 'src/components/Faq.tsx'), 'export function Faq() { return null }\n')
    expect(slot(d, 'faq')).toMatchObject({ state: 'a-mano', archivo: 'src/components/Faq.tsx' })
    expect(slot(d, 'faq').sugerencias.length).toBeGreaterThan(0)
  })

  it('con git cuenta las líneas cambiadas', async () => {
    const d = project()
    pz.map(d, { request: 'landing con precios' })
    const pick = slot(d, 'pricing').sugerencias[0]!
    await addPieces([pick], scan(d, libs))
    const git = (...a: string[]) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: d })
    git('init', '-q')
    git('add', '-A')
    git('commit', '-qm', 'base')
    const [rel] = Object.entries(readEstado(d)!.archivos).find(([, f]) => f.pieza === pick)!
    appendFileSync(join(d, rel!), '// a\n// b\n')
    expect(slot(d, 'pricing').cambios).toMatchObject({ mas: 2, menos: 0 })
  })

  it('sin pedido guardado: piezas sueltas y un aviso', async () => {
    const d = project()
    await addPieces(['shadcn/button'], scan(d, libs))
    const m = pz.map(d)
    expect(m.sinEstado).toBe(true)
    expect(m.total).toBe(0)
    expect(m.extras).toEqual([{ pieza: 'shadcn/button', state: 'encajada' }])
    expect(m.avisos.join(' ')).toMatch(/puzel mapa "/)
  })

  it('compila: usa el typecheck que se le pasa', () => {
    const d = project()
    pz.map(d, { request: 'landing con precios' })
    expect(pz.map(d, { typecheck: () => [] }).compila).toEqual({ ok: true, errores: 0 })
    expect(pz.map(d, { typecheck: () => [{}, {}] }).compila).toEqual({ ok: false, errores: 2 })
    expect(pz.map(d, { typecheck: () => null }).avisos.join(' ')).toMatch(/npm install/)
  })

  it('vista: totales, comando para encajar, sin color fuera de una terminal y en ASCII', () => {
    const d = project()
    const m = pz.map(d, { request: 'landing con precios' })
    const txt = renderMap(m)
    expect(txt).toContain(`0/${m.total} piezas`)
    expect(txt).toMatch(/Encajar lo que falta: {2}puzel add \S+/)
    expect(txt).not.toContain('\x1b[')
    expect(renderMap(m, { color: true })).toContain('\x1b[')
    expect(renderMap(m, { ascii: true })).toMatch(/^[\x20-\x7e\n«»áéíóúñÁÉÍÓÚÑ¿¡–—…·]*$/)
    expect(JSON.parse(JSON.stringify(m)).slots).toHaveLength(m.total)
    expect(readFileSync(join(d, ESTADO_FILE), 'utf8')).toContain('"pedidos"')
  })
  it('vista: no deja pasar secuencias de escape del proyecto a la terminal', () => {
    const d = project('app\x1b]0;hackeado\x07\x1b[2J')
    const txt = renderMap(pz.map(d, { request: 'landing con precios' }), { color: false })
    expect(txt).not.toMatch(/[\x00-\x08\x0b-\x1f\x7f]/)
    expect(txt).toContain('app]0;hackeado[2J')
  })
  it('cuenta líneas sin ayuda de git', () => {
    expect(lineDiff('a\nb\nc\n', 'a\nB\nc\nd\n')).toEqual({ mas: 2, menos: 1 })
    expect(lineDiff('x', 'x')).toEqual({ mas: 0, menos: 0 })
  })
})
