import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { analyze, classify, excludes, globMatch, formatAnalisis, readFile, words } from '../src/analyze'
import { Puzel } from '../src/index'
import { stripJsonComments } from '../src/scan'

const project = (files: Record<string, string>) => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-analizar-'))
  for (const [f, c] of Object.entries(files)) {
    mkdirSync(dirname(join(d, f)), { recursive: true })
    writeFileSync(join(d, f), c)
  }
  return d
}

describe('analizar', () => {
  it('nombres a palabras y a piezas comunes (el archivo manda; la clave va al principio o al final)', () => {
    expect(words('PreuCarousel')).toEqual(['preu', 'carousel'])
    expect(classify(['preu-carousel', 'PreuCarousel'])?.id).toBe('carousel')
    expect(classify(['header-dumur', 'HeaderDumur'])?.id).toBe('navbar')
    expect(classify(['preu-card', 'PreuCard', 'PreuCardListSkeleton'])?.id).toBe('card')
    expect(classify(['contact-form'])?.id).toBe('contact')
    expect(classify(['ensayo-sesion', 'EnsayoSesion'])).toBeNull()
    expect(classify(['table-of-contents'])).toBeNull()
  })
  it('accesibilidad básica sin falsos positivos en el fondo de un modal', () => {
    const i = readFile(
      'x.tsx',
      `export function X() {
        return <div>
          <img src="a.png" />
          <button><Icon /></button>
          <button aria-label="Cerrar"><Icon /></button>
          <a href="/ig"><Instagram className="h-4" /></a>
          <a href="/">Inicio</a>
          <div onClick={() => go()}>hola</div>
          <div className="fixed inset-0 bg-black/50" onClick={() => close()} />
          <div onClick={(e) => e.stopPropagation()}>contenido</div>
        </div>
      }`,
    )
    expect(i.exports).toEqual(['X'])
    expect(i.problemas.join(' | ')).toMatch(/imagen sin alt/)
    expect(i.problemas.join(' | ')).toMatch(/botón sin texto/)
    expect(i.problemas.join(' | ')).toMatch(/enlace sin texto/)
    expect(i.problemas.filter((p) => p.includes('onClick'))).toEqual(['<div> con onClick sin rol ni teclado (línea 8)'])
  })
  it('los comentarios de tsconfig se quitan sin romper los globs', () => {
    expect(JSON.parse(stripJsonComments('{ /* a */ "exclude": ["src/**/*.test.ts", "**/_apartado"] // b\n}')).exclude).toEqual(['src/**/*.test.ts', '**/_apartado'])
  })
  it('los exclude del tsconfig ajeno no rompen ni cuelgan el análisis', () => {
    const d = project({ 'tsconfig.json': JSON.stringify({ exclude: ['**/_apartado', 'src/a?b.tsx', 'x(', `${'**/'.repeat(40)}y`, 'z'.repeat(500), 3] }) })
    const t = Date.now()
    const res = excludes(d)
    expect(res.some((r) => r.test('src/_apartado/v.tsx'))).toBe(true)
    expect(res.some((r) => r.test('src/acb.tsx'))).toBe(true)
    expect(res.some((r) => r.test(`${'a/'.repeat(30)}!`))).toBe(false)
    expect(res.some((r) => r.test('x('))).toBe(true)
    expect(res.some((r) => r.test('src/page.tsx'))).toBe(false)
    expect(globMatch('src/**/*.test.tsx', 'src/a/b/c.test.tsx')).toBe(true)
    expect(globMatch('src/**/*.test.tsx', 'src/a/b/c.tsx')).toBe(false)
    expect(globMatch('./', 'src/x.ts')).toBe(false)
    expect(globMatch(`${'*'.repeat(100)}a`, `${'b'.repeat(200)}`)).toBe(false)
    expect(Date.now() - t).toBeLessThan(500)
  })
  it('encuentra huecos (imports que no existen) con las props que les pasan y respeta el exclude del tsconfig', () => {
    const d = project({
      'package.json': JSON.stringify({ name: 'demo', dependencies: { react: '19.0.0', vite: '7.0.0' } }),
      'tsconfig.json': JSON.stringify({ files: [], references: [{ path: './tsconfig.app.json' }] }),
      'tsconfig.app.json': '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } }, /* viejo */ "exclude": ["**/_apartado"] }',
      'src/pages/precios.tsx': `import { PricingTable } from '@/components/pricing-table'\nimport { Footer } from '@/components/footer'\nexport default function P() { return <><PricingTable plans={[]} title="Planes" className="x" onPick={() => {}} /><Footer /></> }`,
      'src/components/footer.tsx': 'export function Footer() { return <footer>pie</footer> }',
      'src/_apartado/viejo.tsx': `import { Nada } from '@/components/nada'\nexport function Viejo() { return <Nada /> }`,
    })
    const a = analyze(d, new Puzel()['finder'], new Set())
    expect(a.huecos.map((h) => h.componente)).toEqual(['PricingTable'])
    expect(a.huecos[0]!.props).toEqual(['plans', 'title'])
    expect(a.huecos[0]!.kind?.id).toBe('pricing')
    expect(a.componentes.map((c) => c.kind?.id)).toEqual(['footer'])
    const txt = formatAnalisis(a)
    expect(txt).toContain('Huecos')
    expect(txt).toContain('PricingTable (Precios) en src/pages/precios.tsx · recibe plans, title')
    // cada problema trae cómo arreglarlo
    const d2 = project({ 'package.json': '{"name":"x"}', 'src/components/galeria.tsx': 'import { useEffect } from "react"\nexport function Galeria() { useEffect(() => { window.addEventListener("resize", () => {}) }, []); return <img src="a.png" /> }' })
    const t2 = formatAnalisis(analyze(d2, new Puzel()['finder'], new Set()))
    expect(t2).toMatch(/cómo: .*alt descriptivo/)
    expect(t2).toMatch(/devuelve la limpieza/)
  })
})
