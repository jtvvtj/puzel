import { describe, expect, it } from 'vitest'
import { exportExpoProject, exportProject, restrictedClosure, type ManifestLike, type PuckData } from '../src'
import { loadSource as baseLoadSource, makeItem, manifest as baseManifest, sources, THEME } from './fixtures'
import type { ManifestEntry } from '../src/types'

/** Fixture extendida: un item permisivo que depende de uno restringido y uno restringido solo por su librería. */
const manifest: ManifestLike = {
  libraries: baseManifest.libraries,
  items: [
    ...baseManifest.items,
    makeItem({ library: 'acme', name: 'wrapper', exportName: 'Wrapper', files: ['wrapper.tsx'], registryDependencies: ['pro/fancy'], dependencies: ['wrapper-only-pkg'] }),
    // licencia del item permisiva, pero la librería "pro" es restricted
    makeItem({ library: 'pro', name: 'glow', exportName: 'Glow', files: ['glow.tsx'], dependencies: ['glow-only-pkg'] }),
    makeItem({ library: 'mob', name: 'pill', exportName: 'Pill', files: ['pill.tsx'], runtime: 'react-native', platforms: ['mobile'], source: { url: 'https://mob.example.com/pill', license: 'Commons Clause', licenseKind: 'restricted' } }),
    makeItem({ library: 'mob', name: 'chip', exportName: 'Chip', files: ['chip.tsx'], runtime: 'react-native', platforms: ['mobile'] }),
  ],
}
const extra: Record<string, string> = {
  'acme/wrapper/wrapper.tsx': `import Fancy from "@reg/pro/fancy/fancy"\nexport function Wrapper() { return <Fancy title="x" /> }\n`,
  'pro/glow/glow.tsx': `export function Glow() { return <span /> }\n`,
  'mob/pill/pill.tsx': `import { Text } from "react-native"\nexport function Pill() { return <Text>pill</Text> }\n`,
  'mob/chip/chip.tsx': `import { Text } from "react-native"\nexport function Chip() { return <Text>chip</Text> }\n`,
}
const loadSource = async (item: ManifestEntry, file: string) => extra[`${item.id}/${file}`] ?? baseLoadSource(item, file)
const licenses = async (lib: string) => `Licencia de ${lib}`

const data: PuckData = {
  root: { props: { title: 'Mixta' } },
  content: [
    { type: 'acme/button', props: { id: 'b', children: [], variant: 'default' } },
    { type: 'pro/fancy', props: { id: 'f', title: 'Fancy' } },
    { type: 'acme/wrapper', props: { id: 'w' } },
    { type: 'pro/glow', props: { id: 'g' } },
  ],
}

const run = (excludeRestricted?: boolean) => exportProject({ data, manifest, loadSource, loadLicense: licenses, themeCss: THEME, excludeRestricted })

describe('restrictedClosure', () => {
  it('incluye restringidos por item, por librería y dependientes transitivos', () => {
    const c = restrictedClosure(manifest)
    expect(c.get('pro/fancy')).toEqual({ reason: 'restricted' })
    expect(c.get('pro/glow')).toEqual({ reason: 'restricted' })
    expect(c.get('acme/wrapper')).toEqual({ reason: 'depends', via: 'pro/fancy' })
    expect(c.has('acme/button')).toBe(false)
    expect(c.has('other/button')).toBe(false)
  })
})

