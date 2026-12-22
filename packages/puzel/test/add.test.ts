import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, posix } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { addPieces, relativizeImports } from '../src/add'
import { scan } from '../src/scan'

const dirs: string[] = []
function project(alias: boolean) {
  const d = mkdtempSync(join(tmpdir(), 'puzel-test-'))
  dirs.push(d)
  writeFileSync(join(d, 'package.json'), JSON.stringify({ dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0', clsx: '^2.1.1' }, devDependencies: { vite: '^8.0.0', tailwindcss: '^4.1.0', typescript: '^5.9.0' } }))
  if (alias) writeFileSync(join(d, 'tsconfig.json'), JSON.stringify({ compilerOptions: { paths: { '@/*': ['./src/*'] } } }))
  mkdirSync(join(d, 'src/lib'), { recursive: true })
  writeFileSync(join(d, 'src/lib/utils.ts'), '// utils propio del proyecto\n')
  return d
}
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

/** Todo import local de los archivos escritos apunta a un archivo que existe. */
function brokenImports(dir: string, written: string[], alias: boolean): string[] {
  const bad: string[] = []
  for (const rel of written.filter((f) => /\.(tsx?|jsx?)$/.test(f))) {
    const code = readFileSync(join(dir, rel), 'utf8')
    for (const m of code.matchAll(/from\s+["']([^"']+)["']/g)) {
      const spec = m[1]!
      if (!spec.startsWith('.') && !spec.startsWith('@/')) continue
      if (spec.startsWith('@/') && !alias) bad.push(`${rel}: alias sin configurar ${spec}`)
      const base = spec.startsWith('@/') ? join(dir, 'src', spec.slice(2)) : join(dir, posix.dirname(rel), spec)
      if (!['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx'].some((e) => existsSync(base + e))) bad.push(`${rel}: ${spec}`)
    }
  }
  return bad
}

describe('add', () => {
  it('reescribe imports relativos sin alias', () => {
    expect(relativizeImports('import { cn } from "@/lib/utils"', 'src/components/a/b/c.tsx', 'src')).toBe('import { cn } from "../../../lib/utils"')
  })
  it.each([true, false])('encaja piezas reales sin pisar archivos (alias @/: %s)', async (alias) => {
    const d = project(alias)
    const fp = scan(d, new Set(['shadcn', 'magicui']))
    const r = await addPieces(['shadcn/button', 'shadcn/card', 'magicui/marquee', 'no/existe'], fp)
    expect(r.added).toEqual(['shadcn/button', 'shadcn/card', 'magicui/marquee'])
    expect(r.skipped.map((s) => s.id)).toEqual(['no/existe'])
    expect(r.existing).toContain('src/lib/utils.ts')
    expect(readFileSync(join(d, 'src/lib/utils.ts'), 'utf8')).toContain('propio')
    expect(existsSync(join(d, 'src/components/shadcn/button/button.tsx'))).toBe(true)
    expect(brokenImports(d, r.written, alias)).toEqual([])
    expect(r.install).not.toContain('clsx@')
    expect(r.usage[0]).toContain(alias ? '"@/components/shadcn/button/' : '"./components/shadcn/button/')
    const saved = JSON.parse(readFileSync(join(d, 'puzel.json'), 'utf8'))
    expect(saved.pieces).toHaveLength(3)
    expect(Object.keys(saved.added)).toEqual(saved.pieces)
    // créditos: cabecera de origen en cada archivo copiado y CREDITS.md con cada librería y su licencia
    expect(readFileSync(join(d, 'src/components/shadcn/button/button.tsx'), 'utf8')).toMatch(/Origen: .*shadcn/i)
    const credits = readFileSync(join(d, 'CREDITS.md'), 'utf8')
    expect(credits).toContain('`shadcn/button`')
    expect(credits).toContain('`magicui/marquee`')
    expect(credits).toMatch(/Texto de la licencia/)
  })
  it('en una app Expo no escribe puzel.css ni pide importarlo (React Native no usa CSS)', async () => {
    const d = mkdtempSync(join(tmpdir(), 'puzel-expo-'))
    dirs.push(d)
    writeFileSync(join(d, 'package.json'), JSON.stringify({ dependencies: { expo: '~55.0.0', react: '19.2.0', 'react-native': '0.83.0' }, devDependencies: { typescript: '^5.9.0' } }))
    const fp = scan(d, new Set(['puzel-mobile']))
    expect(fp.runtime).toBe('react-native')
    const r = await addPieces(['puzel-mobile/profile'], fp)
    expect(r.added).toEqual(['puzel-mobile/profile'])
    expect(r.css).toBeNull()
    expect(r.written.some((f) => f.endsWith('puzel.css'))).toBe(false)
  })
  it('excluye licencias restringidas y el modo dry-run no escribe', async () => {
    const d = project(true)
    const r = await addPieces(['aceternity/3d-card', 'shadcn/badge'], scan(d), { write: false })
    expect(r.skipped[0]!.reason).toMatch(/restringida/)
    expect(r.written.length).toBeGreaterThan(0)
    expect(existsSync(join(d, r.written[0]!))).toBe(false)
    expect(existsSync(join(d, 'puzel.json'))).toBe(false)
  })
})

void dirname

describe('confinamiento de add', async () => {
  const { safeTarget } = await import('../src/add')
  const { symlinkSync } = await import('node:fs')
  it('rechaza .. y symlinks hacia afuera', () => {
    const d = project(true)
    const out = mkdtempSync(join(tmpdir(), 'puzel-out-'))
    dirs.push(out)
    expect(() => safeTarget(d, '../x.ts')).toThrow(/fuera/)
    symlinkSync(out, join(d, 'src/components'))
    expect(() => safeTarget(d, 'src/components/a/b.tsx')).toThrow(/enlace simbólico/)
    symlinkSync(join(out, 'nada.md'), join(d, 'THIRD_PARTY_NOTICES.puzel.md'))
    expect(() => safeTarget(d, 'THIRD_PARTY_NOTICES.puzel.md')).toThrow(/enlace simbólico/)
    expect(safeTarget(d, 'src/lib/nuevo.ts')).toBe(join(d, 'src/lib/nuevo.ts'))
  })
})
