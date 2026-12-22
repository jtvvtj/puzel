/**
 * Registries extra del directorio de shadcn (https://ui.shadcn.com/r/registries.json) que no
 * estaban en shadcn-directory.ts. Usa el mismo LibImporter.
 *
 *   tsx scripts/importers/shadcn-directory-extra.ts --lib wigggle-ui [--lib evilcharts ...] [--force] [--only a,b]
 *   tsx scripts/importers/shadcn-directory-extra.ts --all
 *
 * Licencias verificadas leyendo el LICENSE del repo en GitHub (2026-11-14):
 *  - wigggle-ui      github.com/wigggle-ui/ui                 MIT (c) 2025 wigggle-ui
 *  - evilcharts      github.com/legions-developer/evilcharts  MIT (c) 2026 Gurbinder
 *  - retroui         github.com/Logging-Studio/RetroUI        MIT (c) 2024 Arif Hossain
 *  - boldkit         github.com/ANIBIT14/boldkit              MIT (c) 2025 BoldKit
 *  - systaliko-ui    github.com/YoucefBnm/Systaliko-UI        MIT (c) 2025 Youcef Benmessabih
 *  - dashboardblocks github.com/LGLabGreg/dashboardblocks     MIT (c) 2025 dashboardblocks
 *  - watermelon      github.com/WatermelonCorp/watermelon-platform MIT (c) 2026 Watermelon Platform Contributors
 *  - uiable          github.com/codedthemes/uiable            MIT (c) 2026 CodedThemes
 *  - cnippet         github.com/cnippet-dev/ui-cnippet        MIT (c) 2025 Deepak Negi
 *
 * Descartados: efferd (el repo MIT es la versión "legacy"; efferd.com actual no tiene licencia
 * verificable), billingsdk (GPL-3.0), shadcn-studio (licencia NOASSERTION, mezcla Pro),
 * skiper-ui (contenido de pago), neobrutalism.dev (registry caído).
 *
 * No escribe en items/shadcn: si falta una base shadcn, el item se descarta (PUZEL_NO_SHADCN_WRITE).
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ITEMS_DIR, fetchJson } from './shadcn-registry'
import { LibImporter, type DirLib } from './shadcn-directory'

process.env.PUZEL_NO_SHADCN_WRITE = '1'

type RIndex = { items: { name: string; type: string; files?: { path: string; content?: string }[] }[] }
type ExtraLib = DirLib & {
  licenseRepo: string
  /** ajusta el índice antes de importar (p. ej. utilidades publicadas como registry:item → registry:lib) */
  patchIndex?: (idx: RIndex) => RIndex
}

