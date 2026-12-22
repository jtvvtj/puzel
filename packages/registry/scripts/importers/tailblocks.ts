/**
 * Importer de Tailblocks (github.com/mertJF/tailblocks, MIT) — bloques React + Tailwind v1.
 *
 * Sin clonar: árbol vía `gh api` + cada `src/blocks/<grupo>/<light|dark>/<x>.js` por raw.
 * El JSX original se pasa a HTML (className → class, `${props.theme}` → indigo, atributos
 * camelCase de SVG → kebab-case, `{2}` → "2") y luego por `@puzel/html2jsx`, que genera el TSX
 * tipado con props de texto. Las clases de Tailwind v1 se portan a v4
 * (`upgradeTailwindClasses`: bg-opacity-* → /N, flex-shrink-0 → shrink-0, rounded → rounded-sm,
 * borde gris por defecto…). Los mapas embebidos (iframe de Google Maps) se sustituyen por un
 * bloque neutro para no cargar contenido externo.
 *
 * Uso: tsx scripts/importers/tailblocks.ts [--dry] [--force]
 */
import { buildHtmlItem, type HtmlItemBuild } from '@puzel/html2jsx'
import {
  assertDisk,
  fetchText,
  fixAriaNumbers,
  ghTree,
  makeTypechecker,
  pool,
  spanishDemo,
  textBindings,
  typecheckBuilds,
  upgradeTailwindClasses,
  writeBuilds,
  writeLibraryFiles,
} from './html-tw-common'

const LIB = 'tailblocks'
const REPO = 'mertJF/tailblocks'
const RAW = `https://raw.githubusercontent.com/${REPO}/master/`
const THEME_COLOR = 'indigo'

const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const FORCE = args.includes('--force')

const GROUPS: Record<string, [string, string[]]> = {
  blog: ['Blog', ['card', 'list']],
  contact: ['Contacto', ['form']],
  content: ['Contenido', ['feature', 'layout']],
  cta: ['CTA', ['cta']],
  ecommerce: ['E-commerce', ['card']],
  feature: ['Características', ['feature']],
  footer: ['Footer', ['footer']],
  gallery: ['Galería', ['media']],
  header: ['Header', ['navigation']],
  hero: ['Hero', ['hero']],
  pricing: ['Precios', ['pricing']],
  statistic: ['Estadísticas', ['feature']],
  step: ['Pasos', ['feature', 'list']],
  team: ['Equipo', ['feature']],
  testimonial: ['Testimonios', ['testimonial']],
}

