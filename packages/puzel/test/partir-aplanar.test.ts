import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it, vi } from 'vitest'

// leer y copiar usan el analizador de TypeScript: con toda la suite corriendo a la vez puede tardar más de 5 s
vi.setConfig({ testTimeout: 30_000 })
import { aplanar, salidas } from '../src/partir/aplanar'
import { copiar } from '../src/partir/copiar'
import { leerApp } from '../src/partir/leer'

const carpeta = (fs: Record<string, string>) => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-aplanar-'))
  for (const [f, t] of Object.entries(fs)) {
    mkdirSync(dirname(join(d, f)), { recursive: true })
    writeFileSync(join(d, f), t)
  }
  return d
}
const REPO: Record<string, string> = {
  'package.json': JSON.stringify({ name: 'mono', devDependencies: { typescript: '5.9.0' } }),
  'tsconfig.base.json': '{ "compilerOptions": { "strict": true, }, }',
  'apps/web/package.json': JSON.stringify({ name: 'web', dependencies: { next: '16', react: '19', '@repo/ui': 'workspace:*' } }),
  'apps/web/tsconfig.json': '{ "extends": "../../tsconfig.base.json", "compilerOptions": { "paths": { "@/*": ["./src/*"], "@shared/*": ["../../packages/shared/src/*"], "content-collections": ["./.content-collections/generated"] } } }',
  'apps/web/src/app/layout.tsx': 'import "@repo/ui/globals.css"\nimport "./globals.css"\nexport default function L({ children }: { children: React.ReactNode }) { return <html><body>{children}</body></html> }\n',
  'apps/web/src/app/globals.css': '@import "tailwindcss";\n@import "../../styles/fonts.css";\n@import "./armada.css";\n',
  'apps/web/styles/fonts.css': '@font-face { font-family: X; src: url("./x.woff2"); }\n',
  'apps/web/styles/x.woff2': 'letra',
  'apps/web/src/app/page.tsx': 'import { Button } from "@repo/ui/button"\nimport { hola } from "@shared/hola"\nimport { allPosts } from "content-collections"\nimport type { User } from "@/generated/prisma/client"\nexport default function P({ u }: { u?: User }) { return <Button>{hola}{allPosts.length}{u?.id}</Button> }\n',
  'apps/web/prisma/schema.prisma': 'generator client {\n  provider = "prisma-client"\n  output = "../src/generated/prisma"\n}\nmodel User {\n  id String @id\n}\n',
  'packages/ui/package.json': JSON.stringify({ name: '@repo/ui', exports: { './globals.css': './src/styles/globals.css', './*': './src/components/*.tsx' }, dependencies: { 'lucide-react': '^1.0.0' } }),
  'packages/ui/tsconfig.json': '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }',
  'packages/ui/src/components/button.tsx': 'import { cn } from "@/lib/cn"\nexport function Button(p: { children: React.ReactNode }) { return <button className={cn("a")}>{p.children}</button> }\n',
  'packages/ui/src/lib/cn.ts': 'export const cn = (x: string) => x\n',
  'packages/ui/src/styles/globals.css': '.a { color: red }\n',
  'packages/shared/package.json': JSON.stringify({ name: '@repo/shared', main: './dist/index.js' }),
  'packages/shared/src/hola.ts': 'export const hola = "hola"\n',
}

it('los caminos que entrega un paquete, también con asterisco y terminación', () => {
  expect(salidas({ exports: { '.': { import: './dist/i.js' }, './*': './src/*.tsx', './x/*': './src/x/*/y.ts' } })).toEqual([['.', './dist/i.js'], ['./*', './src/*.tsx']])
  expect(salidas({ main: 'dist/index.js' })).toEqual([['.', 'dist/index.js']])
})

