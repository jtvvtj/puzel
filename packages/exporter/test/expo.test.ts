import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { EXPO_LIBRARY_VERSIONS, EXPO_RUNTIME_VERSIONS, exportExpoProject, generateExpoAppSource, rewriteReactNativeWeb, unzipFiles, zipFiles, type ManifestLike, type PuckData } from '../src'
import { makeItem, manifest as webManifest } from './fixtures'

const rnItem = (p: Parameters<typeof makeItem>[0]) =>
  makeItem({ platforms: ['mobile'], runtime: 'react-native', dependencies: ['react-native-web'], ...p })

const manifest: ManifestLike = {
  libraries: [
    ...webManifest.libraries,
    { library: 'mob', title: 'Mob UI', url: 'https://mob.example.com', repo: 'https://github.com/mob/ui', license: 'MIT', licenseKind: 'permissive' },
  ],
  items: [
    ...webManifest.items,
    rnItem({
      library: 'mob',
      name: 'button',
      exportName: 'Button',
      files: ['button.tsx'],
      registryDependencies: ['mob/text'],
      props: {
        children: { type: 'text', default: 'Continuar' },
        variant: { type: 'select', options: ['default', 'outline'], default: 'default' },
        disabled: { type: 'boolean', default: false },
      },
    }),
    rnItem({ library: 'mob', name: 'text', exportName: 'Text', files: ['text.tsx', 'theme.ts', 'rnw-env.d.ts'] }),
    rnItem({ library: 'mob', name: 'card', exportName: 'Card', files: ['card.tsx'], demo: 'demo.tsx' }),
    rnItem({
      library: 'mob',
      name: 'hero',
      exportName: 'Hero',
      files: ['hero.tsx'],
      dependencies: ['react-native-web', 'react-native-svg'],
      preview: { height: 480, layout: 'fill', theme: 'both' },
      props: { title: { type: 'text', default: 'Hola' } },
    }),
  ],
}

const sources: Record<string, string> = {
  'mob/button/button.tsx': `import { Pressable } from 'react-native-web'\nimport { Text } from '@reg/mob/text/text'\nexport function Button({ children }: { children?: string }) { return <Pressable><Text>{children}</Text></Pressable> }\n`,
  'mob/text/text.tsx': `import { Text as RNText } from 'react-native-web'\nimport { useTheme } from './theme'\nexport function Text(p: { children?: unknown }) { const c = useTheme(); return <RNText style={{ color: c.fg }}>{p.children as string}</RNText> }\n`,
  'mob/text/theme.ts': `import { useColorScheme } from 'react-native-web'\nexport const useTheme = () => (useColorScheme() === 'dark' ? { fg: '#fff' } : { fg: '#000' })\n`,
  'mob/text/rnw-env.d.ts': `declare module 'react-native-web' {\n  export const View: any\n}\n`,
  'mob/card/card.tsx': `import { View } from 'react-native-web'\nexport function Card(p: { children?: unknown }) { return <View>{p.children as never}</View> }\n`,
  'mob/card/demo.tsx': `import { Card } from '@reg/mob/card/card'\nimport { Button } from '@reg/mob/button/button'\nexport default function CardDemo() { return <Card><Button>Pagar</Button></Card> }\n`,
  'mob/hero/hero.tsx': `import Svg from 'react-native-svg'\nimport { View } from 'react-native-web'\nexport function Hero({ title }: { title: string }) { return <View><Svg />{title}</View> }\n`,
}

const loadSource = async (item: { id: string }, file: string) => {
  const s = sources[`${item.id}/${file}`]
  if (s === undefined) throw new Error(`sin fuente ${item.id}/${file}`)
  return s
}

const tree: PuckData = {
  root: { props: { title: 'Perfil móvil' } },
  content: [
    {
      type: 'Section',
      props: {
        id: 's',
        background: 'muted',
        paddingY: 'md',
        paddingX: 'md',
        minHeight: 'auto',
        children: [
          {
            type: 'Stack',
            props: {
              id: 'st',
              direction: 'vertical',
              gap: '4',
              align: 'stretch',
              justify: 'start',
              items: [
                { type: 'Heading', props: { id: 'h', text: 'Hola, Camila', level: 'h1', size: 'auto', weight: 'bold', tone: 'default', align: 'left' } },
                { type: 'Text', props: { id: 't', text: 'Tienes 3 pedidos en camino.', size: 'base', weight: 'normal', tone: 'muted', align: 'left', maxWidth: 'none' } },
                { type: 'mob/button', props: { id: 'b', children: 'Ver pedidos', variant: 'outline', disabled: false } },
                { type: 'acme/button', props: { id: 'wb', variant: 'default', children: [] } },
                { type: 'Button', props: { id: 'pb', label: 'Soporte', href: 'https://example.com/ayuda', variant: 'default', size: 'md', icon: '', fullWidth: true } },
              ],
            },
          },
        ],
      },
    },
    { type: 'mob/card', props: { id: 'c' } },
    { type: 'mob/hero', props: { id: 'he', title: 'Bienvenida', _puzelHeight: 'sm' } },
    { type: 'CustomJSX', props: { id: 'cj', componentName: 'MiBloque', code: '<div />' } },
  ],
}

