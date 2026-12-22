/**
 * Importer de Magic UI (https://magicui.design, MIT). Solo componentes gratis: Magic UI Pro
 * (pro.magicui.design) no se publica en este registry y nunca se importa.
 *
 *   tsx scripts/importers/magicui.ts            # importa lo que falte
 *   tsx scripts/importers/magicui.ts --force    # reimporta todo (pisa item.json: perderás props a mano)
 *   tsx scripts/importers/magicui.ts --only marquee,globe
 *   tsx scripts/importers/magicui.ts --no-variants
 *
 * Qué importa:
 *  1. Cada `registry:ui` del índice (https://magicui.design/registry.json) como item, con su
 *     `<name>-demo` como demo.tsx.
 *  2. Cada ejemplo adicional (`registry:example` que no es el demo principal) como item
 *     "variante" independiente: su archivo es el ejemplo, que importa al componente base.
 *
 * Componentes cuyas dependencias npm no están instaladas en @puzel/registry se omiten (y se listan).
 * Después de importar se aplican los overrides de `magicui.overrides.ts` (props, preview, títulos).
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import type { Category, ItemInput } from '../../src/schema'
import { ITEMS_DIR, detectExportName, fetchJson, importRegistryItem, rewriteImports } from './shadcn-registry'
import { OVERRIDES, VARIANT_TITLES } from './magicui.overrides'

const LIB = 'magicui'
const BASE = 'https://magicui.design'
const LIB_DIR = join(ITEMS_DIR, LIB)
const REG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const require_ = createRequire(join(REG_ROOT, 'package.json'))
const LICENSE = { license: 'MIT', licenseKind: 'permissive' as const, repo: 'https://github.com/magicuidesign/magicui', author: 'Magic UI' }

type IndexItem = { name: string; type: string; title?: string; description?: string; dependencies?: string[]; registryDependencies?: string[] }
type RegFile = { path: string; content?: string }
type RegItem = IndexItem & { files?: RegFile[] }

/** nombre del componente → categorías del libro */
const CATS: Record<string, Category[]> = {
  'magic-card': ['card', 'effect'],
  android: ['media', 'mobile-screen'],
  'warp-background': ['background', 'card'],
  'line-shadow-text': ['text-animation'],
  'aurora-text': ['text-animation'],
  'morphing-text': ['text-animation'],
  'scroll-progress': ['scroll', 'feedback'],
  lens: ['effect', 'media'],
  pointer: ['cursor'],
  'smooth-cursor': ['cursor'],
  'progressive-blur': ['effect', 'scroll'],
  'neon-gradient-card': ['card', 'effect'],
  'noise-texture': ['background', 'effect'],
  meteors: ['background', 'effect'],
  'grid-pattern': ['background'],
  'hexagon-pattern': ['background'],
  'striped-pattern': ['background'],
  'interactive-grid-pattern': ['background'],
  'dot-pattern': ['background'],
  'flickering-grid': ['background'],
  'hero-video-dialog': ['hero', 'media', 'dialog'],
  'code-comparison': ['misc'],
  marquee: ['carousel', 'testimonial'],
  globe: ['3d', 'media'],
  'glyph-matrix': ['background', 'effect'],
  'glare-hover': ['effect', 'card'],
  'shimmer-button': ['button'],
  'tweet-card': ['card', 'testimonial'],
  'client-tweet-card': ['card', 'testimonial'],
  'bento-grid': ['layout', 'feature'],
  particles: ['background', 'effect'],
  'number-ticker': ['text-animation'],
  ripple: ['background', 'effect'],
  'retro-grid': ['background'],
  'animated-list': ['list', 'feedback'],
  'animated-shiny-text': ['text-animation', 'badge'],
  'animated-grid-pattern': ['background'],
  'border-beam': ['effect', 'card'],
  'animated-beam': ['effect', 'feature'],
  'text-reveal': ['text-animation', 'scroll'],
  'dia-text-reveal': ['text-animation'],
  'hyper-text': ['text-animation'],
  'animated-gradient-text': ['text-animation', 'badge'],
  'orbiting-circles': ['effect', 'feature'],
  dock: ['navigation', 'menu'],
  'word-rotate': ['text-animation'],
  'avatar-circles': ['avatar'],
  'typing-animation': ['text-animation'],
  'sparkles-text': ['text-animation'],
  'spinning-text': ['text-animation'],
  'comic-text': ['text-animation'],
  'icon-cloud': ['3d', 'icon'],
  'text-animate': ['text-animation'],
  'scroll-based-velocity': ['text-animation', 'scroll'],
  'shiny-button': ['button'],
  'shine-border': ['effect', 'card'],
  'animated-circular-progress-bar': ['loader', 'chart', 'feedback'],
  confetti: ['effect', 'button'],
  'cool-mode': ['effect', 'button'],
  'pulsating-button': ['button'],
  'ripple-button': ['button'],
  'file-tree': ['list', 'navigation'],
  'blur-fade': ['effect', 'media'],
  safari: ['media', 'layout'],
  iphone: ['media', 'mobile-screen'],
  'rainbow-button': ['button'],
  'interactive-hover-button': ['button'],
  terminal: ['misc', 'text-animation'],
  'video-text': ['text-animation', 'media'],
  'pixel-image': ['media', 'effect'],
  highlighter: ['text-animation'],
  'animated-theme-toggler': ['toggle', 'button'],
  'light-rays': ['background', 'effect'],
  'dotted-map': ['media', 'background'],
  backlight: ['effect', 'media'],
  'kinetic-text': ['text-animation'],
  'text-3d-flip': ['text-animation', '3d'],
  'floating-3d-particles': ['background', '3d'],
  'dither-field': ['background', 'effect'],
}