it('una app en subcarpeta se copia con los paquetes del repositorio que usa, y se lee como una sola', () => {
  const repo = carpeta(REPO)
  const d = aplanar(repo, 'apps/web', join(mkdtempSync(join(tmpdir(), 'puzel-aplanar-')), 'app'))
  const tc = JSON.parse(readFileSync(join(d, 'tsconfig.json'), 'utf8'))
  expect(tc.compilerOptions.strict).toBe(true)
  expect(tc.compilerOptions.paths['@repo/ui/globals.css']).toEqual(['./compartido/repo-ui/src/styles/globals.css'])
  expect(tc.compilerOptions.paths['@repo/ui/*']).toEqual(['./compartido/repo-ui/src/components/*'])
  expect(tc.compilerOptions.paths['@shared/*']).toEqual(['./compartido/repo-shared/src/*'])
  // dentro del paquete, sus propios alias pasan a ser relativos
  expect(readFileSync(join(d, 'compartido/repo-ui/src/components/button.tsx'), 'utf8')).toContain('from "../lib/cn"')
  const pkg = JSON.parse(readFileSync(join(d, 'package.json'), 'utf8'))
  expect(pkg.dependencies).toEqual({ 'lucide-react': '^1.0.0', next: '16', react: '19' })

  const l = leerApp(d)
  expect(l.conservar).toEqual(expect.arrayContaining(['compartido/repo-ui/src/components/button.tsx', 'compartido/repo-ui/src/lib/cn.ts', 'compartido/repo-shared/src/hola.ts', 'styles/fonts.css', 'styles/x.woff2', 'compartido/repo-ui/src/styles/globals.css']))
  expect(l.faltan).toEqual([{ a: '.content-collections/generated', nombres: ['allPosts'], tipos: [], usan: ['src/app/page.tsx'] }])
  const out = carpeta({ 'package.json': '{}' })
  copiar(l, out)
  const t = (f: string) => readFileSync(join(out, f), 'utf8')
  // las hojas de otra carpeta se nombran desde donde quedaron
  expect(t('src/app/globals.css')).toContain('@import "../styles/fonts.css";')
  expect(t('src/app/globals.css')).toContain('/* Puzel: «./armada.css» no venía con la app */')
  expect(t('src/app/layout.tsx')).toContain('import "@/compartido/repo-ui/src/styles/globals.css"')
  const p = t('src/app/page.tsx')
  expect(p).toContain('from "@/puente/prisma-tipos"')
  expect(p).toContain('from "@/.content-collections/generated.ts"')
  expect(t('src/.content-collections/generated.ts')).toContain('export const allPosts: any')
})

it('una app de Vite: su partida se conserva y la página de Puzel muestra lo que dibujaba', () => {
  const l = leerApp(carpeta({
    'package.json': JSON.stringify({ dependencies: { react: '19', 'react-dom': '19', 'react-router-dom': '7' }, devDependencies: { vite: '7' } }),
    'index.html': '<html><head><title>Mi app</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter"><link rel="icon" href="javascript:alert(1)"></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>',
    'vite.config.ts': 'import path from "path"\nexport default { resolve: { alias: { "~": path.resolve(__dirname, "./src") } } }',
    'src/main.tsx': 'import { createRoot } from "react-dom/client"\nimport "./index.css"\nimport App from "~/App"\ncreateRoot(document.getElementById("root")!).render(<App />)\n',
    'src/index.css': 'body { margin: 0 }\n',
    'src/App.tsx': 'import { BrowserRouter, Routes, Route } from "react-router-dom"\nimport Logo from "./logo.svg?react"\nexport default function App() { return <BrowserRouter><Logo /><Routes><Route path="/" element={<p>Hola</p>} /><Route path="/acerca" element={<p>Acerca</p>} /></Routes></BrowserRouter> }\n',
    'src/logo.svg': '<svg/>',
  }))
  expect(l.paginas.map((p) => p.ruta)).toEqual(['/', '/acerca'])
  const d = carpeta({ 'package.json': '{}', 'index.html': '<html><head><title>Puzel</title></head><body></body></html>' })
  copiar(l, d, false)
  const t = (f: string) => readFileSync(join(d, f), 'utf8')
  expect(t('src/main-app.tsx')).toMatch(/from "@\/puente\/raiz"[\s\S]*import "@\/index-app.css"[\s\S]*import App from "@\/App"/)
  expect(t('src/App.tsx')).toContain('from "@/logo.svg?react"')
  expect(t('src/page.tsx')).toMatch(/import "@\/main-app"[\s\S]*useRaiz\(\)/)
  expect(t('index.html')).toContain('<title>Mi app</title>')
  expect(t('index.html')).toContain('fonts.googleapis.com')
  expect(t('index.html')).not.toContain('javascript:')
})