/** Sustituto local de `@/components/docs/animation-config` (controles de la doc de Systaliko UI usados por sus demos). */
const SYSTALIKO_ANIMATION_CONFIG = `"use client"
import * as React from "react"
import type { AnimationVariantsT } from "@/components/systaliko-ui/utils/animation-variants"
import type { StaggerDirection } from "@/components/systaliko-ui/utils/set-stagger-direction"

type Ctx = {
  animation: AnimationVariantsT
  staggerDirection: StaggerDirection
  staggerValue: number
  setAnimation: (a: AnimationVariantsT) => void
  setStaggerDirection: (d: StaggerDirection) => void
  setStaggerValue: (v: number) => void
}
const AnimationCtx = React.createContext<Ctx | null>(null)
const ANIMATIONS: AnimationVariantsT[] = ["left", "right", "top", "bottom", "z", "blur", "opacity", "rotateX", "rotateY", "rotateZ"]
const DIRECTIONS: StaggerDirection[] = ["first", "center", "last", "random"]
const DIRECTION_LABEL: Record<StaggerDirection, string> = { first: "Desde el inicio", center: "Desde el centro", last: "Desde el final", random: "Aleatorio" }

export function AnimationConfig({ children }: { children: React.ReactNode }) {
  const [animation, setAnimation] = React.useState<AnimationVariantsT>("left")
  const [staggerDirection, setStaggerDirection] = React.useState<StaggerDirection>("first")
  const [staggerValue, setStaggerValue] = React.useState(0.05)
  return (
    <AnimationCtx.Provider value={{ animation, staggerDirection, staggerValue, setAnimation, setStaggerDirection, setStaggerValue }}>
      {children}
    </AnimationCtx.Provider>
  )
}

export function useSetAnimationConfig(): Ctx {
  const ctx = React.useContext(AnimationCtx)
  if (!ctx) throw new Error("useSetAnimationConfig debe usarse dentro de <AnimationConfig>")
  return ctx
}

const selectCls = "h-8 rounded-md border border-border bg-background px-2 text-sm text-foreground"

export function AnimationSelector() {
  const { animation, setAnimation } = useSetAnimationConfig()
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Animación
      <select className={selectCls} value={animation} onChange={(e) => setAnimation(e.target.value as AnimationVariantsT)}>
        {ANIMATIONS.map((a) => (
          <option key={a} value={a}>{a}</option>
        ))}
      </select>
    </label>
  )
}

export function StaggerSelector() {
  const { staggerDirection, setStaggerDirection } = useSetAnimationConfig()
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Escalonado
      <select className={selectCls} value={staggerDirection} onChange={(e) => setStaggerDirection(e.target.value as StaggerDirection)}>
        {DIRECTIONS.map((d) => (
          <option key={d} value={d}>{DIRECTION_LABEL[d]}</option>
        ))}
      </select>
    </label>
  )
}

export function StaggerInput() {
  const { staggerValue, setStaggerValue } = useSetAnimationConfig()
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Retardo
      <input className={selectCls + " w-20"} type="number" min={0} max={1} step={0.01} value={staggerValue} onChange={(e) => setStaggerValue(Number(e.target.value) || 0)} />
    </label>
  )
}
`

