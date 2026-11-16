/**
 * Importer de Kokonut UI (https://kokonutui.com, MIT, github.com/kokonut-labs/kokonutui).
 * Solo componentes gratuitos: el registry público (https://kokonutui.com/r/registry.json) no incluye
 * Kokonut Pro (kokonutui.pro, pago), que nunca se importa.
 *
 *   tsx scripts/importers/kokonut-ui.ts            # importa lo que falte
 *   tsx scripts/importers/kokonut-ui.ts --force    # reimporta (pisa item.json)
 *   tsx scripts/importers/kokonut-ui.ts --only a,b
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Category } from '../../src/schema'
import { ITEMS_DIR, fetchJson, importRegistryItem } from './shadcn-registry'
import { finalizeLibrary, guessCategories, postProcessItem, removeItem } from './more-libs-common'
import { applyOverrides } from './kokonut-ui.overrides'

const LIB = 'kokonut-ui'
const BASE = 'https://kokonutui.com'
const LICENSE = { license: 'MIT', licenseKind: 'permissive' as const, repo: 'https://github.com/kokonut-labs/kokonutui', author: 'Kokonut UI' }

type IndexItem = { name: string; type: string; title?: string; description?: string; dependencies?: string[] }

const CATS: Record<string, Category[]> = {
  'ai-prompt': ['input', 'form'],
  'ai-input-search': ['input'],
  'ai-loading': ['loader'],
  'ai-voice': ['input', 'button'],
  'ai-text-loading': ['loader', 'text-animation'],
  'action-search-bar': ['input', 'menu'],
  'apple-activity-card': ['card', 'chart'],
  'background-paths': ['background', 'hero'],
  'beams-background': ['background'],
  'shape-hero': ['hero', 'background'],
  'card-flip': ['card', '3d'],
  'card-stack': ['card'],
  'command-button': ['button'],
  'currency-transfer': ['feedback', 'card'],
  'dynamic-text': ['text-animation'],
  'file-upload': ['input'],
  'gradient-button': ['button'],
  'hold-button': ['button'],
  'liquid-glass-card': ['card', 'effect'],
  'mouse-effect-card': ['card', 'cursor'],
  'particle-button': ['button', 'effect'],
  'profile-dropdown': ['menu', 'avatar'],
  'shimmer-text': ['text-animation'],
  'slide-text-button': ['button'],
  'smooth-drawer': ['dialog'],
  'smooth-tab': ['tabs'],
  'social-button': ['button'],
  'switch-button': ['toggle', 'button'],
  'team-selector': ['input', 'avatar'],
  'toolbar': ['menu', 'navigation'],
  'v0-button': ['button'],
  'attract-button': ['button', 'effect'],
  'matrix-text': ['text-animation'],
  'scroll-text': ['text-animation', 'scroll'],
  'swoosh-text': ['text-animation'],
  'type-writer': ['text-animation'],
  'sliced-text': ['text-animation'],
}

const BACKGROUND_LIKE = /background|hero|paths|beams|shape|particles|aurora|shader|noise|gradient-mesh|wave/

async function main() {
  const args = process.argv.slice(2)
  const force = args.includes('--force')
  const onlyIdx = args.indexOf('--only')
  const only = onlyIdx >= 0 ? new Set(args[onlyIdx + 1]!.split(',')) : null

  const reg = await fetchJson<{ items: IndexItem[] }>(`${BASE}/r/registry.json`)
  const comps = reg.items.filter((i) => i.type === 'registry:component' && (!only || only.has(i.name)))
  console.log(`Kokonut UI: ${comps.length} componentes en el registry`)
  const skipped: string[] = []
  let added = 0

  const queue = [...comps]
  async function worker() {
    for (;;) {
      const it = queue.shift()
      if (!it) return
      const exists = existsSync(join(ITEMS_DIR, LIB, it.name, 'item.json'))
      if (exists && !force) continue
      const cats = CATS[it.name] ?? guessCategories(it.name, `${it.title ?? ''} ${it.description ?? ''}`)
      const fill = BACKGROUND_LIKE.test(it.name) && (cats.includes('background') || cats.includes('hero'))
      try {
        await importRegistryItem({
          library: LIB,
          url: `${BASE}/r/${it.name}.json`,
          categories: cats,
          title: it.title,
          description: it.description,
          sourceUrl: `${BASE}/docs/components/${it.name}`,
          license: LICENSE,
          preview: fill ? { height: 480, layout: 'fill', theme: 'both' } : { height: 360, layout: 'centered', theme: 'both' },
          force,
          resolveRegistryDep: (d) => (/^https?:/.test(d) ? `${LIB}/${d.split('/').pop()!.replace(/\.json$/, '')}` : d.startsWith('@kokonutui/') ? `${LIB}/${d.slice(11)}` : `shadcn/${d}`),
        })
        const r = await postProcessItem(join(ITEMS_DIR, LIB, it.name))
        if (!r.ok) {
          removeItem(LIB, it.name)
          skipped.push(`${it.name}: ${r.reason}`)
        } else added++
      } catch (e) {
        removeItem(LIB, it.name)
        skipped.push(`${it.name}: ${String(e)}`)
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker))
  finalizeLibrary(LIB, (n, why) => skipped.push(`${n}: ${why}`))
  applyOverrides()
  console.log(`+${added} importados · ${skipped.length} omitidos`)
  for (const s of skipped) console.log(`  - ${s}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