const BACKGROUNDS = new Set(Object.entries(CATS).filter(([, c]) => c[0] === 'background').map(([n]) => n))

function guessCats(name: string, desc = ''): Category[] {
  const s = `${name} ${desc}`.toLowerCase()
  if (/button/.test(s)) return ['button']
  if (/text|word|letter/.test(s)) return ['text-animation']
  if (/pattern|grid|background/.test(s)) return ['background']
  if (/card/.test(s)) return ['card']
  if (/cursor|pointer/.test(s)) return ['cursor']
  return ['misc']
}

const kebab = (s: string) => s.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()
const titleCase = (s: string) => s.split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ')

/** raíz del paquete npm de un specifier ("motion/react" → "motion", "@a/b/c" → "@a/b") */
const pkgRoot = (spec: string) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]!)
function installed(pkg: string): boolean {
  if (pkg === 'react' || pkg === 'react-dom') return true
  try {
    require_.resolve(`${pkg}/package.json`)
    return true
  } catch {
    return existsSync(join(REG_ROOT, 'node_modules', pkg))
  }
}

/** imports npm (no relativos, no @reg) usados por los .ts/.tsx de una carpeta */
function npmImports(dir: string): string[] {
  const out = new Set<string>()
  for (const f of readdirSync(dir).filter((f) => /\.(t|j)sx?$/.test(f))) {
    const code = readFileSync(join(dir, f), 'utf8')
    for (const m of code.matchAll(/(?:from\s+|import\s+|import\()['"]([^'"]+)['"]/g)) {
      const spec = m[1]!
      if (spec.startsWith('.') || spec.startsWith('@reg/')) continue
      out.add(pkgRoot(spec))
    }
  }
  return [...out]
}

/** imports @reg/shadcn/<x>/<x> que faltan → se importan desde shadcn (sin pisar) */
async function ensureShadcnDeps(dir: string): Promise<string[]> {
  const missing: string[] = []
  for (const f of readdirSync(dir).filter((f) => /\.(t|j)sx?$/.test(f))) {
    const code = readFileSync(join(dir, f), 'utf8')
    for (const m of code.matchAll(/['"]@reg\/shadcn\/([a-z0-9-]+)\/[a-z0-9-]+['"]/g)) {
      const n = m[1]!
      if (existsSync(join(ITEMS_DIR, 'shadcn', n, 'item.json'))) continue
      try {
        await importRegistryItem({
          library: 'shadcn',
          url: `https://ui.shadcn.com/r/styles/new-york-v4/${n}.json`,
          categories: guessCats(n),
          license: { license: 'MIT', licenseKind: 'permissive', repo: 'https://github.com/shadcn-ui/ui' },
        })
        console.log(`  + shadcn/${n} (dependencia)`)
      } catch (e) {
        missing.push(`shadcn/${n}: ${String(e)}`)
      }
    }
  }
  return missing
}

function patchItem(name: string, patch: (it: ItemInput) => void) {
  const p = join(LIB_DIR, name, 'item.json')
  const it = JSON.parse(readFileSync(p, 'utf8')) as ItemInput
  patch(it)
  writeFileSync(p, JSON.stringify(it, null, 2) + '\n')
}

const USE_THEME_SHIM = `import { useEffect as useThemeEffect, useState as useThemeState } from "react"

/** Sustituto local de \`useTheme\` (next-themes): lee y escribe la clase \`dark\` de <html>. */
function useTheme() {
  const read = () =>
    typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light"
  const [theme, setState] = useThemeState(read)
  useThemeEffect(() => {
    const mo = new MutationObserver(() => setState(read()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => mo.disconnect()
  }, [])
  const setTheme = (t: string) => document.documentElement.classList.toggle("dark", t === "dark")
  return { theme, resolvedTheme: theme, systemTheme: theme, setTheme, themes: ["light", "dark"] }
}
`

/** Correcciones de código comunes a Magic UI (Next.js → Vite, etc.) */
function fixSource(dir: string) {
  for (const f of readdirSync(dir).filter((f) => /\.(t|j)sx?$/.test(f))) {
    const p = join(dir, f)
    let code = readFileSync(p, 'utf8')
    const before = code
    // next/image → <img>
    code = code.replace(/import\s+Image\s+from\s+['"]next\/image['"];?\n?/g, '')
    if (before !== code) code = code.replace(/<Image\b/g, '<img').replace(/<\/Image>/g, '</img>')
    // next/link → <a>
    if (/from\s+['"]next\/link['"]/.test(code))
      code = code.replace(/import\s+Link\s+from\s+['"]next\/link['"];?\n?/g, '').replace(/<Link\b/g, '<a').replace(/<\/Link>/g, '</a>')
    // next-themes en demos/variantes → hook local (el preview no monta ThemeProvider; lee la clase .dark de <html>)
    code = code.replace(/import\s+\{\s*useTheme\s*\}\s+from\s+['"]next-themes['"];?\n/, USE_THEME_SHIM)
    // @radix-ui/react-icons → lucide-react (mismos nombres XxxIcon)
    code = code.replace(/(['"])@radix-ui\/react-icons\1/g, '$1lucide-react$1')
    // paquetes @radix-ui/react-* sueltos → paquete unificado radix-ui (instalado)
    code = code.replace(/import\s+\*\s+as\s+(\w+)\s+from\s+['"]@radix-ui\/react-([a-z-]+)['"]/g, (_m, alias: string, pkg: string) => `import { ${radixNs(pkg)} as ${alias} } from "radix-ui"`)
    code = code.replace(/import\s+\{\s*Slot\s*\}\s+from\s+['"]@radix-ui\/react-slot['"]/g, 'import { Slot as SlotPrimitive } from "radix-ui"\n\nconst Slot = SlotPrimitive.Root')
    // ejemplos que importan otros ejemplos: @reg/magicui/<x>-demo/<x>-demo → demo.tsx del componente
    code = code.replace(/(['"])@reg\/magicui\/([a-z0-9-]+)\/\2\1/g, (m, q: string, seg: string) => {
      if (existsSync(join(LIB_DIR, seg))) return m
      const base = seg.replace(/-demo$/, '')
      if (base !== seg && existsSync(join(LIB_DIR, base, 'demo.tsx'))) return `${q}@reg/magicui/${base}/demo${q}`
      const v = variantName(seg)
      if (v !== seg && existsSync(join(LIB_DIR, v, `${v}.tsx`))) return `${q}@reg/magicui/${v}/${v}${q}`
      return m
    })
    if (code !== before) writeFileSync(p, code)
  }
}

/** Convención: el componente principal tiene export nombrado. Si solo hay `export default X`, se agrega `export { X }`. */
function ensureNamedExport(dir: string, name: string) {
  const p = join(dir, `${name}.tsx`)
  if (!existsSync(p)) return
  const code = readFileSync(p, 'utf8')
  const m = code.match(/^export default ([A-Z]\w*)\s*;?\s*$/m)
  if (!m || new RegExp(`export\\s*(\\{[^}]*\\b${m[1]}\\b|(const|function)\\s+${m[1]}\\b)`).test(code)) return
  writeFileSync(p, code.replace(m[0], `${m[0]}\nexport { ${m[1]} }`))
  patchItem(name, (x) => {
    x.exportName = m[1]!
  })
}

/** Parches puntuales por componente (archivo → [buscar, reemplazar]). Se aplican tras importar. */
const PATCHES: Record<string, [string, string, string][]> = {
  // cobe 2.x (instalado) eliminó `onRender`: se reemplaza por un loop con globe.update()
  globe: [
    ['globe.tsx', '  onRender: () => {},\n', ''],
    [
      'globe.tsx',
      `      onRender: (state) => {
        if (!pointerInteracting.current) phiRef.current += 0.005
        state.phi = phiRef.current + rs.get()
        state.width = widthRef.current * 2
        state.height = widthRef.current * 2
      },
    })
`,
      `    })

    let raf = 0
    const tick = () => {
      if (!pointerInteracting.current) phiRef.current += 0.005
      globe.update({ phi: phiRef.current + rs.get(), width: widthRef.current * 2, height: widthRef.current * 2 })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
`,
    ],
    ['globe.tsx', '      globe.destroy()\n', '      cancelAnimationFrame(raf)\n      globe.destroy()\n'],
  ],
}

function applyPatches(dir: string, name: string) {
  for (const [file, from, to] of PATCHES[name] ?? []) {
    const p = join(dir, file)
    if (!existsSync(p)) continue
    const code = readFileSync(p, 'utf8')
    if (code.includes(from)) writeFileSync(p, code.replace(from, to))
    else console.warn(`  ! parche no aplicado en ${name}/${file}`)
  }
}

const radixNs = (pkg: string) => pkg.split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join('')
/** nombre de item para un ejemplo adicional ("android-demo-2" → "android-2") */
const variantName = (ex: string) => kebab(ex.replace(/-demo(?=-|$)/, '').replace(/-1$/, ''))

async function main() {
  const args = process.argv.slice(2)
  const force = args.includes('--force')
  const noVariants = args.includes('--no-variants')
  const onlyArg = args[args.indexOf('--only') + 1]
  const only = args.includes('--only') && onlyArg ? new Set(onlyArg.split(',')) : null

  const index = await fetchJson<{ items: IndexItem[] }>(`${BASE}/registry.json`)
  const ui = index.items.filter((i) => i.type === 'registry:ui')
  const examples = index.items.filter((i) => i.type === 'registry:example')
  console.log(`índice: ${ui.length} componentes, ${examples.length} ejemplos`)

  /** demo principal de un componente: `<name>-demo` o el primer ejemplo que lo usa */
  const demoFor = (name: string) =>
    examples.find((e) => e.name === `${name}-demo`) ?? examples.find((e) => e.registryDependencies?.includes(`@magicui/${name}`))
  const skipped: string[] = []
  const imported = new Set<string>()

  const dropIfMissingDeps = (name: string): boolean => {
    const dir = join(LIB_DIR, name)
    const miss = npmImports(dir).filter((p) => !installed(p))
    if (miss.length) {
      rmSync(dir, { recursive: true, force: true })
      skipped.push(`${name}: falta npm ${miss.join(', ')}`)
      return true
    }
    return false
  }

  // ---- 1. componentes base ----
  for (const it of ui) {
    if (only && !only.has(it.name)) continue
    const demo = demoFor(it.name)
    const isBg = BACKGROUNDS.has(it.name)
    try {
      const r = await importRegistryItem({
        library: LIB,
        url: `${BASE}/r/${it.name}.json`,
        demoUrl: demo ? `${BASE}/r/${demo.name}.json` : null,
        categories: CATS[it.name] ?? guessCats(it.name, it.description),
        sourceUrl: `${BASE}/docs/components/${it.name}`,
        license: LICENSE,
        preview: isBg ? { height: 360, layout: 'fill', theme: 'both' } : { height: 320, layout: 'centered', theme: 'both' },
        tags: ['animado'],
        force,
      })
      if (r.skipped) {
        imported.add(it.name)
        continue
      }
      const dir = join(LIB_DIR, it.name)
      fixSource(dir)
      applyPatches(dir, it.name)
      ensureNamedExport(dir, it.name)
      if (dropIfMissingDeps(it.name)) continue
      const miss = await ensureShadcnDeps(dir)
      if (miss.length) skipped.push(`${it.name}: ${miss.join('; ')}`)
      imported.add(it.name)
      // dependencias npm reales (cobe@^0.6.4 → cobe)
      patchItem(it.name, (x) => {
        x.dependencies = (x.dependencies ?? []).map((d) => d.replace(/(.)@[^/]*$/, '$1')).filter((d) => !d.startsWith('@types/'))
      })
      console.log(`+ ${LIB}/${it.name}`)
    } catch (e) {
      skipped.push(`${it.name}: ${String(e)}`)
    }
  }

  // ---- 2. variantes (ejemplos adicionales) ----
  if (!noVariants) {
    const primary = new Set(ui.map((u) => demoFor(u.name)?.name).filter(Boolean))
    for (const ex of examples) {
      if (primary.has(ex.name)) continue
      const bases = (ex.registryDependencies ?? []).filter((d) => d.startsWith('@magicui/')).map((d) => d.slice(9))
      const base = bases[0]
      if (!base) continue
      const name = variantName(ex.name)
      if (only && !only.has(name) && !only.has(base)) continue
      if (ui.some((u) => u.name === name)) continue // colisiona con un componente base
      if (!bases.filter((b) => ui.some((u) => u.name === b)).every((b) => imported.has(b) || existsSync(join(LIB_DIR, b, 'item.json')))) {
        skipped.push(`${name}: componente base ${bases.join(', ')} omitido`)
        continue
      }
      const dir = join(LIB_DIR, name)
      if (existsSync(join(dir, 'item.json')) && !force) continue
      try {
        const reg = await fetchJson<RegItem>(`${BASE}/r/${ex.name}.json`)
        const file = reg.files?.find((f) => f.content)
        if (!file?.content) throw new Error('sin contenido')
        mkdirSync(dir, { recursive: true })
        const fname = `${name}.tsx`
        writeFileSync(join(dir, fname), rewriteImports(file.content, LIB, new Set()))
        fixSource(dir)
        if (dropIfMissingDeps(name)) continue
        const miss = await ensureShadcnDeps(dir)
        if (miss.length) {
          rmSync(dir, { recursive: true, force: true })
          skipped.push(`${name}: ${miss.join('; ')}`)
          continue
        }
        const code = readFileSync(join(dir, fname), 'utf8')
        const baseItem = JSON.parse(readFileSync(join(LIB_DIR, base, 'item.json'), 'utf8')) as ItemInput
        const suffix = name.slice(base.length).replace(/^-/, '')
        const item: ItemInput = {
          name,
          title: VARIANT_TITLES[name] ?? `${baseItem.title} · ${/^\d+$/.test(suffix) ? `variante ${suffix}` : suffix.replace(/-/g, ' ')}`,
          description: reg.description ?? ex.description ?? '',
          library: LIB,
          categories: baseItem.categories,
          tags: ['animado', 'variante', base],
          platforms: ['web'],
          runtime: 'react',
          exportName: detectExportName(code, name),
          files: [fname],
          dependencies: npmImports(dir).filter((p) => p !== 'react' && p !== 'react-dom'),
          registryDependencies: [...new Set([...bases.map((b) => variantName(b)).filter((b) => existsSync(join(LIB_DIR, b, 'item.json'))).map((b) => `${LIB}/${b}`), ...[...code.matchAll(/@reg\/shadcn\/([a-z0-9-]+)\//g)].map((m) => `shadcn/${m[1]}`)])],
          props: {},
          defaultProps: {},
          preview: { ...(baseItem.preview ?? { height: 320, layout: 'centered', theme: 'both' }) } as ItemInput['preview'],
          source: { url: `${BASE}/docs/components/${base}`, ...LICENSE },
          status: 'untested',
          addedAt: new Date().toISOString().slice(0, 10),
        }
        writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
        imported.add(name)
        console.log(`+ ${LIB}/${name} (variante de ${base})`)
      } catch (e) {
        rmSync(dir, { recursive: true, force: true })
        skipped.push(`${name}: ${String(e)}`)
      }
    }
  }

  // ---- 3. overrides a mano (props, preview, títulos) ----
  for (const [name, ov] of Object.entries(OVERRIDES)) {
    if (!existsSync(join(LIB_DIR, name, 'item.json'))) continue
    patchItem(name, (x) => {
      if (ov.props) x.props = ov.props
      if (ov.defaultProps) x.defaultProps = ov.defaultProps
      if (ov.preview) x.preview = { ...(x.preview ?? {}), ...ov.preview } as ItemInput['preview']
      if (ov.title) x.title = ov.title
      if (ov.categories) x.categories = ov.categories
      if (ov.exportName) x.exportName = ov.exportName
    })
  }

  console.log(`\nlisto: ${imported.size} items · omitidos ${skipped.length}`)
  for (const s of skipped) console.log(`  - ${s}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