it('Next con carpeta pages: cada archivo es una dirección y _app envuelve a todas', () => {
  const l = leerApp(carpeta({
    'package.json': JSON.stringify({ dependencies: { next: '14', react: '18' } }),
    'pages/_app.tsx': 'import type { AppProps } from "next/app"\nexport default function App({ Component, pageProps }: AppProps) { return <main><Component {...pageProps} /></main> }\n',
    'pages/_document.tsx': 'export default function D() { return null }\n',
    'pages/index.tsx': 'import Head from "next/head"\nexport default function Home() { return <><Head><title>Inicio</title></Head><p>Hola</p></> }\n',
    'pages/blog/[slug].tsx': 'import { useRouter } from "next/router"\nexport default function Post({ t }: { t: string }) { return <p>{useRouter().query.slug}{t}</p> }\nexport async function getStaticProps() { return { props: { t: "x" } } }\n',
    'pages/api/hola.ts': 'export default function h() {}\n',
  }))
  expect(l.tipo).toBe('next-pages')
  expect(l.paginas.map((p) => p.ruta)).toEqual(['/', '/blog/:slug'])
  expect(l.marcoRaiz).toBe('pages/_app.tsx')
  const d = carpeta({ 'package.json': '{}' })
  copiar(l, d, false)
  const t = (f: string) => readFileSync(join(d, f), 'utf8')
  expect(t('src/page.tsx')).toMatch(/import AppOriginal from "@\/pages\/_app"[\s\S]*<AppOriginal Component=\{Hijo\}/)
  expect(t('src/pages/blog/[slug].tsx')).toContain('from "@/puente/next-router"')
  expect(t('src/pages/index.tsx')).toContain('from "@/puente/next-head"')
})

it('un archivo del servidor pedido entero («export *») queda con todos los nombres que entregaba', () => {
  const l = leerApp(carpeta({
    'package.json': JSON.stringify({ dependencies: { next: '16', react: '19', 'drizzle-orm': '1' } }),
    'src/app/page.tsx': 'import * as core from "@/core"\nexport default function P() { return <p>{core.LISTA.length}{core.uno()}</p> }\n',
    'src/core/index.ts': 'export * from "./datos"\n',
    'src/core/datos.ts': 'import { drizzle } from "drizzle-orm"\nexport * from "./mas"\nexport const uno = () => drizzle\nexport type Fila = { id: string }\n',
    'src/core/mas.ts': 'export const LISTA = [1]\nexport function dos() {}\n',
  }))
  const f = l.frontera.find((x) => x.archivo === 'src/core/index.ts')!
  expect(f.nombres).toEqual(expect.arrayContaining(['LISTA', 'dos', 'uno']))
  expect(f.tipos).toEqual(['Fila'])
})

it('lo que falta conectar está vacío: no rompe la página y lo que envuelve muestra lo de adentro', async () => {
  const { hueco } = await import('../src/partir/copiar')
  const js = hueco({ archivo: 'src/lib/db.js', nombres: ['getPosts', 'Shell', 'auth'], tipos: [], usan: ['src/app/page.jsx'] }, (f) => f)
  const d = carpeta({ 'h.mjs': js.replace(/^export const /gm, 'export const ') })
  const m = await import(join(d, 'h.mjs'))
  const avisa = console.warn
  console.warn = () => {}
  try {
    const posts = await m.getPosts()
    expect([...posts]).toEqual([])
    expect(posts.map((x: unknown) => x)).toEqual([])
    expect(`${posts.title}`).toBe('')
    expect(posts.length).toBe(0)
    expect(m.Shell({ children: 'hola' })).toBe('hola')
    expect((await m.auth()).user.prototype).toBeUndefined()
    // un cliente por conectar que se usa con .then(…) también responde vacío
    expect(await m.auth().getUser().then((r: { data: { user: unknown } }) => [...(r.data.user as unknown[])])).toEqual([])
  } finally {
    console.warn = avisa
  }
})