const run = () => exportExpoProject({ data: tree, manifest, loadSource: loadSource as never, loadLicense: async (l) => (l === 'mob' ? 'MIT License\n\nCopyright (c) Mob' : null), projectName: 'Perfil móvil' })

describe('Expo: App.tsx', () => {
  it('genera App.tsx con react-native y omite lo solo-web (snapshot)', async () => {
    const r = await run()
    expect(r.app).toMatchSnapshot()
    expect(r.app).toContain('from "react-native"')
    expect(r.app).not.toContain('react-native-web')
    expect(r.app).toContain('import { Button } from "@/components/mob/button/button"')
    expect(r.app).toContain('import CardDemo from "@/components/mob/card/demo"')
    expect(r.app).toContain('Omitido: acme/button es un componente solo web')
    expect(r.app).toContain('JSX personalizado omitido')
    expect(r.app).toContain('Linking.openURL("https://example.com/ayuda")')
    expect(r.omitted.map((o) => o.reason).sort()).toEqual(['custom-jsx', 'web-only'])
  })

  it('sin componentes móviles muestra un texto de ayuda', () => {
    const src = generateExpoAppSource({ content: [{ type: 'acme/card', props: { id: 'x' } }] }, manifest)
    expect(src.items).toHaveLength(0)
    expect(src.code).toContain('No hay componentes móviles')
    expect(src.warnings.some((w) => w.includes('solo web'))).toBe(true)
  })
})

describe('Expo: proyecto', () => {
  it('árbol de archivos (snapshot)', async () => {
    const r = await run()
    expect(Object.keys(r.files)).toMatchSnapshot()
    expect(r.name).toBe('perfil-movil')
    expect(r.target).toBe('expo')
  })

  it('copia fuentes transitivas reescribiendo @reg/* y react-native-web', async () => {
    const r = await run()
    expect(r.items.map((i) => i.id)).toEqual(['mob/button', 'mob/card', 'mob/hero', 'mob/text'])
    const btn = r.files['src/components/mob/button/button.tsx']!
    expect(btn).toContain(`from 'react-native'`)
    expect(btn).toContain(`from '@/components/mob/text/text'`)
    expect(r.files['src/components/mob/text/theme.ts']).toContain(`from 'react-native'`)
    expect(r.files['src/components/mob/card/demo.tsx']).toContain('@/components/mob/button/button')
    // tipos de react-native-web solo existen para el Studio
    expect(r.files['src/components/mob/text/rnw-env.d.ts']).toBeUndefined()
    for (const [p, c] of Object.entries(r.files)) if (/\.(tsx?|js)$/.test(p)) expect(c, p).not.toMatch(/@reg\/|react-native-web/)
    // los componentes web omitidos no se copian
    expect(Object.keys(r.files).some((p) => p.includes('acme'))).toBe(false)
  })

  it('package.json con expo + deps y comandos de instalación', async () => {
    const r = await run()
    const pkg = JSON.parse(r.files['package.json']!)
    expect(pkg.main).toBe('index.ts')
    expect(pkg.scripts.start).toBe('expo start')
    expect(pkg.dependencies.expo).toBe(EXPO_RUNTIME_VERSIONS.expo)
    expect(pkg.dependencies['react-native']).toBe(EXPO_RUNTIME_VERSIONS['react-native'])
    expect(pkg.dependencies['react-native-svg']).toBeDefined()
    expect(pkg.dependencies['class-variance-authority']).toBeUndefined()
    expect(pkg.devDependencies.typescript).toBeDefined()
    expect(r.commands.map((c) => c.command)).toContain('npx expo install react-native-svg')
  })

  it('app.json, tsconfig, babel, README y THIRD_PARTY_NOTICES', async () => {
    const r = await run()
    const appJson = JSON.parse(r.files['app.json']!)
    expect(appJson.expo).toMatchObject({ name: 'Perfil móvil', slug: 'perfil-movil', userInterfaceStyle: 'light' })
    expect(JSON.parse(r.files['tsconfig.json']!).compilerOptions.paths['@/*']).toEqual(['./src/*'])
    expect(r.files['babel.config.js']).toContain('babel-preset-expo')
    expect(r.files['index.ts']).toContain('registerRootComponent(App)')
    expect(r.files['README.md']).toContain('npx expo start')
    expect(r.files['README.md']).toContain('Bloques omitidos')
    expect(r.files['THIRD_PARTY_NOTICES.md']).toContain('Copyright (c) Mob')
    expect(r.files['THIRD_PARTY_NOTICES.md']).toContain('## Mob UI')
  })

  it('advierte restringidos si un item móvil lo es', async () => {
    const m: ManifestLike = {
      ...manifest,
      items: manifest.items.map((i) => (i.id === 'mob/card' ? { ...i, source: { ...i.source, licenseKind: 'restricted' as const } } : i)),
    }
    const r = await exportExpoProject({ data: { content: [{ type: 'mob/card', props: { id: 'c' } }] }, manifest: m, loadSource: loadSource as never })
    expect(r.restricted.map((x) => x.id)).toEqual(['mob/card'])
    expect(r.files['THIRD_PARTY_NOTICES.md']).toContain('restringida')
  })

  it('ZIP ida y vuelta', async () => {
    const r = await run()
    const back = await unzipFiles(await zipFiles(r.files))
    expect(back['App.tsx']).toBe(r.files['App.tsx'])
  })

  it('librerías RN (Paper, Tamagui): versión fija para Expo y sus peers', async () => {
    const libs: ManifestLike = {
      libraries: [{ library: 'rnl', title: 'RN libs', url: 'https://rnl.example.com', license: 'MIT', licenseKind: 'permissive' }],
      items: [
        rnItem({ library: 'rnl', name: 'paper', exportName: 'PaperButton', files: ['paper.tsx'], dependencies: ['react-native-web', 'react-native-paper'] }),
        rnItem({ library: 'rnl', name: 'tama', exportName: 'TamaguiButton', files: ['tama.tsx'], dependencies: ['react-native-web', 'tamagui', '@tamagui/config'] }),
      ],
    }
    const src: Record<string, string> = {
      'rnl/paper/paper.tsx': `import { Button } from 'react-native-paper'\nexport function PaperButton() { return <Button>Hola</Button> }\n`,
      'rnl/tama/tama.tsx': `import { Button } from 'tamagui'\nimport { defaultConfig } from '@tamagui/config/v6'\nexport function TamaguiButton() { return <Button>{String(!!defaultConfig)}</Button> }\n`,
    }
    const r = await exportExpoProject({
      data: { content: [{ type: 'rnl/paper', props: { id: 'p' } }, { type: 'rnl/tama', props: { id: 't' } }] },
      manifest: libs,
      loadSource: async (item, file) => src[`${item.id}/${file}`]!,
      registryVersions: {},
    })
    expect(r.dependencies['react-native-paper']).toBe(EXPO_LIBRARY_VERSIONS['react-native-paper'])
    expect(r.dependencies.tamagui).toBe(EXPO_LIBRARY_VERSIONS.tamagui)
    expect(r.dependencies['@tamagui/config']).toBe(EXPO_LIBRARY_VERSIONS['@tamagui/config'])
    expect(r.dependencies['react-native-safe-area-context']).toBe(EXPO_RUNTIME_VERSIONS['react-native-safe-area-context'])
    expect(r.dependencies['react-native-reanimated']).toBeDefined()
    expect(r.warnings.filter((w) => w.includes('latest'))).toEqual([])
    expect(r.commands.map((c) => c.command).join('\n')).toContain('react-native-reanimated')
  })
})

