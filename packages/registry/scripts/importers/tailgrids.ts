/**
 * Importer de TailGrids free (github.com/TailGrids/tailgrids, MIT) — rama `legacy`
 * (bloques HTML + Tailwind v4 + Alpine.js). La rama `main` actual es una librería React que
 * depende de react-aria-components / @internationalized/date (no instalados): no se importa.
 *
 * - Sin clonar: árbol vía `gh api`, cada `.html` por raw, en memoria.
 * - Tokens del plugin de TailGrids (`bg-primary`, `text-body-color`, `shadow-1`, `dark-2`…) se
 *   reescriben a valores arbitrarios (`bg-[#3758F9]`) para no chocar con tokens globales de
 *   otras librerías (shadcn usa `primary`, etc.).
 * - Alpine (`x-data`, `@click`, `x-show`, `:class`, `@click.outside`) se renombra a `data-x-*`
 *   y lo ejecuta `AlpineScope` (items/tailgrids/alpine-scope), un intérprete mínimo sin eval.
 *   Bloques con `<script>` propio, x-model, x-text, x-for/x-if o x-data con funciones se saltan.
 * - CSS propio de TailGrids (switches/checkbox con `input:checked ~ .dot`) va a `styles.css` aislado.
 *
 * Uso: tsx scripts/importers/tailgrids.ts [--dry] [--force]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { buildHtmlItem, type HtmlItemBuild } from '@puzel/html2jsx'
import { writeRegistryItem } from '@puzel/html2jsx/node'
import { REG_ROOT, fetchText, kebab, listTree, makeTypechecker, mapColorTokens, pool, replaceWrapper } from './html-kits-common'

const LIB = 'tailgrids'
const LIB_DIR = join(REG_ROOT, 'items', LIB)
const REPO = 'TailGrids/tailgrids'
const REF = 'legacy'
const RAW = `https://raw.githubusercontent.com/${REPO}/${REF}/`
const SCOPE_IMPORT = 'import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"'
const SCOPE_FILE = join(LIB_DIR, 'alpine-scope', 'alpine-scope.tsx')

const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const FORCE = args.includes('--force')

// ── tokens del plugin.js de TailGrids (rama legacy) ──
const COLORS: Record<string, string> = {
  primary: '#3758F9',
  secondary: '#13C296',
  stroke: '#DFE4EA',
  dark: '#111928',
  'dark-2': '#1F2A37',
  'dark-3': '#374151',
  'dark-4': '#4B5563',
  'dark-5': '#6B7280',
  'dark-6': '#9CA3AF',
  'dark-7': '#D1D5DB',
  'dark-8': '#E5E7EB',
  'dark-700': '#090e34b3',
  black: '#212B36',
  gray: '#F9FAFB',
  'gray-1': '#F9FAFB',
  'gray-2': '#F3F4F6',
  'gray-3': '#E5E7EB',
  'gray-4': '#DEE2E6',
  'gray-5': '#CED4DA',
  'gray-6': '#CED4DA',
  'gray-7': '#CED4DA',
  'body-color': '#637381',
  'secondary-color': '#8899A8',
  light: '#efefef',
  'form-stroke': '#E0E0E0',
  'tg-bg': '#f7f8fa',
}
const SHADES: Record<string, Record<string, string>> = {
  orange: { '': '#F27430', dark: '#E1580E', light: '#F59460', 'light-2': '#F8B490', 'light-3': '#FBD5C0', 'light-4': '#FDE5D8', 'light-5': '#FFF0E9' },
  red: { '': '#F23030', dark: '#E10E0E', light: '#F56060', 'light-2': '#F89090', 'light-3': '#FBC0C0', 'light-4': '#FDD8D8', 'light-5': '#FEEBEB', 'light-6': '#FEF3F3' },
  pink: { '': '#D345F8', dark: '#C814F6', light: '#DF76FA', 'light-2': '#EAA7FC', 'light-3': '#F6D8FE', 'light-4': '#FCF1FE' },
  purple: { '': '#8646F4', dark: '#6D28D9', 'dark-2': '#5B21B6', light: '#A78BFA', 'light-2': '#C4B5FD', 'light-3': '#DDD6FE', 'light-4': '#EDE9FE', 'light-5': '#F5F3FF' },
  yellow: { '': '#FBBF24', dark: '#F59E0B', 'dark-2': '#D97706', light: '#FCD34D', 'light-2': '#FDE68A', 'light-3': '#FEF3C7', 'light-4': '#FFFBEB' },
  blue: { '': '#2D68F8', dark: '#1C3FB7', light: '#5475E5', 'light-2': '#8099EC', 'light-3': '#ADBCF2', 'light-4': '#C3CEF6', 'light-5': '#E1E8FF' },
  cyan: { '': '#01A9DB', dark: '#0B76B7', light: '#18BFFF', 'light-2': '#77D1F3', 'light-3': '#D0F0FD' },
  teal: { '': '#02AAA4', dark: '#06A09B', light: '#20D9D2', 'light-2': '#72DDC3', 'light-3': '#C2F5E9' },
  green: { '': '#22AD5C', dark: '#1A8245', light: '#2CD673', 'light-2': '#57DE8F', 'light-3': '#82E6AC', 'light-4': '#ACEFC8', 'light-5': '#C2F3D6', 'light-6': '#DAF8E6' },
}
for (const [c, shades] of Object.entries(SHADES)) for (const [k, v] of Object.entries(shades)) COLORS[k ? `${c}-${k}` : c] = v
// warning/danger/success/info = escalas estándar de Tailwind
for (const [alias, base] of Object.entries({ warning: 'yellow', danger: 'red', success: 'green', info: 'teal' }))
  for (const n of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) COLORS[`${alias}-${n}`] = `var(--color-${base}-${n})`

const SHADOWS: Record<string, string> = {
  '1': '0px 1px 3px 0px rgba(166,175,195,0.40)',
  '2': '0px 5px 12px 0px rgba(0,0,0,0.10)',
  '3': '0px 4px 12px 0px rgba(13,10,44,0.06)',
  '4': '0px 10px 30px 0px rgba(85,106,235,0.12),0px 4px 10px 0px rgba(85,106,235,0.04),0px -18px 38px 0px rgba(85,106,235,0.04)',
  '5': '0px 13px 40px 0px rgba(13,10,44,0.12),0px -8px 18px 0px rgba(13,10,44,0.04)',
  '6': '0px 12px 34px 0px rgba(13,10,44,0.08),0px 34px 26px 0px rgba(13,10,44,0.05)',
  two: '0px 1px 4px rgba(0,0,0,0.12)',
  three: '0px 1px 5px rgba(0,0,0,0.14)',
  four: '0px 4px 10px rgba(0,0,0,0.12)',
  'chat-box': '0px 1px 8px rgba(0,0,0,0.1)',
  'profile-5': '0px 1px 3px rgba(0,0,0,0.08)',
  input: '0px 7px 20px rgba(0,0,0,0.03)',
  pricing: '0px 39px 23px -27px rgba(0,0,0,0.04)',
  'switch-1': '0px 0px 5px rgba(0,0,0,0.15)',
  testimonial: '0px 2px 20px 0px rgba(0,0,0,0.08)',
  'testimonial-4': '0px 60px 120px -20px #EBEFFD',
  'testimonial-5': '0px 10px 39px rgba(92,115,160,0.08)',
  'testimonial-6': '0px 10px 20px 0px rgba(92,115,160,0.07)',
  'contact-3': '0px 4px 28px rgba(0,0,0,0.08)',
  'contact-6': '0px 2px 4px rgba(0,0,0,0.05)',
  card: '0px 1px 3px rgba(0,0,0,0.12)',
  'card-2': '0px 1px 10px -2px rgba(0,0,0,0.15)',
  'box-dark': '0px 10px 15px 0px rgba(5,13,29,0.18)',
  btn: '0px 5px 18px 0px rgba(0,0,0,0.08)',
  'btn-2': '0px 39px 23px -27px rgba(0,0,0,0.10)',
  'btn-3': '0px 8px 15px 0px rgba(72,72,138,0.08)',
  portfolio: '0px 4px 30px 0px rgba(0,0,0,0.08)',
  'pricing-2': '0px 0px 40px 0px rgba(0,0,0,0.08)',
  'pricing-3': '0px 6px 45px 0px rgba(0,0,0,0.10)',
  'pricing-4': '0px 1px 4px 0px rgba(0,0,0,0.12)',
  'pricing-5': '0px 10px 25px 0px rgba(0,0,0,0.08)',
  'pricing-6': '0px 0px 20px 0px rgba(0,0,0,0.10)',
  'pricing-7': '0px 0px 25px 0px rgba(0,0,0,0.10)',
  feature: '0px 8px 40px 0px rgba(0,0,0,0.05)',
  team: '0px 15px 40px 0px rgba(0,0,0,0.07)',
  'team-2': '0px 0px 3px 0px rgba(0,0,0,0.12)',
  'team-3': '0px 1px 3px 0px rgba(0,0,0,0.12)',
  border: 'inset 0 0 0 2px #3758F9',
  product: '0px 1px 5px 0px rgba(0,0,0,0.14)',
  'quick-view': '0px 4px 10px 0px rgba(0,0,0,0.12)',
  xs: '0px 1px 2px 0px rgba(16,24,40,0.05)',
  sm: '0px 1px 3px 0px rgba(16,24,40,0.10),0px 1px 2px 0px rgba(16,24,40,0.06)',
  md: '0px 4px 8px -2px rgba(16,24,40,0.10),0px 2px 4px -2px rgba(16,24,40,0.06)',
  xl: '0px 8px 8px -4px rgba(16,24,40,0.03),0px 20px 24px -4px rgba(16,24,40,0.08)',
}
const DROP: Record<string, string> = {
  tooltip: '0px 0px 2px rgba(0,0,0,0.14)',
  three: '0px 1px 5px rgba(0,0,0,0.14)',
  four: '0px 4px 10px rgba(0,0,0,0.12)',
  'avatar-5': '0px 1px 2px rgba(0,0,0,0.08)',
  portfolio: '0px 16px 24px rgba(165,171,199,0.32)',
  pricing: '0px 16px 40px rgba(0,0,0,0.07)',
  feature: '0px 4px 20px rgba(0,0,0,0.05)',
  testimonial: '0px 25px 40px rgba(208,231,243,0.70)',
}
const arb = (v: string) => v.replace(/\s+/g, '_')

/** Reescribe tokens no estándar de TailGrids en una lista de clases. */
function mapClassList(v: string): string {
  const colored = /^class="([^"]*)"$/.exec(mapColorTokens(`class="${v}"`, COLORS))?.[1] ?? v
  const out = colored
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((cls) => {
      const m = /^((?:[\w-]+:)*)(!?)(.*)$/.exec(cls)!
      const variants = m[1]!.replace(/(^|:)xs:/g, '$1min-[400px]:')
      const bang = m[2]!
      const util = m[3]!
      let u = util
      const sh = /^shadow-([\w-]+)$/.exec(util)
      if (sh && SHADOWS[sh[1]!]) u = `shadow-[${arb(SHADOWS[sh[1]!]!)}]`
      const ds = /^drop-shadow-([\w-]+)$/.exec(util)
      if (ds && DROP[ds[1]!]) u = `drop-shadow-[${arb(DROP[ds[1]!]!)}]`
      if (util === 'shadow') u = `shadow-[${arb(SHADOWS.sm!)}]`
      const res = [`${variants}${bang}${u}`]
      if (util === 'container' && !variants) res.push('mx-auto', 'px-4')
      return res
    })
  return [...new Set(out)].join(' ')
}

