import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  exportProject,
  generatePage,
  importSpecifiers,
  normalizeCustomCode,
  packageName,
  PRIMITIVES,
  REGISTRY_VERSIONS,
  rewriteRegistryImports,
  TOOLING_VERSIONS,
  unzipFiles,
  zipFiles,
  type PuckData,
} from '../src'
import { loadSource, makeItem, manifest, THEME } from './fixtures'

const tree: PuckData = {
  root: { props: { title: 'Landing de prueba' } },
  content: [
    {
      type: 'Section',
      props: {
        id: 'Section-1',
        background: 'muted',
        paddingY: 'lg',
        paddingX: 'md',
        minHeight: 'auto',
        anchor: 'inicio',
        children: [
          {
            type: 'Container',
            props: {
              id: 'Container-1',
              maxWidth: 'lg',
              paddingX: 'none',
              children: [
                {
                  type: 'Stack',
                  props: {
                    id: 'Stack-1',
                    direction: 'vertical',
                    gap: '6',
                    align: 'center',
                    justify: 'start',
                    wrap: false,
                    items: [
                      { type: 'Heading', props: { id: 'h', text: 'Hola "mundo" {y} <más>', level: 'h1', size: 'auto', weight: 'bold', tone: 'default', align: 'center' } },
                      { type: 'Text', props: { id: 't', text: 'Línea 1\nLínea 2', as: 'p', size: 'lg', weight: 'normal', tone: 'muted', align: 'center', maxWidth: 'prose' } },
                      {
                        type: 'acme/button',
                        props: {
                          id: 'b1',
                          variant: 'outline',
                          disabled: false,
                          children: [{ type: 'Text', props: { id: 'bt', text: 'Empezar', as: 'span', size: 'inherit', weight: 'normal', tone: 'default', align: 'left', maxWidth: 'none' } }],
                        },
                      },
                      {
                        type: 'other/button',
                        props: { id: 'b2', label: 'Brillo', glow: '#ff00aa', icon: [{ type: 'Icon', props: { id: 'i', icon: 'lucide:zap', size: 16, color: '' } }] },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      type: 'Columns',
      props: {
        id: 'cols',
        layout: '1-2',
        gap: '8',
        align: 'start',
        col1: [{ type: 'Image', props: { id: 'img', src: 'https://x.test/a.png', alt: 'Foto', aspect: 'square', fit: 'cover', width: 'full', rounded: 'full', shadow: true } }],
        col2: [
          { type: 'acme/card', props: { id: 'card' } },
          { type: 'Button', props: { id: 'btn', label: 'Ver precios', href: '#precios', variant: 'secondary', size: 'lg', icon: 'lucide:arrow-right', fullWidth: false } },
        ],
        col3: [{ type: 'Spacer', props: { id: 'ignored', size: 'xl' } }],
      },
    },
    { type: 'Spacer', props: { id: 'sp', size: 'md' } },
    { type: 'CustomJSX', props: { id: 'cj', componentName: 'mi bloque', code: '<div className="p-4">Hola</div>' } },
  ],
}

describe('page.tsx', () => {
  it('genera TSX limpio y formateado (snapshot)', async () => {
    const { code, warnings } = await generatePage(tree, manifest)
    expect(warnings).toEqual([])
    expect(code).toMatchSnapshot()
  })

  it('resuelve colisiones de nombres e imports ordenados', async () => {
    const { code } = await generatePage(tree, manifest)
    expect(code).toContain('import { Icon } from "@iconify/react"')
    expect(code).toContain('import { Button } from "@/components/acme/button/button"')
    expect(code).toContain('import { Button as OtherButton } from "@/components/other/button/button"')
    expect(code).toContain('import CardDemo from "@/components/acme/card/demo"')
    expect(code).toContain('import MiBloque from "@/components/custom/MiBloque"')
    // externos antes que locales
    expect(code.indexOf('@iconify/react')).toBeLessThan(code.indexOf('@/components'))
    // slot children anidado + texto plano; slot no-children como prop JSX
    expect(code).toMatch(/<Button variant="outline" disabled=\{false\}>\s*Empezar\s*<\/Button>/)
    expect(code).toMatch(/icon=\{<Icon icon="lucide:zap" width=\{16\} height=\{16\} \/>\}/)
    // strings peligrosos van como expresión
    expect(code).toContain(`{'Hola "mundo" {y} <más>'}`)
    // columna 3 se ignora en un layout de 2
    expect(code).not.toContain('h-16')
    // props internas de Puck nunca llegan
    expect(code).not.toMatch(/\bid="(b1|Section-1)"/)
  })

  it('emite primitivas como Tailwind plano', async () => {
    const { code } = await generatePage(tree, manifest)
    expect(code).toContain('<section id="inicio" className="relative w-full bg-muted/50 py-16 md:py-24 px-4 md:px-6">')
    expect(code).toContain('className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-8 items-start"')
    expect(code).toMatch(/<a\s+href="#precios"/)
    expect(code).toContain('whitespace-pre-line')
  })
})

describe('items "fill"', () => {
  const bg = makeItem({
    library: 'acme',
    name: 'aurora',
    exportName: 'Aurora',
    files: ['aurora.tsx'],
    demo: 'demo.tsx',
    props: { speed: { type: 'number', default: 1 } },
    preview: { height: 400, layout: 'fill', theme: 'both' },
  })
  const m = { ...manifest, items: [...manifest.items, bg] }

  it('envuelve en un contenedor con alto (480 px por defecto)', async () => {
    const { code } = await generatePage({ content: [{ type: 'acme/aurora', props: { id: 'a', speed: 2 } }] }, m)
    expect(code).toMatch(/<div className="relative w-full overflow-hidden h-\[480px\]">\s*<Aurora speed=\{2\} \/>\s*<\/div>/)
  })

  it('respeta la altura elegida, la vista demo y "auto" sin contenedor', async () => {
    const screen = await generatePage({ content: [{ type: 'acme/aurora', props: { id: 'a', _puzelHeight: 'screen', _puzelView: 'demo' } }] }, m)
    expect(screen.code).toContain('className="relative w-full overflow-hidden h-screen"')
    expect(screen.code).toContain('<AuroraDemo />')
    expect(screen.code).not.toContain('_puzel')
    const auto = await generatePage({ content: [{ type: 'acme/aurora', props: { id: 'a', _puzelHeight: 'auto' } }] }, m)
    expect(auto.code).not.toContain('overflow-hidden')
  })
})

describe('imports', () => {
  it('reescribe @reg/* a @/…', () => {
    const src = [
      'import { cn } from "@reg/lib/utils"',
      "import { Spark } from '@reg/other/spark/spark'",
      'export * from "@reg/acme/button/button"',
      'const L = lazy(() => import("@reg/acme/card/card"))',
      'import "motion/react"',
      'import x from "./local"',
    ].join('\n')
    expect(rewriteRegistryImports(src)).toBe(
      [
        'import { cn } from "@/lib/utils"',
        "import { Spark } from '@/components/other/spark/spark'",
        'export * from "@/components/acme/button/button"',
        'const L = lazy(() => import("@/components/acme/card/card"))',
        'import "motion/react"',
        'import x from "./local"',
      ].join('\n'),
    )
  })

  it('detecta paquetes npm', () => {
    const specs = importSpecifiers('import a from "@radix-ui/react-slot/x"\nimport { b } from "motion/react"\nimport c from "./c"\nimport "@/lib/utils"')
    expect(specs.map(packageName)).toEqual(['@radix-ui/react-slot', 'motion', null, null])
  })

  it('normaliza Custom JSX', () => {
    expect(normalizeCustomCode('<p>x</p>', 'Foo')).toContain('export default function Foo()')
    expect(normalizeCustomCode('export default () => null', 'Foo')).toBe('export default () => null\n')
  })
})

describe('proyecto exportado', () => {
  const run = () =>
    exportProject({
      data: tree,
      manifest,
      loadSource,
      loadLicense: async (lib) => `Licencia de ${lib}`,
      themeCss: THEME,
      projectName: 'Mi Landing Ñandú',
      theme: 'dark',
    })

  it('incluye registryDependencies transitivas y dependencias por imports', async () => {
    const r = await run()
    expect(r.items.map((i) => i.id)).toEqual(['acme/button', 'acme/card', 'other/button', 'other/spark'])
    expect(Object.keys(r.files)).toEqual(
      expect.arrayContaining([
        'src/components/acme/button/button.tsx',
        'src/components/acme/card/card.tsx',
        'src/components/acme/card/demo.tsx',
        'src/components/other/button/button.tsx',
        'src/components/other/button/theme.css',
        'src/components/other/spark/spark.tsx',
        'src/components/other/spark/helpers.ts',
        'src/lib/utils.ts',
        'src/page.tsx',
        'src/main.tsx',
        'src/index.css',
        'src/components/custom/MiBloque.tsx',
        'package.json',
        'vite.config.ts',
        'tsconfig.json',
        'index.html',
        'README.md',
        'THIRD_PARTY_NOTICES.md',
      ]),
    )
    expect(r.files['src/components/acme/card/demo.tsx']).toContain('from "@/components/acme/button/button"')
    expect(r.files['src/components/other/button/button.tsx']).toContain('from "@/components/other/spark/spark"')
    expect(r.files['src/components/other/spark/spark.tsx']).toContain('from "./helpers"')
    expect(Object.values(r.files).join('\n')).not.toContain('@reg/')
  })

  it('arma package.json con versiones del registry', async () => {
    const r = await run()
    const pkg = JSON.parse(r.files['package.json']!)
    expect(pkg.name).toBe('mi-landing-nandu')
    expect(pkg.dependencies.motion).toBe(REGISTRY_VERSIONS.motion)
    expect(pkg.dependencies['class-variance-authority']).toBe(REGISTRY_VERSIONS['class-variance-authority'])
    expect(pkg.dependencies['@iconify/react']).toBe(REGISTRY_VERSIONS['@iconify/react'])
    expect(pkg.dependencies.react).toBe(REGISTRY_VERSIONS.react)
    expect(pkg.devDependencies.vite).toBe(TOOLING_VERSIONS.vite)
    expect(pkg.scripts.build).toBe('vite build')
    expect(Object.values(pkg.dependencies)).not.toContain('latest')
    expect(r.warnings).toEqual([])
  })

  it('CSS, index.html y avisos de licencia', async () => {
    const r = await run()
    expect(r.files['src/index.css']).toMatch(/^@import "tailwindcss";\n@import "tw-animate-css";/)
    expect(r.files['src/index.css']).toContain('@import "./components/other/button/theme.css";')
    expect(r.files['src/index.css']).toContain('--background: white')
    expect(r.files['index.html']).toContain('<html lang="es" class="dark">')
    expect(r.files['index.html']).toContain('<title>Landing de prueba</title>')
    expect(r.files['THIRD_PARTY_NOTICES.md']).toContain('Licencia de acme')
    expect(r.files['THIRD_PARTY_NOTICES.md']).toContain('Licencia de other')
    expect(r.restricted).toEqual([])
  })

  it('advierte componentes restricted', async () => {
    const r = await exportProject({
      data: { content: [{ type: 'pro/fancy', props: { id: 'f', title: 'Fancy "quoted" & co' } }] },
      manifest,
      loadSource,
      themeCss: THEME,
    })
    expect(r.restricted).toEqual([{ id: 'pro/fancy', title: 'fancy', license: 'MIT+Commons-Clause', library: 'pro' }])
    expect(r.files['THIRD_PARTY_NOTICES.md']).toContain('restringida')
    expect(r.files['README.md']).toContain('licencias restringidas')
    expect(r.page).toContain('import Fancy from "@/components/pro/fancy/fancy"')
    expect(r.page).toContain(`<Fancy title={'Fancy "quoted" & co'} />`)
    expect(r.files['src/index.css']).toContain('@import "./components/pro/fancy/styles.css";')
  })

  it('componentes desconocidos se omiten con advertencia', async () => {
    const r = await exportProject({ data: { content: [{ type: 'nope/x', props: { id: 'x' } }] }, manifest, loadSource, themeCss: THEME })
    expect(r.warnings[0]).toContain('nope/x')
    expect(r.page).toContain('Componente no disponible')
  })

  it('ZIP ida y vuelta', async () => {
    const r = await run()
    const zip = await zipFiles(r.files, r.name)
    const back = await unzipFiles(zip)
    expect(back[`${r.name}/src/page.tsx`]).toBe(r.files['src/page.tsx'])
    expect(Object.keys(back)).toHaveLength(Object.keys(r.files).length)
  })
})

describe('consistencia', () => {
  const read = (rel: string) => JSON.parse(readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8'))
  it('TOOLING_VERSIONS coincide con apps/studio y el root', () => {
    const studio = read('../../../apps/studio/package.json')
    const root = read('../../../package.json')
    const all = { ...root.devDependencies, ...studio.dependencies, ...studio.devDependencies }
    for (const [k, v] of Object.entries(TOOLING_VERSIONS)) expect([k, all[k]]).toEqual([k, v])
  })
  it('cada primitiva tiene defaults para todos sus campos', () => {
    for (const p of PRIMITIVES) for (const k of Object.keys(p.fields)) expect([p.name, k, k in p.defaultProps]).toEqual([p.name, k, true])
  })
})