it('el permiso partido en otras líneas se reconoce, y las clases que Tailwind 4 ya no tiene salen de @apply', async () => {
  const { licenciaDe } = await import('../src/partir')
  expect(licenciaDe(carpeta({ LICENSE: 'MIT License Copyright (c) 2023 Ana\n\nPermission is hereby granted,\nfree of charge, to any person' }))).toEqual({ id: 'MIT', autor: 'Ana' })
  const { adaptarCss } = await import('../src/partir/copiar')
  expect(adaptarCss({ archivo: 'a.css', codigo: '.x { @apply bg-black bg-opacity-25 hover:text-opacity-50 p-2; }', propios: [], contenidos: [], perdidos: [], paquetes: [], servidor: false }, (f) => `src/${f}`)).toBe('.x { @apply bg-black p-2; }')
})

it('con baseUrl, «components/x» lleva a la carpeta components (y el tsconfig puede traer comas al final)', () => {
  const l = leerApp(carpeta({
    'package.json': JSON.stringify({ dependencies: { next: '16', react: '19' } }),
    'tsconfig.json': '{ "compilerOptions": { "baseUrl": "src", }, }',
    'src/app/page.tsx': 'import { Hola } from "components/hola"\nexport default function P() { return <Hola /> }\n',
    'src/components/hola.tsx': 'export const Hola = () => <p>hola</p>\n',
  }))
  expect(l.conservar).toContain('src/components/hola.tsx')
})

it('no cambia un paquete de git por otro con el mismo nombre, y no instala cualquier nombre que aparezca en el código', () => {
  const l = leerApp(carpeta({
    'package.json': JSON.stringify({ dependencies: { next: '16', react: '19', propio: 'github:alguien/propio', otro: 'https://example.com/otro.tgz' } }),
    'src/app/page.tsx': 'import a from "propio"\nimport b from "otro"\nimport c from "xlsx"\nimport d from "paquete-inventado-123"\nexport default function P() { return <p>{String([a, b, c, d])}</p> }\n',
  }))
  const d = carpeta({ 'package.json': '{}' })
  const c = copiar(l, d)
  expect(c.sueltos).toEqual(['xlsx'])
  // lo que no se trae queda vacío con los nombres que se usan, para que la app arme
  expect(readFileSync(join(d, 'src/app/page.tsx'), 'utf8')).toMatch(/from "@\/puente\/sin-paquete\/propio"[\s\S]*from "@\/puente\/sin-paquete\/paquete-inventado-123"/)
  expect(readFileSync(join(d, 'src/puente/sin-paquete/propio.ts'), 'utf8')).toContain('export default falta("default")')
  expect(Object.keys(c.paquetes)).not.toContain('propio')
  expect(c.notas.join(' ')).toMatch(/«propio» venía de una dirección propia/)
})

it('la hoja raíz nombra una sola vez la configuración de Tailwind, desde donde quedó', async () => {
  const { estilo } = await import('../src/partir/copiar')
  const out = estilo("@import 'tailwindcss';\n@config '../../tailwind.config.js';\n.x{}", { config: '../../tailwind.config.cjs', version: 4, letras: [], textoConfig: 'background: 1, foreground: 1, primary: 1, border: 1, input: 1, ring: 1, destructive: 1, muted-foreground: 1, primary-foreground: 1' })
  expect(out.match(/@config/g)).toHaveLength(1)
  expect(out).toContain('@config "../../tailwind.config.cjs";')
})

it('lo que un paquete entrega por defecto llega igual aunque venga envuelto', async () => {
  const l = leerApp(carpeta({
    'package.json': JSON.stringify({ dependencies: { next: '16', react: '19', 'nextjs-toploader': '3' } }),
    'src/app/page.tsx': 'import Loader, { useTopLoader } from "nextjs-toploader"\nexport default function P() { useTopLoader(); return <Loader /> }\n',
  }))
  const d = carpeta({ 'package.json': '{}' })
  copiar(l, d)
  const t = readFileSync(join(d, 'src/app/page.tsx'), 'utf8')
  expect(t).toMatch(/import \{ deDefecto \} from "@\/puente\/nucleo"[\s\S]*import \* as __pz_Loader from "nextjs-toploader"\nimport \{ useTopLoader \} from "nextjs-toploader"\nconst Loader = deDefecto\(__pz_Loader\)/)
})