export const EXTRA_LIBS: ExtraLib[] = [
  {
    slug: 'wigggle-ui',
    title: 'Wigggle UI',
    homepage: 'https://wigggle-ui.vercel.app',
    repo: 'https://github.com/wigggle-ui/ui',
    licenseRepo: 'wigggle-ui/ui',
    license: 'MIT',
    author: 'wigggle-ui',
    index: 'https://wigggle-ui.vercel.app/r/registry.json',
    item: (n) => `https://wigggle-ui.vercel.app/r/${n}.json`,
    page: () => 'https://wigggle-ui.vercel.app',
    primary: (it) => it.type === 'registry:component' || it.name === 'widget' || it.name === 'icons',
    ownUi: 'all',
    categoryHint: () => 'card widget',
    preview: () => ({ height: 360, layout: 'centered', theme: 'both' }),
  },
  {
    slug: 'evilcharts',
    title: 'EvilCharts',
    homepage: 'https://evilcharts.com',
    repo: 'https://github.com/legions-developer/evilcharts',
    licenseRepo: 'legions-developer/evilcharts',
    license: 'MIT',
    author: 'Gurbinder',
    notes: 'Solo los charts basados en recharts; los de echarts se omiten (paquete no instalado).',
    index: 'https://evilcharts.com/r/registry.json',
    item: (n) => `https://evilcharts.com/r/${n}.json`,
    page: () => 'https://evilcharts.com',
    primary: (it) => it.type === 'registry:component' || it.type === 'registry:block',
    ownUi: 'all',
    categoryHint: () => 'chart data',
    preview: () => ({ height: 420, layout: 'padded', theme: 'both' }),
  },
  {
    slug: 'retroui',
    title: 'RetroUI',
    homepage: 'https://retroui.dev',
    repo: 'https://github.com/Logging-Studio/RetroUI',
    licenseRepo: 'Logging-Studio/RetroUI',
    license: 'MIT',
    author: 'Arif Hossain',
    notes: 'Componentes estilo neobrutalista sobre Base UI.',
    index: 'https://retroui.dev/r/registry.json',
    item: (n) => `https://retroui.dev/r/${n}.json`,
    page: (n) => `https://retroui.dev/docs/components/${n}`,
    primary: (it) => it.type === 'registry:ui',
    ownUi: 'all',
  },
  {
    slug: 'boldkit',
    title: 'BoldKit',
    homepage: 'https://boldkit.dev',
    repo: 'https://github.com/ANIBIT14/boldkit',
    licenseRepo: 'ANIBIT14/boldkit',
    license: 'MIT',
    author: 'BoldKit',
    notes: 'Librería neubrutalista (bordes gruesos, sombras duras).',
    index: 'https://boldkit.dev/r/registry.json',
    item: (n) => `https://boldkit.dev/r/${n}.json`,
    page: (n) => `https://boldkit.dev/components/${n}`,
    primary: (it) => it.type === 'registry:ui' || it.type === 'registry:component',
    ownUi: 'all',
    // un console.warn con "from ' +" confunde al detector de imports
    rewriteSource: (code) => code.replace(/ from ' \+ /g, " from: ' + "),
  },
  {
    slug: 'systaliko-ui',
    title: 'Systaliko UI',
    homepage: 'https://systaliko-ui.vercel.app',
    repo: 'https://github.com/YoucefBnm/Systaliko-UI',
    licenseRepo: 'YoucefBnm/Systaliko-UI',
    license: 'MIT',
    author: 'Youcef Benmessabih',
    index: 'https://systaliko-ui.vercel.app/r/registry.json',
    item: (n) => `https://systaliko-ui.vercel.app/r/${n}.json`,
    page: () => 'https://systaliko-ui.vercel.app',
    primary: (it) => /registry:(ui|component|block)/.test(it.type),
    ownUi: 'all',
    // las utilidades (registry/utils/*) se publican como registry:item: tratarlas como lib para copiarlas al item
    // los demos `<x>-demo` se publican como registry:block: si existe el componente `<x>`, pasan a ser su demo.tsx
    patchIndex: (idx) => ({
      ...idx,
      items: [
        ...idx.items.map((it) => {
          if (it.type === 'registry:item' && it.files?.some((f) => /\/utils\//.test(f.path))) return { ...it, type: 'registry:lib' }
          const base = it.name.replace(/-demo$/, '')
          if (base !== it.name && idx.items.some((o) => o.name === base && /registry:(ui|component|block)/.test(o.type))) return { ...it, type: 'registry:example' }
          return it
        }),
        { name: 'animation-config', type: 'registry:lib', files: [{ path: 'registry/utils/animation-config/index.tsx', content: SYSTALIKO_ANIMATION_CONFIG }] },
      ],
    }),
    rewriteSource: (code) => code.replace(/(['"])@\/components\/docs\/animation-config\1/g, '$1@/components/systaliko-ui/utils/animation-config$1'),
  },
  {
    slug: 'dashboardblocks',
    title: 'Dashboard Blocks',
    homepage: 'https://www.dashboardblocks.com',
    repo: 'https://github.com/LGLabGreg/dashboardblocks',
    licenseRepo: 'LGLabGreg/dashboardblocks',
    license: 'MIT',
    author: 'LGLabGreg',
    index: 'https://www.dashboardblocks.com/r/registry.json',
    item: (n) => `https://www.dashboardblocks.com/r/radix-nova/${n}.json`,
    page: () => 'https://www.dashboardblocks.com',
    primary: (it) => it.type === 'registry:component' || it.type === 'registry:block',
    categoryHint: () => 'dashboard chart',
    preview: () => ({ height: 460, layout: 'padded', theme: 'both' }),
  },
  {
    slug: 'watermelon',
    title: 'Watermelon UI',
    homepage: 'https://ui.watermelon.sh',
    repo: 'https://github.com/WatermelonCorp/watermelon-platform',
    licenseRepo: 'WatermelonCorp/watermelon-platform',
    license: 'MIT',
    author: 'Watermelon Platform Contributors',
    notes: 'Se importa la variante Radix/motion; las variantes "-base" duplicadas se omiten. Items con react-icons/hugeicons/tabler se descartan (paquetes no instalados).',
    index: 'https://registry.watermelon.sh/r/registry.json',
    item: (n) => `https://registry.watermelon.sh/r/${n}.json`,
    page: () => 'https://ui.watermelon.sh',
    primary: (it) => /registry:(ui|component|block)/.test(it.type),
    ownUi: 'all',
    skip: (n) => /-base$/.test(n),
  },
  {
    slug: 'uiable',
    title: 'Uiable',
    homepage: 'https://uiable.com',
    repo: 'https://github.com/codedthemes/uiable',
    licenseRepo: 'codedthemes/uiable',
    license: 'MIT',
    author: 'CodedThemes',
    notes: 'Solo los bloques (secciones de página); las ~800 variantes de UI se omiten para no duplicar shadcn.',
    index: 'https://uiable.com/r/registry.json',
    item: (n) => `https://uiable.com/r/${n}.json`,
    page: () => 'https://uiable.com',
    primary: (it) => it.type === 'registry:block',
    rename: (n) => n.replace(/^block-/, ''),
    preview: () => ({ height: 640, layout: 'fill', theme: 'both' }),
  },
  {
    slug: 'cnippet',
    title: 'Cnippet UI',
    homepage: 'https://ui.cnippet.dev',
    repo: 'https://github.com/cnippet-dev/ui-cnippet',
    licenseRepo: 'cnippet-dev/ui-cnippet',
    license: 'MIT',
    author: 'Deepak Negi',
    notes: 'Solo los componentes UI (Base UI); los ~1.270 bloques se omiten por volumen.',
    index: 'https://ui.cnippet.dev/r/registry.json',
    item: (n) => `https://ui.cnippet.dev/r/${n}.json`,
    page: (n) => `https://ui.cnippet.dev/docs/components/${n}`,
    primary: (it) => it.type === 'registry:ui',
    ownUi: 'all',
  },
]

async function fetchLicense(repo: string): Promise<string> {
  const r = await fetch(`https://api.github.com/repos/${repo}/license`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'puzel-importer' } })
  if (!r.ok) throw new Error(`LICENSE de ${repo}: HTTP ${r.status}`)
  const j = (await r.json()) as { content: string; license?: { spdx_id?: string } }
  const text = Buffer.from(j.content, 'base64').toString('utf8')
  if (!/MIT License|Permission is hereby granted|Apache License/.test(text)) throw new Error(`LICENSE de ${repo} no es permisiva reconocible`)
  return text
}

// ---- CLI ----
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2)
  const all = (k: string) => argv.flatMap((a, i) => (a === k && argv[i + 1] ? [argv[i + 1]!] : []))
  const want = argv.includes('--all') ? EXTRA_LIBS.map((l) => l.slug) : all('--lib')
  const only = all('--only').flatMap((s) => s.split(','))
  if (!want.length) {
    console.error(`uso: tsx shadcn-directory-extra.ts --lib <${EXTRA_LIBS.map((l) => l.slug).join('|')}> [--force] [--only a,b] | --all`)
    process.exit(1)
  }
  for (const slug of want) {
    const cfg = EXTRA_LIBS.find((l) => l.slug === slug)
    if (!cfg) {
      console.error(`librería desconocida: ${slug}`)
      continue
    }
    const libDir = join(ITEMS_DIR, slug)
    mkdirSync(libDir, { recursive: true })
    if (!existsSync(join(libDir, 'LICENSE'))) writeFileSync(join(libDir, 'LICENSE'), await fetchLicense(cfg.licenseRepo))
    if (!existsSync(join(libDir, 'library.json')))
      writeFileSync(
        join(libDir, 'library.json'),
        JSON.stringify({ library: slug, title: cfg.title, url: cfg.homepage, repo: cfg.repo, license: cfg.license, licenseKind: 'permissive', ...(cfg.notes ? { notes: cfg.notes } : {}) }, null, 2) + '\n',
      )
    if (cfg.patchIndex) {
      const idx = cfg.patchIndex(await fetchJson<RIndex>(cfg.index))
      cfg.index = `data:application/json;base64,${Buffer.from(JSON.stringify(idx)).toString('base64')}`
    }
    await new LibImporter(cfg).run({ force: argv.includes('--force'), only: only.length ? only : undefined })
  }
}