/** Aplica `mapClassList` a cada `class="…"` y a los textos '…' dentro de x-data / :class. */
function mapTokens(html: string): string {
  return html
    .replace(/\bclass\s*=\s*"([^"]*)"/g, (_f, v: string) => `class="${mapClassList(v)}"`)
    .replace(/(\sdata-x-(?:data|class)\s*=\s*")([^"]*)"/g, (_f, pre: string, v: string) => pre + v.replace(/'([^']*)'/g, (_q, c: string) => `'${mapClassList(c)}'`) + '"')
}

// ── CSS propio de TailGrids (src/tailwind.css, solo lo que usan los bloques) traducido a CSS crudo ──
const P = '#3758F9'
const EXTRA_CSS: { needs: RegExp; css: string }[] = [
  { needs: /\bsnap\b/, css: `.snap{scroll-snap-type:x mandatory;scroll-behavior:smooth}.snap::-webkit-scrollbar{display:none}.snap>img{scroll-snap-align:center}` },
  {
    needs: /navbarTogglerActive/,
    css: `.navbarTogglerActive>span:nth-child(1){top:7px;transform:rotate(45deg)}.navbarTogglerActive>span:nth-child(2){opacity:0}.navbarTogglerActive>span:nth-child(3){top:-8px;transform:rotate(135deg)}`,
  },
  { needs: /shape-gradient/, css: `.shape-gradient{background:linear-gradient(180deg,rgba(255,255,255,.08) 0%,rgba(196,196,196,0) 100%)}` },
  {
    needs: /\b(dot|box)\b/,
    css: [
      `input:checked~.dot{transform:translateX(100%);background-color:${P}}`,
      `input:checked~.dot .active{display:block}`,
      `input:checked~.dot .inactive{display:none}`,
      `input#toggleFour:checked~.box{background-color:${P}}`,
      `input#toggleFour:checked~.dot,input#toggleFive:checked~.dot,input#toggleSix:checked~.dot{transform:translateX(100%);background-color:#fff}`,
      `input#toggleFive:checked~.dot>span{background-color:${P}}`,
      `input#toggleEight:checked~.box{background-color:#EAEEFB}`,
      `input#toggleEight:checked~.dot{background-color:${P}}`,
      `input#toggleEight:checked~.dot span{border-color:#fff;background-color:${P}}`,
      `input#toggleNine:checked~.dot span{background-color:#fff}`,
      `input#toggleNine:checked~.dot{background-color:${P}}`,
      `input:checked~.box{border-color:${P}}`,
      `input#checkboxLabelOne:checked~.box .dot{background-color:${P}}`,
      `input#checkboxLabelTwo:checked~.box span,input#checkboxLabelThree:checked~.box span{opacity:1}`,
      `input#checkboxLabelFour:checked~.box span{background-color:${P}}`,
      `input#checkboxLabelFive:checked~.box{background-color:${P}}`,
      `input[type="checkbox"]:checked~.box span{opacity:1}`,
      `input[type="radio"]:checked~.box .circle{background-color:${P}}`,
      `input[type="radio"]:checked~.box span{opacity:1}`,
    ].join(''),
  },
  {
    needs: /autoSaverSwitch/,
    css: `.autoSaverSwitch input:checked~.slider{background-color:${P}}.autoSaverSwitch input:checked~.slider .dot{transform:translateX(1.5rem)}.autoSaverSwitch input:checked~.label .on{display:block}.autoSaverSwitch input:checked~.label .off{display:none}`,
  },
  {
    needs: /themeSwitcherTwo/,
    css: `.themeSwitcherTwo input:checked~.light{background-color:transparent;color:#637381}.themeSwitcherTwo input:checked~.dark{background-color:#F9FAFB;color:${P}}.themeSwitcherTwo input:checked~.slider{background-color:#212B36}.themeSwitcherTwo input:checked~.slider .dot{transform:translateX(28px)}`,
  },
  {
    needs: /themeSwitcherThree/,
    css: `.themeSwitcherThree input:checked~div .light{background-color:#fff;color:#637381}.themeSwitcherThree input:checked~div .dark{background-color:${P};color:#fff}`,
  },
]

