import type { LibraryInfo, ManifestEntry, ManifestLike } from '../src/types'

type Partial2 = Partial<ManifestEntry> & Pick<ManifestEntry, 'library' | 'name' | 'exportName' | 'files'>

export function makeItem(p: Partial2): ManifestEntry {
  return {
    title: p.name,
    description: '',
    categories: ['misc'],
    tags: [],
    platforms: ['web'],
    runtime: 'react',
    dependencies: [],
    registryDependencies: [],
    props: {},
    defaultProps: {},
    preview: { height: 320, layout: 'centered', theme: 'both' },
    source: { url: `https://example.com/r/${p.name}.json`, license: 'MIT', licenseKind: 'permissive' },
    status: 'ok',
    ...p,
    id: `${p.library}/${p.name}`,
    dir: `items/${p.library}/${p.name}`,
  } as ManifestEntry
}

const lib = (library: string, licenseKind: LibraryInfo['licenseKind'] = 'permissive', license = 'MIT'): LibraryInfo => ({
  library,
  title: library.toUpperCase(),
  url: `https://${library}.example.com`,
  license,
  licenseKind,
})

export const manifest: ManifestLike = {
  libraries: [lib('acme'), lib('other'), lib('pro', 'restricted', 'MIT+Commons-Clause')],
  items: [
    makeItem({
      library: 'acme',
      name: 'button',
      exportName: 'Button',
      files: ['button.tsx'],
      dependencies: ['class-variance-authority'],
      props: {
        children: { type: 'slot', label: 'Contenido' },
        variant: { type: 'select', options: ['default', 'outline'], default: 'default' },
        disabled: { type: 'boolean', default: false },
      },
    }),
    makeItem({ library: 'acme', name: 'card', exportName: 'Card', files: ['card.tsx'], demo: 'demo.tsx' }),
    makeItem({
      library: 'other',
      name: 'button',
      exportName: 'Button',
      files: ['button.tsx'],
      tailwindCss: 'theme.css',
      registryDependencies: ['other/spark'],
      props: { label: { type: 'text', default: 'Hola' }, glow: { type: 'color' }, icon: { type: 'slot' } },
    }),
    makeItem({ library: 'other', name: 'spark', exportName: 'Spark', files: ['spark.tsx', 'helpers.ts'], dependencies: ['motion'] }),
    makeItem({
      library: 'pro',
      name: 'fancy',
      exportName: 'default',
      files: ['fancy.tsx'],
      css: 'styles.css',
      runtime: 'html-css',
      props: { title: { type: 'text', default: 'Fancy "quoted" & co' } },
      source: { url: 'https://pro.example.com/fancy', license: 'MIT+Commons-Clause', licenseKind: 'restricted' },
    }),
  ],
}

export const sources: Record<string, string> = {
  'acme/button/button.tsx': `import { cva } from "class-variance-authority"\nimport { cn } from "@reg/lib/utils"\nexport function Button(props: any) { return <button className={cn(cva("x")())} {...props} /> }\n`,
  'acme/card/card.tsx': `import { cn } from "@reg/lib/utils"\nexport function Card(props: any) { return <div className={cn("card")} {...props} /> }\n`,
  'acme/card/demo.tsx': `import { Card } from "@reg/acme/card/card"\nimport { Button } from "@reg/acme/button/button"\nexport default function CardDemo() { return <Card><Button>Ok</Button></Card> }\n`,
  'other/button/button.tsx': `import { Spark } from "@reg/other/spark/spark"\nexport function Button({ label }: { label: string }) { return <button><Spark />{label}</button> }\n`,
  'other/button/theme.css': `@theme inline { --animate-glow: glow 1s infinite; }\n@keyframes glow { to { opacity: .5 } }\n`,
  'other/spark/spark.tsx': `import { motion } from "motion/react"\nimport { helper } from "./helpers"\nexport function Spark() { return <motion.span>{helper()}</motion.span> }\n`,
  'other/spark/helpers.ts': `export const helper = () => "*"\n`,
  'pro/fancy/fancy.tsx': `export default function Fancy({ title }: { title: string }) { return <div className="fancy">{title}</div> }\n`,
  'pro/fancy/styles.css': `.fancy { color: hotpink; }\n`,
}

export const loadSource = async (item: ManifestEntry, file: string) => {
  const s = sources[`${item.id}/${file}`]
  if (s === undefined) throw new Error(`sin fuente ${item.id}/${file}`)
  return s
}

export const THEME = `@custom-variant dark (&:is(.dark *));\n:root { --background: white; }\n.dark { --background: black; }\n`