it('usa las versiones exactas del archivo de bloqueo de la original', async () => {
  const { versionesFijas } = await import('../src/partir/copiar')
  const deps = { 'react-icons': '^4.3.1', '@radix-ui/react-slot': '^1.0.0', otro: '^2.0.0' }
  expect([...versionesFijas(carpeta({ 'package-lock.json': JSON.stringify({ packages: { 'node_modules/react-icons': { version: '4.3.1' } } }) }), deps)]).toEqual([['react-icons', '4.3.1']])
  expect([...versionesFijas(carpeta({ 'pnpm-lock.yaml': "importers:\n  .:\n    dependencies:\n      '@radix-ui/react-slot':\n        specifier: ^1.0.0\n        version: 1.0.2(@types/react@18.2.0)(react@18.2.0)\n" }), deps)]).toEqual([['@radix-ui/react-slot', '1.0.2']])
  expect([...versionesFijas(carpeta({ 'yarn.lock': 'otro@^2.0.0:\n  version "2.1.0"\n' }), deps)]).toEqual([['otro', '2.1.0']])
})

it('next-intl: su configuración y los textos de cada idioma vienen con la app, y lo del servidor sale de ahí', () => {
  const l = leerApp(carpeta({
    'package.json': JSON.stringify({ dependencies: { next: '16', react: '19', 'next-intl': '4' } }),
    'src/i18n/request.ts': 'import { getRequestConfig } from "next-intl/server"\nexport default getRequestConfig(async ({ requestLocale }) => { const locale = (await requestLocale) ?? "en"; return { locale, messages: (await import(`../../messages/${locale}.json`)).default } })\n',
    'messages/en.json': '{"hola":"Hello"}',
    'messages/es.json': '{"hola":"Hola"}',
    'src/app/page.tsx': 'import { getTranslations } from "next-intl/server"\nexport default async function P() { const t = await getTranslations(); return <p>{t("hola")}</p> }\n',
  }))
  expect(l.conservar).toEqual(expect.arrayContaining(['src/i18n/request.ts', 'messages/en.json', 'messages/es.json']))
  const d = carpeta({ 'package.json': '{}' })
  copiar(l, d)
  expect(readFileSync(join(d, 'src/app/page.tsx'), 'utf8')).toContain('from "@/puente/next-intl-servidor"')
  expect(readFileSync(join(d, 'src/i18n/request.ts'), 'utf8')).toContain('import(`../messages/${locale}.json`)')
  expect(readFileSync(join(d, 'src/messages/es.json'), 'utf8')).toContain('Hola')
  expect(readFileSync(join(d, 'src/puente/next-intl-servidor.ts'), 'utf8')).toContain('import configuracion from "@/i18n/request"')
})

it('una configuración de Tailwind que usa flattenColorPalette sigue sirviendo con Tailwind 4', () => {
  const conf = 'const { default: flattenColorPalette } = require("tailwindcss/lib/util/flattenColorPalette");\nmodule.exports = { plugins: [function ({ theme }) { globalThis.__paleta = flattenColorPalette({ red: { 500: "#f00", DEFAULT: "#e00" }, blue: "#00f" }) }] }\n'
  const l = leerApp(carpeta({ 'package.json': JSON.stringify({ dependencies: { next: '16', react: '19', tailwindcss: '3' } }), 'tailwind.config.js': conf, 'src/app/globals.css': '@tailwind base;', 'src/app/page.tsx': 'import "./globals.css"\nexport default function P() { return <p /> }' }))
  const d = carpeta({ 'package.json': '{}' })
  copiar(l, d)
  const t = readFileSync(join(d, 'tailwind.config.cjs'), 'utf8')
  expect(t).not.toContain('tailwindcss/lib/util')
  const m = { exports: {} as { plugins: ((o: object) => void)[] } }
  new Function('module', 'require', t)(m, () => ({}))
  m.exports.plugins[0]!({ theme: () => ({}) })
  expect((globalThis as { __paleta?: unknown }).__paleta).toEqual({ 'red-500': '#f00', red: '#e00', blue: '#00f' })
})