type Meta = { label: string; categories: string[] }
const META: Record<string, Meta> = {
  '404': { label: 'Página 404', categories: ['misc'] },
  blogs: { label: 'Blog', categories: ['card'] },
  cards: { label: 'Tarjetas', categories: ['card'] },
  contacts: { label: 'Contacto', categories: ['form'] },
  footers: { label: 'Pie de página', categories: ['footer'] },
  modals: { label: 'Modal', categories: ['dialog'] },
  navbars: { label: 'Barra de navegación', categories: ['navigation'] },
  signin: { label: 'Inicio de sesión', categories: ['auth', 'form'] },
  'table-grids': { label: 'Tabla en cuadrícula', categories: ['table'] },
  tables: { label: 'Tabla', categories: ['table'] },
  'account-dropdowns': { label: 'Menú de cuenta', categories: ['menu'] },
  alerts: { label: 'Alertas', categories: ['feedback'] },
  avatars: { label: 'Avatares', categories: ['avatar'] },
  badges: { label: 'Insignias', categories: ['badge'] },
  breadcrumbs: { label: 'Migas de pan', categories: ['navigation'] },
  'button-groups': { label: 'Grupo de botones', categories: ['button'] },
  buttons: { label: 'Botones', categories: ['button'] },
  clipboards: { label: 'Portapapeles', categories: ['input'] },
  'date-picker': { label: 'Selector de fecha', categories: ['input'] },
  dropdowns: { label: 'Menús desplegables', categories: ['menu'] },
  'file-uploads': { label: 'Subida de archivos', categories: ['input'] },
  galleries: { label: 'Galería', categories: ['media'] },
  'input-range': { label: 'Rango', categories: ['input'] },
  inputs: { label: 'Campos de texto', categories: ['input'] },
  lists: { label: 'Listas', categories: ['list'] },
  'mega-menu': { label: 'Mega menú', categories: ['navigation', 'menu'] },
  otp: { label: 'Código OTP', categories: ['input'] },
  'page-title': { label: 'Título de página', categories: ['layout'] },
  paginations: { label: 'Paginación', categories: ['navigation'] },
  'progress-bars': { label: 'Barras de progreso', categories: ['feedback'] },
  ratings: { label: 'Valoración', categories: ['feedback'] },
  select: { label: 'Select', categories: ['input'] },
  skeletons: { label: 'Esqueleto', categories: ['loader'] },
  spinners: { label: 'Spinner', categories: ['loader'] },
  'sticky-bars': { label: 'Barra fija', categories: ['cta'] },
  switches: { label: 'Interruptores', categories: ['toggle'] },
  tabs: { label: 'Pestañas', categories: ['tabs'] },
  tags: { label: 'Etiquetas', categories: ['badge'] },
  textarea: { label: 'Área de texto', categories: ['input'] },
  'time-picker': { label: 'Selector de hora', categories: ['input'] },
  toasts: { label: 'Toast', categories: ['feedback'] },
  tooltips: { label: 'Tooltips', categories: ['feedback'] },
  abouts: { label: 'Sobre nosotros', categories: ['feature'] },
  brands: { label: 'Marcas', categories: ['media'] },
  'call-to-actions': { label: 'Llamada a la acción', categories: ['cta'] },
  faqs: { label: 'Preguntas frecuentes', categories: ['faq'] },
  heros: { label: 'Hero', categories: ['hero'] },
  newsletters: { label: 'Newsletter', categories: ['cta', 'form'] },
  portfolios: { label: 'Portafolio', categories: ['media'] },
  pricings: { label: 'Precios', categories: ['pricing'] },
  services: { label: 'Servicios', categories: ['feature'] },
  stats: { label: 'Estadísticas', categories: ['feature'] },
  teams: { label: 'Equipo', categories: ['card'] },
  testimonials: { label: 'Testimonios', categories: ['testimonial'] },
  videos: { label: 'Video', categories: ['media'] },
}