describe('rewriteReactNativeWeb', () => {
  it('reescribe imports estáticos, dinámicos y subrutas', () => {
    const r = rewriteReactNativeWeb(`import { View } from 'react-native-web'\nconst x = require("react-native-web/dist/x")\nimport('react-native-web')\nconst s = 'react-native-web'\n`)
    expect(r.code).toBe(`import { View } from 'react-native'\nconst x = require("react-native")\nimport('react-native')\nconst s = 'react-native-web'\n`)
    expect(r.deepImports).toEqual(['react-native-web/dist/x'])
  })
})

describe('Expo: items RN reales del registry', () => {
  const root = fileURLToPath(new URL('../../registry/', import.meta.url))
  const manifestPath = join(root, 'dist/manifest.json')
  it.skipIf(!existsSync(manifestPath))('exporta todos los items react-native sin @reg/* ni react-native-web', async () => {
    const real = JSON.parse(readFileSync(manifestPath, 'utf8')) as ManifestLike
    const rn = real.items.filter((i) => i.runtime === 'react-native' && existsSync(join(root, i.dir)))
    expect(rn.length).toBeGreaterThan(0)
    const r = await exportExpoProject({
      data: { content: rn.map((i, n) => ({ type: i.id, props: { id: `n${n}`, _puzelView: i.demo ? 'demo' : 'component' } })) },
      manifest: real,
      loadSource: async (item, file) => readFileSync(join(root, item.dir, file), 'utf8'),
      loadLibSource: async (p) => (existsSync(join(root, 'lib', p)) ? readFileSync(join(root, 'lib', p), 'utf8') : null),
    })
    expect(r.omitted).toEqual([])
    for (const [p, c] of Object.entries(r.files)) if (/\.(tsx?|js)$/.test(p)) expect(c, p).not.toMatch(/['"]@reg\/|['"]react-native-web['"/]/)
    expect(r.warnings.filter((w) => w.includes('No se pudo leer'))).toEqual([])
  })
})