/** JSX de Tailblocks → HTML equivalente. Devuelve null si queda alguna expresión sin resolver. */
function jsxToHtml(src: string): { html?: string; why?: string } {
  const start = src.indexOf('return (')
  // Final del return: último `)` (con o sin `;`) que cierra la función antes de `}`.
  let end = -1
  for (const m of src.matchAll(/\)\s*;?\s*\n\s*\}/g)) end = m.index
  if (end < 0) end = src.lastIndexOf(');')
  if (start < 0 || end < start) return { why: 'sin return' }
  let jsx = src.slice(start + 'return ('.length, end).trim()
  jsx = jsx
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\{"\s*"\}/g, ' ')
    .replace(/\{`([^`]*)`\}/g, (_, t: string) => JSON.stringify(t))
    .replace(/\$\{\s*(props\.)?theme\s*\}/g, THEME_COLOR)
    .replace(/\s(className)=/g, ' class=')
    .replace(/\shtmlFor=/g, ' for=')
    .replace(/\s(stroke|fill|clip|stop|font|text)([A-Z][a-zA-Z]*)=/g, (_, a: string, b: string) => ` ${a}-${b.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()).replace(/^-/, '')}=`)
    .replace(/\s([a-zA-Z-]+)=\{(\d+(?:\.\d+)?)\}/g, ' $1="$2"')
  // Mapas embebidos → bloque neutro.
  jsx = jsx.replace(/<iframe[\s\S]*?(\/>|<\/iframe>)/g, '<div class="h-full w-full bg-gray-300/60"></div>')
  if (/\$\{|\{[^}]*\}/.test(jsx.replace(/"[^"]*"/g, '""'))) return { why: 'expresión JSX' }
  return { html: jsx }
}

async function main() {
  assertDisk()
  await writeLibraryFiles(
    {
      library: LIB,
      title: 'Tailblocks',
      url: 'https://tailblocks.cc',
      repo: 'https://github.com/mertJF/tailblocks',
      license: 'MIT',
      licenseKind: 'permissive',
      notes:
        'Bloques de página de Tailblocks (versiones clara y oscura) portados de Tailwind v1 a v4 y convertidos con @puzel/html2jsx. Color de acento fijo: indigo.',
    },
    RAW + 'LICENSE',
    /MIT License[\s\S]*Mert Cukuren/,
    DRY,
  )

  console.log('Listando el árbol de mertJF/tailblocks…')
  const files = ghTree(REPO, 'master')
    .filter((p) => /^src\/blocks\/[^/]+\/(light|dark)\/[a-z]\.js$/.test(p))
    .sort()
  const today = new Date().toISOString().slice(0, 10)
  const rejects: Record<string, number> = {}
  const bump = (w: string) => (rejects[w] = (rejects[w] ?? 0) + 1)
  const builds: HtmlItemBuild[] = []

  const srcs = await pool(files, 8, (p) => fetchText(RAW + p))
  files.forEach((path, k) => {
    const src = srcs[k]
    if (!src) return bump('descarga')
    const [, group, mode, letter] = /^src\/blocks\/([^/]+)\/(light|dark)\/([a-z])\.js$/.exec(path)!
    const meta = GROUPS[group!]
    if (!meta) {
      console.warn(`⚠ grupo sin mapear: ${group}`)
      return bump('grupo')
    }
    const [label, categories] = meta
    const dark = mode === 'dark'
    const conv = jsxToHtml(src)
    if (!conv.html) {
      if (process.env.PUZEL_DEBUG || process.env.TGH_DEBUG) console.warn(path, conv.why)
      return bump(conv.why!)
    }
    const html = upgradeTailwindClasses(conv.html, { container: true, defaultBorder: dark ? 'border-gray-800' : 'border-gray-200' })
    const name = `${group}-${letter}${dark ? '-dark' : ''}`
    const variant = letter!.toUpperCase()
    try {
      const build = buildHtmlItem({
        library: LIB,
        name,
        title: `${label} ${variant}${dark ? ' (oscuro)' : ''}`,
        description: `Bloque «${label}» ${variant} de Tailblocks, versión ${dark ? 'oscura' : 'clara'}, portado a Tailwind v4.`,
        categories,
        tags: ['tailblocks', 'tailwind', group!, dark ? 'oscuro' : 'claro'],
        html,
        fileName: `${name}.tsx`,
        runtime: 'react',
        props: textBindings(html),
        demo: true,
        source: {
          url: 'https://tailblocks.cc',
          repo: 'https://github.com/mertJF/tailblocks',
          license: 'MIT',
          licenseKind: 'permissive',
          author: 'Mert Cukuren',
        },
        preview: { height: 600, layout: 'fill', theme: dark ? 'dark' : 'light', ...(dark ? { background: '#111827' } : {}) },
        addedAt: today,
      })
      if (build.warnings.some((w) => /manejador|peligrosa|<script>|<link>/.test(w))) return bump('aviso html2jsx')
      builds.push(spanishDemo(fixAriaNumbers(build)))
    } catch (e) {
      bump('conversión')
      if (process.env.PUZEL_DEBUG || process.env.TGH_DEBUG) console.warn(name, (e as Error).message)
    }
  })

  const tcRejected: string[] = []
  const ok = typecheckBuilds(builds, makeTypechecker(), tcRejected)
  if (tcRejected.length) rejects['typecheck'] = tcRejected.length
  const { written, skipped } = writeBuilds(ok, { force: FORCE, dry: DRY })
  console.log(`Tailblocks: ${ok.length} válidos · escritos ${written} · ya existían ${skipped}`)
  console.log('Rechazos:', JSON.stringify(rejects), tcRejected.length ? `typecheck: ${tcRejected.join(', ')}` : '')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