it('un paquete nombrado por su carpeta de node_modules en el CSS se nombra por su nombre, y una app en Vue no se toma', () => {
  const l = leerApp(carpeta({ 'package.json': JSON.stringify({ dependencies: { next: '16', react: '19', '@tailwindcss/typography': '0.5' } }), 'src/app/globals.css': '@import "tailwindcss";\n@plugin "../../node_modules/@tailwindcss/typography";\n', 'src/app/page.tsx': 'import "./globals.css"\nexport default function P() { return <p /> }' }))
  expect(l.paquetes).toContain('@tailwindcss/typography')
  const d = carpeta({ 'package.json': '{}' })
  copiar(l, d)
  expect(readFileSync(join(d, 'src/app/globals.css'), 'utf8')).toContain('@plugin "@tailwindcss/typography";')
  expect(() => leerApp(carpeta({ 'package.json': JSON.stringify({ dependencies: { react: '19', vue: '3', vite: '7' } }), 'index.html': '<script type="module" src="/src/main.ts"></script>', 'src/main.ts': '' }))).toThrow(/React/)
})

it('archivos de texto que Next cargaba aparte llegan como texto, y MDX con su herramienta', () => {
  const l = leerApp(carpeta({ 'package.json': JSON.stringify({ dependencies: { next: '16', react: '19', '@next/mdx': '15' } }), 'src/app/page.tsx': 'import bib from "../data/a.bib"\nimport About from "../data/about.mdx"\nexport default function P() { return <><About />{bib}</> }', 'src/data/a.bib': '@book{x}', 'src/data/about.mdx': '# Hola' }))
  const d = carpeta({ 'package.json': '{}' })
  const c = copiar(l, d)
  const t = readFileSync(join(d, 'src/app/page.tsx'), 'utf8')
  expect(t).toContain('from "@/data/a.bib?raw"')
  expect(t).toContain('from "../data/about.mdx"')
  expect(c.paquetes['@mdx-js/rollup']).toBeTruthy()
})

it('carpetas de la original que chocan con archivos de Puzel, nombres con punto y paquetes del servidor en una página', () => {
  const l = leerApp(carpeta({
    'package.json': JSON.stringify({ dependencies: { next: '16', react: '19', '@clerk/nextjs': '6' } }),
    'src/lib/utils/index.ts': 'export const formatFileSize = (n: number) => `${n}`\n',
    'src/lib/api/index.ts': 'export const bookApi = {}\n',
    'sanity.config.ts': 'export default {}\n',
    'src/app/page.tsx': 'import { auth } from "@clerk/nextjs/server"\nimport { formatFileSize } from "@/lib/utils"\nimport { bookApi } from "@/lib/api"\nimport cfg from "../../sanity.config"\nexport default async function P() { await auth(); return <p>{formatFileSize(1)}{String(bookApi)}{String(cfg)}</p> }\n',
  }))
  const d = carpeta({ 'package.json': '{}', 'src/lib/utils.ts': 'export function cn(...x: string[]) { return x.join(" ") }\n' })
  copiar(l, d)
  const t = readFileSync(join(d, 'src/app/page.tsx'), 'utf8')
  expect(t).toContain('from "@/puente/sin-paquete/clerk-nextjs-server"')
  expect(t).toContain('from "@/lib/api-app"')
  expect(t).toContain('from "@/sanity.config.ts"')
  expect(readFileSync(join(d, 'src/lib/utils/index.ts'), 'utf8')).toContain('export { cn } from "./puzel"')
  expect(() => readFileSync(join(d, 'src/lib/utils.ts'))).toThrow()
})

it('«./Widget.js» que pasó a .jsx se nombra con la terminación nueva, y un .json que no vino queda vacío', () => {
  const l = leerApp(carpeta({
    'package.json': JSON.stringify({ dependencies: { react: '19', 'react-dom': '19' }, devDependencies: { vite: '7' } }),
    'index.html': '<script type="module" src="/src/main.jsx"></script>',
    'src/main.jsx': 'import { createRoot } from "react-dom/client"\nimport W from "./Widget.js"\nimport datos from "./datos.json"\ncreateRoot(document.body).render(<W d={datos} />)\n',
    'src/Widget.js': 'export default function W() { return <p>hola</p> }\n',
  }))
  const d = carpeta({ 'package.json': '{}' })
  copiar(l, d, false)
  expect(readFileSync(join(d, 'src/main.jsx'), 'utf8')).toContain('from "@/Widget"')
  expect(readFileSync(join(d, 'src/datos.json'), 'utf8')).toBe('{}\n')
})