describe('exportProject con excludeRestricted', () => {
  it('por defecto (false) incluye los restringidos y los avisa', async () => {
    const r = await run()
    expect(r.restricted.map((x) => x.id).sort()).toEqual(['pro/fancy', 'pro/glow'])
    expect(r.excluded).toEqual([])
    expect(r.files['src/components/pro/fancy/fancy.tsx']).toBeDefined()
    expect(r.dependencies['glow-only-pkg']).toBeDefined()
  })

  it('omite los restringidos y sus dependientes: comentario en page.tsx, sin archivos, deps ni notices', async () => {
    const r = await run(true)
    expect(r.restricted).toEqual([])
    expect(r.excluded.map((x) => x.id)).toEqual(['acme/wrapper', 'pro/fancy', 'pro/glow'])
    expect(r.items.map((i) => i.id)).toEqual(['acme/button'])

    // page.tsx: placeholder en vez del componente, sin imports a los excluidos
    expect(r.page).toContain('Componente omitido (licencia restringida): pro/fancy')
    expect(r.page).toContain('Componente omitido (licencia restringida): acme/wrapper')
    expect(r.page).toContain('Componente omitido (licencia restringida): pro/glow')
    expect(r.page).not.toContain('@/components/pro/')
    expect(r.page).not.toContain('@/components/acme/wrapper')
    expect(r.page).toContain('<Button')

    // sin archivos, CSS, dependencias ni licencias de los excluidos
    expect(Object.keys(r.files).filter((f) => f.includes('/pro/') || f.includes('/wrapper/'))).toEqual([])
    expect(r.files['src/index.css']).not.toContain('pro/fancy')
    expect(r.dependencies['glow-only-pkg']).toBeUndefined()
    expect(r.dependencies['wrapper-only-pkg']).toBeUndefined()
    expect(r.libraries.map((l) => l.library)).toEqual(['acme'])
    expect(r.files['THIRD_PARTY_NOTICES.md']).not.toContain('Licencia de pro')
    expect(r.files['THIRD_PARTY_NOTICES.md']).not.toContain('restringida')

    // advertencias y README
    expect(r.warnings).toContain('pro/fancy tiene licencia restringida: se excluyó del proyecto exportado.')
    expect(r.warnings).toContain('acme/wrapper depende de pro/fancy (licencia restringida): se excluyó del proyecto exportado.')
    expect(r.files['README.md']).toContain('## Componentes excluidos')
    expect(r.files['README.md']).not.toContain('licencias restringidas:')
  })

  it('un import @reg directo (no declarado) hacia un excluido no se copia y se avisa', async () => {
    const m: ManifestLike = {
      ...manifest,
      items: [...manifest.items, makeItem({ library: 'acme', name: 'sneaky', exportName: 'Sneaky', files: ['sneaky.tsx'] })],
    }
    const src: Record<string, string> = { ...extra, 'acme/sneaky/sneaky.tsx': `import { Glow } from "@reg/pro/glow/glow"\nexport function Sneaky() { return <Glow /> }\n` }
    const r = await exportProject({
      data: { content: [{ type: 'acme/sneaky', props: { id: 's' } }] },
      manifest: m,
      loadSource: async (item, file) => src[`${item.id}/${file}`] ?? sources[`${item.id}/${file}`] ?? '',
      themeCss: THEME,
      excludeRestricted: true,
    })
    expect(r.files['src/components/acme/sneaky/sneaky.tsx']).toBeDefined()
    expect(r.files['src/components/pro/glow/glow.tsx']).toBeUndefined()
    expect(r.excluded.map((x) => x.id)).toEqual(['pro/glow'])
    expect(r.warnings.some((w) => w.startsWith('pro/glow tiene licencia restringida') && w.includes('Revisa los imports'))).toBe(true)
  })

  it('sin restringidos en el canvas, la opción no cambia el resultado', async () => {
    const d: PuckData = { content: [{ type: 'acme/button', props: { id: 'b', children: [] } }] }
    const a = await exportProject({ data: d, manifest, loadSource, themeCss: THEME })
    const b = await exportProject({ data: d, manifest, loadSource, themeCss: THEME, excludeRestricted: true })
    expect(b.files).toEqual(a.files)
    expect(b.excluded).toEqual([])
  })
})

describe('exportExpoProject con excludeRestricted', () => {
  const m: ManifestLike = {
    ...manifest,
    libraries: [...manifest.libraries, { library: 'mob', title: 'Mob', url: 'https://mob.example.com', license: 'MIT', licenseKind: 'permissive' }],
  }
  const expoData: PuckData = {
    content: [
      { type: 'mob/chip', props: { id: 'c' } },
      { type: 'mob/pill', props: { id: 'p' } },
    ],
  }

  it('por defecto incluye el restringido', async () => {
    const r = await exportExpoProject({ data: expoData, manifest: m, loadSource })
    expect(r.restricted.map((x) => x.id)).toEqual(['mob/pill'])
    expect(r.files['src/components/mob/pill/pill.tsx']).toBeDefined()
  })

  it('lo omite (comentario en App.tsx, omitted "restricted") y no lo lista en notices', async () => {
    const r = await exportExpoProject({ data: expoData, manifest: m, loadSource, excludeRestricted: true })
    expect(r.restricted).toEqual([])
    expect(r.excluded.map((x) => x.id)).toEqual(['mob/pill'])
    expect(r.omitted).toEqual([{ type: 'mob/pill', reason: 'restricted', title: 'pill' }])
    expect(r.files['src/components/mob/pill/pill.tsx']).toBeUndefined()
    expect(r.files['src/components/mob/chip/chip.tsx']).toBeDefined()
    expect(r.app).toContain('Componente omitido (licencia restringida): mob/pill')
    expect(r.app).not.toContain('@/components/mob/pill')
    expect(r.files['THIRD_PARTY_NOTICES.md']).not.toContain('mob/pill')
    expect(r.warnings).toContain('mob/pill tiene licencia restringida: se excluyó del proyecto exportado.')
  })
})
