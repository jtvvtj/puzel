import { describe, expect, it } from 'vitest'
import {
  codeOnlyFiles,
  exportProject,
  generatePage,
  isPermissiveIconSet,
  PERMISSIVE_ICON_SETS,
  PRIMITIVES_BY_NAME,
  safeIconName,
  shadcnCommandFor,
  shadcnCommands,
  type PuckData,
} from '../src'
import { loadSource, makeItem, manifest, THEME } from './fixtures'

describe('íconos Iconify', () => {
  it('solo acepta set:nombre de sets permisivos', () => {
    expect(safeIconName('lucide:star')).toBe('lucide:star')
    expect(safeIconName(' Tabler:Brand-React ')).toBe('tabler:brand-react')
    expect(safeIconName('solar:star-bold')).toBe('lucide:sparkles') // CC BY 4.0 → fuera
    expect(safeIconName('fa6-solid:star', '')).toBe('')
    expect(safeIconName('lucide:star" onload="x', '')).toBe('')
    expect(safeIconName(42 as unknown, 'x')).toBe('x')
    expect(isPermissiveIconSet('mdi')).toBe(true)
    expect(isPermissiveIconSet('streamline')).toBe(false)
  })
  it('todas las licencias declaradas son permisivas', () => {
    for (const s of Object.values(PERMISSIVE_ICON_SETS)) expect(['MIT', 'ISC', 'Apache-2.0', 'CC0-1.0']).toContain(s.license)
  })
  it('el bloque Icon cae al ícono por defecto con un set no permitido', async () => {
    const data: PuckData = { content: [{ type: 'Icon', props: { id: 'i', icon: 'solar:heart-bold', size: 24, color: '' } }] }
    const { code } = await generatePage(data, manifest)
    expect(code).toContain('icon="lucide:sparkles"')
    expect(code).not.toContain('solar')
  })
})

describe('primitivas nuevas', () => {
  const page = (content: PuckData['content']) => generatePage({ content }, manifest).then((r) => r.code)

  it('Card con slot, Badge con ícono, Divider e Input', async () => {
    const code = await page([
      {
        type: 'Card',
        props: {
          id: 'c',
          padding: 'md',
          gap: '4',
          variant: 'default',
          rounded: 'xl',
          children: [
            { type: 'Badge', props: { id: 'b', text: 'Nuevo', variant: 'success', icon: 'lucide:check' } },
            { type: 'Divider', props: { id: 'd', spacing: 'md' } },
            { type: 'Input', props: { id: 'in', label: 'Contraseña', name: 'pass<x>', inputType: 'password', placeholder: '••••••', hint: '', required: true } },
          ],
        },
      },
    ])
    expect(code).toContain('rounded-xl')
    expect(code).toContain('bg-card')
    expect(code).toMatch(/<hr[^>]*my-6/)
    expect(code).toContain('type="password"')
    expect(code).toContain('name="passx"')
    expect(code).toMatch(/required/)
    expect(code).toContain('icon="lucide:check"')
  })
  it('Input con tipo desconocido cae a text y textarea no es void', async () => {
    const a = await page([{ type: 'Input', props: { id: 'a', label: '', name: 'q', inputType: 'javascript', placeholder: '', hint: '', required: false } }])
    expect(a).toContain('type="text"')
    const b = await page([{ type: 'Input', props: { id: 'b', label: 'Mensaje', name: 'm', inputType: 'textarea', placeholder: 'Hola', hint: 'Máx. 500', required: false } }])
    expect(b).toContain('<textarea')
    expect(b).toContain('Máx. 500')
  })
  it('las primitivas nuevas existen', () => {
    for (const n of ['Card', 'Badge', 'Divider', 'Input']) expect(PRIMITIVES_BY_NAME.has(n)).toBe(true)
  })
})

describe('comandos shadcn', () => {
  it('usa el registry de cada librería y agrupa los base de shadcn', () => {
    const items = [
      makeItem({ library: 'shadcn', name: 'button', exportName: 'Button', files: ['button.tsx'], source: { url: 'https://ui.shadcn.com/docs/components/button', license: 'MIT', licenseKind: 'permissive' } }),
      makeItem({ library: 'shadcn', name: 'card', exportName: 'Card', files: ['card.tsx'], source: { url: 'https://ui.shadcn.com/docs/components/card', license: 'MIT', licenseKind: 'permissive' } }),
      makeItem({ library: 'magicui', name: 'marquee', exportName: 'Marquee', files: ['marquee.tsx'], source: { url: 'https://magicui.design/docs/components/marquee', license: 'MIT', licenseKind: 'permissive' } }),
      makeItem({ library: 'tremor', name: 'bar-chart', exportName: 'BarChart', files: ['bar-chart.tsx'], source: { url: 'https://tremor.so/docs/x', license: 'Apache-2.0', licenseKind: 'permissive' } }),
    ]
    const cmds = shadcnCommands(items).map((c) => c.command)
    expect(cmds).toEqual(['npx shadcn@latest add button card', 'npx shadcn@latest add "https://magicui.design/r/marquee.json"'])
    expect(shadcnCommandFor(items[3]!)).toBeNull()
  })
  it('prefiere source.url si ya es un JSON de registry', () => {
    const it2 = makeItem({ library: 'acme', name: 'x', exportName: 'X', files: ['x.tsx'] })
    expect(shadcnCommandFor(it2)).toBe('npx shadcn@latest add "https://example.com/r/x.json"')
  })
})

describe('export "solo código" y avisos', () => {
  const data: PuckData = {
    root: { props: { title: 'Prueba' } },
    content: [
      { type: 'acme/card', props: { id: 'c' } },
      { type: 'Icon', props: { id: 'i', icon: 'tabler:rocket', size: 24, color: '' } },
    ],
  }
  const run = () => exportProject({ data, manifest, loadSource, loadLicense: async (l) => `Licencia ${l}`, themeCss: THEME, projectName: 'solo' })

  it('incluye page, componentes, lib, estilos y LEEME; sin boilerplate', async () => {
    const r = await run()
    const files = codeOnlyFiles(r)
    expect(Object.keys(files)).toEqual(expect.arrayContaining(['src/page.tsx', 'src/components/acme/card/card.tsx', 'src/lib/utils.ts', 'src/puzel-styles.css', 'LEEME.md', 'THIRD_PARTY_NOTICES.md']))
    expect(files['package.json']).toBeUndefined()
    expect(files['vite.config.ts']).toBeUndefined()
    expect(files['LEEME.md']).toContain(r.installCommand)
    expect(r.installCommand).toMatch(/^pnpm add /)
    expect(r.installCommand).toContain('@iconify/react@')
    expect(r.installCommand).not.toMatch(/(^| )react@/)
    expect(files['LEEME.md']).toContain('npx shadcn@latest add "https://example.com/r/card.json"')
  })
  it('THIRD_PARTY_NOTICES lista los sets de íconos usados', async () => {
    const r = await run()
    expect(r.files['THIRD_PARTY_NOTICES.md']).toContain('## Íconos (Iconify)')
    expect(r.files['THIRD_PARTY_NOTICES.md']).toContain('`tabler` — Tabler Icons (MIT): `tabler:rocket`')
  })
  it('proyecto solo con primitivas lo dice en los avisos', async () => {
    const r = await exportProject({ data: { content: [{ type: 'Spacer', props: { id: 's', size: 'md' } }] }, manifest, loadSource, themeCss: THEME })
    expect(r.files['THIRD_PARTY_NOTICES.md']).toContain('solo usa primitivas propias')
  })
})