const ALPINE = /\s(x-data|@click(\.outside)?|x-show|:class)\s*=/

function prepare(path: string, file: string): { html: string } | { reject: string } {
  const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(file)?.[1] ?? file
  let html = body.replace(/<script\b[^>]*\bsrc=[^>]*>\s*<\/script>/gi, '')
  if (/<script/i.test(html)) return { reject: 'script propio' }
  if (/\s(x-model|x-text|x-ref|x-init|x-if|x-for|x-html|:style|:src|:min|:max|:input|x-transition[\w.:-]*)\s*=|<template/i.test(html)) return { reject: 'alpine no soportado' }
  for (const m of html.matchAll(/\sx-data\s*=\s*"([^"]*)"/g)) if (!/^\s*\{[\s\S]*\}\s*$/.test(m[1]!) || /\(/.test(m[1]!)) return { reject: 'x-data con funciones' }
  if (/\son[a-z]+\s*=/i.test(html)) return { reject: 'manejador inline' }
  if (/<iframe|<video/i.test(html)) return { reject: 'embed' }
  // Alpine → data-x-*
  html = html
    .replace(/\sx-data\s*=/g, ' data-x-data=')
    .replace(/\s@click\.outside\s*=/g, ' data-x-click-outside=')
    .replace(/\s@click\s*=/g, ' data-x-click=')
    .replace(/\sx-show\s*=/g, ' data-x-show=')
    .replace(/\s:class\s*=/g, ' data-x-class=')
    .replace(/\shref\s*=\s*"javascript:[^"]*"/g, ' href="#"')
  if (/\s(x-[\w-]+|@[\w.-]+|:[\w-]+)\s*=/.test(html)) return { reject: 'alpine no soportado' }
  // rutas relativas de imágenes → raw del repo
  const dir = posix.dirname(path)
  html = html.replace(/(\s(?:src|href|srcset)\s*=\s*")(\.{1,2}\/[^"]+)"/g, (_m, pre: string, rel: string) => {
    const abs = posix.normalize(posix.join(dir, rel))
    return `${pre}${RAW}${abs.split('/').map(encodeURIComponent).join('/')}"`
  })
  html = html.replace(/<!--\s*=+[^>]*?(Start|End)\s*-->/g, '').trim()
  if (html.length > 80000) return { reject: 'demasiado grande' }
  return { html: mapTokens(html) }
}

async function main() {
  const tree = listTree(REPO, REF).filter((p) => /^(application|core-components|marketing)\/[^/]+\/[^/]+\.html$/.test(p))
  console.log(`TailGrids ${REF}: ${tree.length} archivos .html`)
  const lic = await fetchText(RAW + 'LICENSE')
  if (!lic || !/MIT License/.test(lic)) throw new Error('No se pudo verificar la licencia MIT de TailGrids')
  if (!DRY) {
    mkdirSync(LIB_DIR, { recursive: true })
    writeFileSync(join(LIB_DIR, 'LICENSE'), lic)
  }

  const rejected: Record<string, number> = {}
  const bump = (w: string) => (rejected[w] = (rejected[w] ?? 0) + 1)
  const today = new Date().toISOString().slice(0, 10)
  const builds: { build: HtmlItemBuild; vfile: string }[] = []
  const files = await pool(tree, 8, async (p) => ({ p, text: await fetchText(RAW + p.split('/').map(encodeURIComponent).join('/')) }))

  for (const { p, text } of files.sort((a, b) => a.p.localeCompare(b.p))) {
    if (!text) {
      bump('descarga')
      continue
    }
    const [group, sub, file] = p.split('/') as [string, string, string]
    const meta = META[sub] ?? { label: sub, categories: ['misc'] }
    const prep = prepare(p, text)
    if ('reject' in prep) {
      bump(prep.reject)
      console.warn(`  · ${p}: ${prep.reject}`)
      continue
    }
    const num = /(\d+)\.html$/.exec(file)?.[1]
    const name = kebab(`${sub}-${num ?? file.replace(/\.html$/, '')}`).replace(/^(.+)-\1$/, '$1')
    const interactive = /data-x-/.test(prep.html)
    const css = EXTRA_CSS.filter((r) => r.needs.test(prep.html.match(/class="[^"]*"/g)?.join(' ') ?? '')).map((r) => r.css).join('\n')
    const fileName = `${name}.tsx`
    const fill = group !== 'core-components'
    const common = {
      library: LIB,
      name,
      title: `${meta.label}${num ? ' ' + num.replace(/^0/, '') : ''}`,
      description: `Bloque «${meta.label}» de TailGrids (HTML + Tailwind, versión libre), convertido a React${interactive ? '; la interactividad Alpine la aporta AlpineScope' : ''}.`,
      categories: meta.categories,
      tags: ['tailgrids', sub, ...(interactive ? ['interactivo'] : [])],
      fileName,
      css: css || undefined,
      source: {
        url: `https://github.com/${REPO}/blob/${REF}/${p.split('/').map(encodeURIComponent).join('/')}`,
        repo: `https://github.com/${REPO}`,
        license: 'MIT',
        licenseKind: 'permissive' as const,
        author: 'TailGrids',
      },
      preview: { height: fill ? 560 : 360, layout: (fill ? 'fill' : 'centered') as 'fill' | 'centered', theme: 'both' as const },
      addedAt: today,
      ...(css ? {} : { runtime: 'react' as const }),
    }
    let build: HtmlItemBuild
    try {
      if (interactive) {
        build = buildHtmlItem({ ...common, html: `<div data-alpine-scope class="contents">\n${prep.html}\n</div>` })
        const code = replaceWrapper(build.files[fileName]!, 'alpine-scope', 'AlpineScope', SCOPE_IMPORT)
        if (!code) {
          bump('envoltorio')
          continue
        }
        build.files[fileName] = code
        build.item.registryDependencies = ['tailgrids/alpine-scope']
      } else {
        build = buildHtmlItem({ ...common, html: prep.html })
        if (/return \(\n\s*<>/.test(build.files[fileName]!)) build = buildHtmlItem({ ...common, html: `<div class="contents">\n${prep.html}\n</div>` })
      }
    } catch (e) {
      bump('conversión')
      console.warn(`  ✖ ${p}: ${(e as Error).message}`)
      continue
    }
    if (build.warnings.some((w) => /espacio de nombres|manejador|peligrosa|<script>|<link>/.test(w))) {
      bump('aviso html2jsx')
      console.warn(`  · ${p}: ${build.warnings.join(' | ')}`)
      continue
    }
    build.files['item.json'] = JSON.stringify(build.item, null, 2) + '\n'
    builds.push({ build, vfile: `/virtual/${name}.tsx` })
  }

  const check = makeTypechecker({ '@reg/tailgrids/alpine-scope/alpine-scope': [SCOPE_FILE] })
  const chosen: HtmlItemBuild[] = []
  if (check) {
    const vf = new Map<string, string>()
    for (const b of builds) {
      vf.set(b.vfile, b.build.files[b.build.item.files[0]!]!)
      vf.set(b.vfile.replace(/\.tsx$/, '.uso.tsx'), `import { ${b.build.item.exportName} } from "./${b.build.item.name}"\nexport const u = <${b.build.item.exportName} />\n`)
    }
    const bad = check(vf)
    for (const b of builds) {
      const err = bad.get(b.vfile) ?? bad.get(b.vfile.replace(/\.tsx$/, '.uso.tsx'))
      if (err) {
        bump('typecheck')
        console.warn(`  ✖ ${b.build.item.name}: ${err}`)
      } else chosen.push(b.build)
    }
  } else chosen.push(...builds.map((b) => b.build))

  let written = 0
  let skipped = 0
  if (!DRY)
    for (const b of chosen) {
      const r = writeRegistryItem(REG_ROOT, b, { overwrite: FORCE })
      if (r.status === 'written') written++
      else skipped++
    }
  const inter = chosen.filter((b) => b.item.registryDependencies.length).length
  console.log(`\n✔ ${chosen.length} items válidos (${inter} con Alpine) · escritos ${written} · existentes ${skipped}${DRY ? ' (dry)' : ''}`)
  console.log('rechazados:', rejected)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
