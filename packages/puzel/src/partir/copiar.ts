/**
 * Copia a una app nueva de Puzel todo lo que se ve de una app ajena, sin IA: páginas, componentes, estilos y letras
 * quedan como estaban; lo propio de Next.js pasa por adaptadores (plantillas/next/puente). Lo que toca el servidor queda
 * como un hueco con los mismos nombres («por conectar»), para que compile y se sepa exactamente qué falta.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Node } from 'typescript'
import { safeTarget } from '../add'
import { parse, ts } from '../ast'
import { archivos, nombrePaquete, NoPuedo, type Lectura, type Modulo, type Pagina } from './leer'

const PLANTILLA = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'plantillas', 'next', 'puente')
export const HUECO = '// PUZEL: por conectar'
export const REFERENCIA = '.puzel/original'

/** Dónde queda en la app nueva cada archivo de la original. */
export function destinos(l: Lectura): (f: string) => string {
  const ocupados: Record<string, string> = { 'src/lib/api.ts': 'src/lib/api-app.ts', 'src/page.tsx': 'src/page-app.tsx', 'src/lib/api.tsx': 'src/lib/api-app.tsx' }
  return (f) => {
    const d = l.fuente ? f : `src/${f.replace(/^src\//, '')}`
    const x = d.startsWith('src/') ? d : `src/${d}`
    return x.startsWith('src/base/') ? x.replace('src/base/', 'src/base-app/') : (ocupados[x] ?? x)
  }
}

const NEXT: Record<string, string> = {
  'next/link': 'next-link', 'next/image': 'next-image', 'next/legacy/image': 'next-image', 'next/navigation': 'next-navigation', 'next/dynamic': 'next-varios', 'next/cache': 'next-varios', 'next/server': 'next-varios',
  'next/headers': 'next-varios', 'next/script': 'next-script', next: 'next-varios', 'next/font/google': 'letras-app', 'geist/font/sans': 'letras-app', 'geist/font/mono': 'letras-app', 'geist/font': 'letras-app',
  '@vercel/analytics/react': 'next-varios', '@vercel/analytics/next': 'next-varios', '@vercel/analytics': 'next-varios', '@vercel/speed-insights/next': 'next-varios', '@vercel/speed-insights/react': 'next-varios', '@vercel/speed-insights': 'next-varios',
}
const sinExt = (f: string) => f.replace(/\.(tsx?|jsx?|mjs)$/, '').replace(/\/index$/, '')

export interface Cambio { de: number; a: number; por: string }
export const aplicar = (codigo: string, cs: Cambio[]) => [...cs].sort((x, y) => y.de - x.de || y.a - x.a).reduce((t, c) => t.slice(0, c.de) + c.por + t.slice(c.a), codigo)

/** Un archivo que se conserva: solo cambian de dónde importa y quién espera los datos. */
export function adaptar(m: Modulo, l: Lectura, destino: (f: string) => string, letras: Map<string, string[]>, notas: string[]): string {
  if (!/\.(tsx?|jsx?|mjs)$/.test(m.archivo)) return m.codigo
  const T = ts()
  const f = parse(m.archivo, m.codigo)
  const cs: Cambio[] = []
  const puente = new Set<string>()
  const spec = (n: Node & { text: string }) => {
    const s = n.text
    const poner = (x: string) => cs.push({ de: n.getStart(f) + 1, a: n.getEnd() - 1, por: x })
    if (NEXT[s]) return poner(`@/puente/${NEXT[s]}`)
    if (/^next\//.test(s)) return void notas.push(`${destino(m.archivo)} usa «${s}», que no tiene adaptador: reemplázalo por algo equivalente.`)
    const p = m.propios.find((x) => x.texto === s)
    if (!p) return
    const d = destino(p.a)
    // si el mismo texto sigue llevando al mismo archivo, no se toca
    const lleva = s.startsWith('.') ? posix.join(posix.dirname(destino(m.archivo)), s) : s.startsWith('@/') ? `src/${s.slice(2)}` : ''
    if (lleva && sinExt(lleva) === sinExt(d)) return
    poner(`@/${/\.(tsx?|jsx?|mjs)$/.test(d) ? sinExt(d).slice(4) : d.slice(4)}`)
  }
  const mayus = (x: string) => /^[A-Z]/.test(x)
  const esAsync = (n: { modifiers?: readonly Node[] }) => !!n.modifiers?.some((x) => x.kind === T.SyntaxKind.AsyncKeyword)
  const conJsx = (n: Node): boolean => {
    let si = false
    const ver = (x: Node) => {
      if (T.isJsxElement(x) || T.isJsxSelfClosingElement(x) || T.isJsxFragment(x)) si = true
      else if (!si) T.forEachChild(x, ver)
    }
    ver(n)
    return si
  }
  const ver = (n: Node) => {
    if ((T.isImportDeclaration(n) || T.isExportDeclaration(n)) && n.moduleSpecifier && T.isStringLiteral(n.moduleSpecifier)) {
      spec(n.moduleSpecifier)
      const de = n.moduleSpecifier.text
      if (T.isImportDeclaration(n) && (de === 'next/font/google' || de.startsWith('geist/font')) && n.importClause?.namedBindings && T.isNamedImports(n.importClause.namedBindings))
        for (const e of n.importClause.namedBindings.elements) {
          const ejes = new RegExp(`\\b${e.name.text}\\(\\{[^}]*?axes:\\s*\\[([^\\]]*)\\]`).exec(m.codigo)?.[1]?.match(/\w+/g) ?? []
          letras.set((e.propertyName ?? e.name).text, ejes.map((x) => x.toLowerCase()).filter((x) => x !== 'wght'))
        }
      if (de === 'next/font/local') notas.push(`${destino(m.archivo)} carga una letra propia con next/font/local: declárala con @font-face en el CSS.`)
    } else if (T.isCallExpression(n) && n.expression.kind === T.SyntaxKind.ImportKeyword && n.arguments[0] && T.isStringLiteral(n.arguments[0])) spec(n.arguments[0])
    // componentes async de servidor
    if (T.isFunctionDeclaration(n) && esAsync(n) && n.body && conJsx(n.body) && (!n.name || mayus(n.name.text))) {
      puente.add('asincrono')
      const porDefecto = n.modifiers!.some((x) => x.kind === T.SyntaxKind.DefaultKeyword)
      const exporta = n.modifiers!.some((x) => x.kind === T.SyntaxKind.ExportKeyword)
      const ini = n.modifiers!.find((x) => x.kind === T.SyntaxKind.AsyncKeyword)!.getStart(f)
      const nombre = n.name?.text ?? 'Pagina'
      cs.push({ de: n.getStart(f), a: ini, por: `${exporta && !porDefecto ? 'export ' : ''}const ${nombre} = asincrono(` })
      cs.push({ de: n.getEnd(), a: n.getEnd(), por: `)${porDefecto ? `\nexport default ${nombre}` : ''}` })
    } else if (T.isVariableDeclaration(n) && T.isIdentifier(n.name) && mayus(n.name.text) && n.initializer && (T.isArrowFunction(n.initializer) || T.isFunctionExpression(n.initializer)) && esAsync(n.initializer) && conJsx(n.initializer.body)) {
      puente.add('asincrono')
      cs.push({ de: n.initializer.getStart(f), a: n.initializer.getStart(f), por: 'asincrono(' }, { de: n.initializer.getEnd(), a: n.initializer.getEnd(), por: ')' })
    } else if (T.isExportAssignment(n) && (T.isArrowFunction(n.expression) || T.isFunctionExpression(n.expression)) && esAsync(n.expression) && conJsx(n.expression.body)) {
      puente.add('asincrono')
      cs.push({ de: n.expression.getStart(f), a: n.expression.getStart(f), por: 'asincrono(' }, { de: n.expression.getEnd(), a: n.expression.getEnd(), por: ')' })
    }
    // el documento ya existe: <html>, <head> y <body> solo ponen sus clases
    if (T.isJsxOpeningElement(n) || T.isJsxClosingElement(n) || T.isJsxSelfClosingElement(n)) {
      const t = n.tagName.getText(f)
      const x = ({ html: 'Html', head: 'Head', body: 'Body' } as Record<string, string>)[t]
      if (x) {
        puente.add(x)
        cs.push({ de: n.tagName.getStart(f), a: n.tagName.getEnd(), por: x })
      }
      if (t === 'script' && /dangerouslySetInnerHTML/.test(n.getText(f))) notas.push(`${destino(m.archivo)} tenía un <script> escrito en la página (${n.getText(f).replace(/\s+/g, ' ').slice(0, 120)}). El navegador no lo deja correr así: haz lo mismo en src/puente/inicio.ts, que ya se carga antes que todo.`)
    }
    T.forEachChild(n, ver)
  }
  ver(f)
  let out = aplicar(m.codigo, cs)
  if (puente.size) out = out.replace(/^((?:\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*|["']use [a-z ]+["'];?)\s*)*)/, (x) => `${x}import { ${[...puente].sort().join(', ')} } from "@/puente/nucleo"\n`)
  return out
}

/** Un módulo del servidor que las páginas importan: los mismos nombres, por conectar. */
export function hueco(b: Lectura['frontera'][number], destino: (f: string) => string): string {
  const otros = b.nombres.filter((n) => n !== 'default' && n !== '*')
  return [
    `${HUECO}. Escríbelo de nuevo con estos mismos nombres, pidiendo los datos a /api con api() de @/lib/api.`,
    `// Cómo era: ${REFERENCIA}/${b.archivo}`,
    `// Lo usan: ${b.usan.slice(0, 6).map(destino).join(', ')}${b.usan.length > 6 ? ` y ${b.usan.length - 6} más` : ''}`,
    '/* eslint-disable */',
    `const falta = (que: string): any => new Proxy(() => {}, { get: (_, k) => (typeof k === "symbol" ? undefined : falta(\`\${que}.\${k}\`)), apply: () => { throw new Error(\`Falta conectar \${que}\`) } })`,
    ...otros.map((n) => `export const ${n}: any = falta("${n}")\nexport type ${n} = any`),
    ...b.tipos.filter((n) => n !== 'default' && n !== '*').map((n) => `export type ${n} = any`),
    ...(b.nombres.includes('default') ? ['export default falta("default") as any'] : []),
    ...(otros.length + b.tipos.length + Number(b.nombres.includes('default')) ? [] : ['export {}']),
    '',
  ].join('\n')
}

const id = (f: string) => `M${[...f].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36)}`
const ENTRAR = /^\/(login|log-in|signin|sign-in|iniciar-sesion|acceder|auth\/(login|signin|sign-in))$/
const REGISTRO = /^\/(register|signup|sign-up|crear-cuenta|auth\/(register|signup|sign-up))$/

/** src/page.tsx: cada página de la original en su misma dirección, con sus marcos. */
export function paginaRaiz(l: Lectura, destino: (f: string) => string, conServidor = true): string {
  const imp = (f: string) => `@/${sinExt(destino(f)).slice(4)}`
  const marcos = [...new Set(l.paginas.flatMap((p) => p.marcos))]
  const cargando = [...new Set(l.paginas.map((p) => p.cargando).filter((x): x is string => !!x))]
  const errores = [...new Set(l.paginas.map((p) => p.error).filter((x): x is string => !!x))]
  const nombresDe = (p: Pagina) => [...p.ruta.matchAll(/:(\w+)/g)].map((m) => m[1]!).concat(p.ruta.endsWith('*') ? [/\[\[?\.\.\.([^\]]+)\]/.exec(p.archivo)?.[1] ?? '*'] : [])
  // cuánto de la dirección ocupa un marco: para useSelectedLayoutSegment
  const nivel = (f: string) => posix.dirname(f).split('/').slice(l.fuente ? 2 : 1).filter((s) => !/^\(.*\)$/.test(s)).length
  const el = (p: Pagina, como?: Record<string, string>) => p.marcos.reduceRight((hijo, m) => `<Marco de={${id(m)}} nivel={${nivel(m)}}>${hijo}</Marco>`, `<Pagina de={${id(p.archivo)}} orden={${JSON.stringify(nombresDe(p))}} ${como ? ` como={${JSON.stringify(como)}}` : ''} noExiste={<NoEsta />}${p.cargando ? ` Cargando={${id(p.cargando)}}` : ''}${p.error ? ` Falla={${id(p.error)}}` : ''} />`)
  const rutas = l.paginas.map((p) => `        <Route path=${JSON.stringify(p.ruta)} element={${el(p)}} />`)
  const alias = ([['/entrar', ENTRAR], ['/registro', REGISTRO]] as const).flatMap(([r, re]) => {
    const p = l.paginas.find((x) => re.test(x.ruta))
    return p && !l.paginas.some((x) => x.ruta === r) ? [`        <Route path="${r}" element={${el(p)}} />`] : []
  })
  // después de pagar, Puzel vuelve a /pago?pedido=…: si la original tiene su propia página de resultado, se usa esa
  const resultado = conServidor && !l.paginas.some((x) => x.ruta === '/pago') ? l.paginas.find((x) => RESULTADO.test(x.ruta)) : undefined
  if (resultado) {
    const pide = /searchParams[\s\S]{0,200}?\b(session_id|sessionId|order_id|orderId|order|payment_intent|checkout_id|paymentId|id)\b/.exec(l.modulos.get(resultado.archivo)!.codigo)?.[1]
    alias.push(`        <Route path="/pago" element={<LlegadaDelPago>${el(resultado, pide ? { [pide]: 'pedido' } : undefined)}</LlegadaDelPago>} />`)
  }
  return `/** Las páginas de la app original, cada una en su dirección de siempre. Las de cuentas de Puzel completan lo que falte. */
import "@/puente/inicio"
import { Route, Routes } from "react-router-dom"
${conServidor ? `import { rutasDeCuentas } from "@/base/cuentas"\n${resultado ? 'import { LlegadaDelPago } from "@/base/pago"\n' : ''}import { NoExiste } from "@/base/ui"` : 'const NoExiste = () => <main style={{ padding: 48 }}><h1>Esta página no existe</h1><a href="/">Volver al inicio</a></main>'}
import { Marco, Pagina, Puente } from "@/puente/nucleo"
${l.marcoRaiz ? `import Raiz from "${imp(l.marcoRaiz)}"\n` : ''}${[...marcos, ...cargando, ...errores].map((f) => `import ${id(f)} from "${imp(f)}"`).join('\n')}

${[...new Set([...l.paginas.map((p) => p.archivo), ...(l.noExiste ? [l.noExiste] : [])])].map((f) => `const ${id(f)} = () => import("${imp(f)}")`).join('\n')}
const NoEsta = () => ${l.noExiste ? `<Pagina de={${id(l.noExiste)}} noExiste={<NoExiste />} />` : '<NoExiste />'}

export default function Page() {
  const paginas = (
      <Routes>
${[...rutas, ...alias].join('\n')}
${conServidor ? '        {rutasDeCuentas}\n' : ''}        <Route path="*" element={<NoEsta />} />
      </Routes>
  )
  return <Puente>${l.marcoRaiz ? '<Marco de={Raiz} nivel={0}>{paginas}</Marco>' : '{paginas}'}</Puente>
}
`
}

const RESULTADO = /^\/((checkout|payment|order|pago|compra)\/)?(result|success|thank-?you|thanks|gracias|confirmation|order-confirmation|checkout-success|payment-success|completed?)$/
const KEBAB = (n: string) => n.replace(/_/g, '-').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
/** Letras pedidas a Google o a Vercel → paquetes de Fontsource, servidos por la propia app. */
export function letrasApp(nombres: string[]): { codigo: string; paquetes: [variable: string, normal: string][] } {
  const real = (n: string) => ({ GeistSans: 'Geist', GeistMono: 'Geist Mono' })[n] ?? n.replace(/_/g, ' ')
  const ns = [...new Set(nombres)].sort()
  return {
    codigo: `import { letra } from "./letras"\n${ns.map((n) => `export const ${n} = ${/^Geist(Sans|Mono)$/.test(n) ? `letra("${real(n)}", "${n === 'GeistMono' ? 'monospace' : 'sans-serif'}")({ variable: "--font-geist-${n === 'GeistMono' ? 'mono' : 'sans'}" })` : `letra("${real(n)}", "${/mono|code/i.test(n) ? 'monospace' : /serif|lora|playfair|merriweather|garamond|crimson|fraunces/i.test(n) && !/sans/i.test(n) ? 'serif' : 'sans-serif'}")`}`).join('\n')}\n`,
    paquetes: ns.map((n) => [`@fontsource-variable/${KEBAB(real(n).replace(/ /g, '_'))}`, `@fontsource/${KEBAB(real(n).replace(/ /g, '_'))}`]),
  }
}

/** Los nombres de color que usan las páginas de cuentas de Puzel, si la original no los trae. */
const NOMBRES_BASE: [string, string][] = [['background', 'Canvas'], ['foreground', 'CanvasText'], ['primary', 'CanvasText'], ['primary-foreground', 'Canvas'], ['muted-foreground', 'color-mix(in srgb, currentColor 72%, transparent)'], ['border', 'color-mix(in srgb, currentColor 22%, transparent)'], ['input', 'color-mix(in srgb, currentColor 35%, transparent)'], ['ring', 'currentColor'], ['destructive', '#b3261e']]
export function estilo(css: string, o: { config?: string; version: 3 | 4; letras: string[]; textoConfig: string }): string {
  const yaEsta = (n: string) => new RegExp(`--color-${n}\\b|["']?${n}["']?\\s*:`).test(css + o.textoConfig)
  const importes = [...css.matchAll(/^\s*@import[^;]+;\s*$/gm)].map((m) => m[0].trim()).filter((x) => !/["']tailwindcss(\/[\w-]+)?["']/.test(x))
  const cuerpo = css.replace(/^\s*@import[^;]+;\s*$/gm, '').replace(/^\s*@tailwind\s+\w+\s*;\s*$/gm, '').trim()
  const faltan = NOMBRES_BASE.filter(([n]) => !yaEsta(n))
  return [
    '@import "tailwindcss";',
    ...o.letras.map((p) => `@import "${p}";`),
    ...importes,
    ...(o.config ? [`@config "${o.config}";`] : []),
    cuerpo,
    ...(faltan.length ? ['', '/* Puzel: colores que usan las páginas de cuentas y que esta app no traía */', '@theme inline {', ...faltan.map(([n, v]) => `  --color-${n}: ${v};`), '}'] : []),
    '',
  ].join('\n')
}

export interface Copia {
  conservados: string[]
  huecos: string[]
  notas: string[]
  /** paquete → versión que pedía la original */
  paquetes: Record<string, string>
  letras: [string, string][]
  /** direcciones de imágenes de otros sitios que aparecen en el código */
  fotosAjenas: string[]
  fotosPropias: number
}
const MAX_PUBLICO = 60 * 1024 * 1024

export function copiar(l: Lectura, dir: string, conServidor = true): Copia {
  if (l.tipo !== 'next-app') throw new NoPuedo('Por ahora solo copio apps de Next.js.')
  const destino = destinos(l)
  const escribir = (rel: string, t: string | Buffer) => {
    const p = safeTarget(dir, rel)
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, t)
  }
  const letras = new Map<string, string[]>()
  const notas: string[] = []
  const deps = { ...l.pkg.devDependencies, ...l.pkg.dependencies }
  // puente
  for (const f of readdirSync(PLANTILLA)) escribir(`src/puente/${f}`, readFileSync(join(PLANTILLA, f)))
  escribir('src/puente/inicio.ts', '/** Lo que la original hacía antes de mostrar la página (por ejemplo, poner el tema guardado). */\nexport {}\n')
  // lo que se ve
  for (const f of l.conservar) {
    const m = l.modulos.get(f)!
    if (/\.(tsx?|jsx?|mjs)$/.test(f)) escribir(destino(f), adaptar(m, l, destino, letras, notas))
    else escribir(destino(f), readFileSync(join(l.raiz, f)))
  }
  const utiles = safeTarget(dir, 'src/lib/utils.ts')
  if (!existsSync(utiles)) escribir('src/lib/utils.ts', 'export {}\n')
  for (const b of l.frontera) escribir(destino(b.archivo), hueco(b, destino))
  escribir('src/page.tsx', paginaRaiz(l, destino, conServidor))
  const la = letrasApp([...letras.keys()])
  // con ejes propios (ancho, inclinación…) la letra viene en otro archivo
  const hojas = la.paquetes.map(([v], i) => { const e = letras.get([...letras.keys()].sort()[i]!)!; return e.length ? `${v}/${e.length === 1 ? e[0] : 'full'}.css` : v })
  escribir('src/puente/letras-app.ts', letras.size ? la.codigo : 'export {}\n')
  // estilos: el que trae Tailwind es la raíz
  const config = ['tailwind.config.ts', 'tailwind.config.js', 'tailwind.config.cjs', 'tailwind.config.mjs'].find((f) => existsSync(join(l.raiz, f)))
  const tw = deps.tailwindcss ? (Number(/\d+/.exec(deps.tailwindcss)?.[0] ?? 4) >= 4 ? 4 : 3) : null
  const textoConfig = config ? readFileSync(join(l.raiz, config), 'utf8') : ''
  const raizCss = l.estilos.find((f) => /@tailwind\s|@import\s+["']tailwindcss/.test(readFileSync(join(l.raiz, f), 'utf8')))
  let configNueva: string | undefined
  if (config && raizCss) {
    configNueva = /module\.exports|require\(/.test(textoConfig) && /\.js$/.test(config) ? 'tailwind.config.cjs' : config
    escribir(configNueva, textoConfig)
  }
  if (raizCss && tw) {
    const d = destino(raizCss)
    escribir(d, estilo(readFileSync(join(l.raiz, raizCss), 'utf8'), { version: tw, letras: hojas, textoConfig, ...(configNueva ? { config: posix.relative(posix.dirname(d), configNueva) } : {}) }))
    escribir('src/index.css', '/* Los estilos son los de la app original y los carga su layout. */\n')
  } else {
    // sin Tailwind: solo las clases que usan las páginas de cuentas, sin tocar los estilos de la original
    escribir('src/index.css', ['@layer theme, utilities;', '@import "tailwindcss/theme.css" layer(theme);', '@import "tailwindcss/utilities.css" layer(utilities);', ...hojas.map((v) => `@import "${v}";`), '@theme inline {', ...NOMBRES_BASE.map(([n, v]) => `  --color-${n}: ${v};`), '}', ''].join('\n'))
  }
  for (const f of l.estilos) if (f !== raizCss && /@apply|theme\(/.test(readFileSync(join(l.raiz, f), 'utf8')) && raizCss) {
    const d = destino(f)
    escribir(d, `@reference "${posix.relative(posix.dirname(d), destino(raizCss)).replace(/^(?!\.)/, './')}";\n${readFileSync(join(l.raiz, f), 'utf8')}`)
  }
  // paquetes de lo que se ve, con la versión que usaba la original (menos los que Puzel ya trae)
  const paquetes: Record<string, string> = {}
  const pide = [...l.paquetes.filter((s) => !NEXT[s] && !/^(geist|@vercel\/(analytics|speed-insights))(\/|$)/.test(s)).map(nombrePaquete), ...[...textoConfig.matchAll(/(?:require\(|from\s+)["']([^"'.][^"']*)["']/g)].map((m) => nombrePaquete(m[1]!)), ...(raizCss ? [...readFileSync(join(l.raiz, raizCss), 'utf8').matchAll(/@(?:import|plugin)\s+["']([^"'.][^"']*)["']/g)].map((m) => nombrePaquete(m[1]!)) : [])]
  for (const p of new Set(pide)) {
    const v = deps[p]
    if (p === 'tailwindcss' || p === 'server-only') continue
    if (!v) notas.push(`Las páginas usan el paquete «${p}», que la original no declaraba.`)
    else if (/^(file|link|workspace|git|https?|github):/.test(v)) notas.push(`El paquete «${p}» venía de una dirección propia (${v}): reemplázalo por algo equivalente.`)
    else paquetes[p] = v
    const t = deps[`@types/${p.replace(/^@/, '').replace('/', '__')}`]
    if (t) paquetes[`@types/${p.replace(/^@/, '').replace('/', '__')}`] = t
  }
  // archivos públicos
  const pub = join(l.raiz, 'public')
  let fotosPropias = 0
  if (existsSync(pub)) {
    const fs = archivos(pub)
    if (fs.reduce((a, f) => a + statSync(join(pub, f)).size, 0) > MAX_PUBLICO) notas.push('La carpeta public pesa mucho: copié solo lo que nombran las páginas.')
    const nombra = (f: string) => l.conservar.some((c) => l.modulos.get(c)!.codigo.includes(f))
    const pesa = notas.some((n) => n.startsWith('La carpeta public'))
    for (const f of fs) if (!pesa || nombra(f)) {
      if (f === 'robots.txt') continue
      escribir(`public/${f}`, readFileSync(join(pub, f)))
      if (/\.(jpe?g|png|webp|avif)$/i.test(f)) fotosPropias++
    }
  }
  // de referencia para quien conecta: solo el servidor, y nunca instrucciones para asistentes
  const cola = [...l.frontera.map((b) => b.archivo), ...l.llamadas.map((c) => c.archivo).filter((x): x is string => !!x)]
  const vistos = new Set<string>()
  while (cola.length && vistos.size < 120) {
    const f = cola.shift()!
    if (vistos.has(f) || l.conservar.includes(f) || !existsSync(join(l.raiz, f))) continue
    vistos.add(f)
    escribir(`${REFERENCIA}/${f}`, readFileSync(join(l.raiz, f)))
    const m = l.modulos.get(f)
    if (m) cola.push(...m.propios.map((p) => p.a))
  }
  for (const f of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'license']) if (existsSync(join(l.raiz, f))) cpSync(join(l.raiz, f), safeTarget(dir, `${REFERENCIA}/${f}`))
  const todo = l.conservar.map((f) => l.modulos.get(f)!.codigo).join('\n')
  const fotosAjenas = [...new Set([...todo.matchAll(/https?:\/\/[^\s"'`)\\]+?\.(?:jpe?g|png|webp|avif)[^\s"'`)\\]*|https?:\/\/(?:images\.unsplash\.com|picsum\.photos|res\.cloudinary\.com|images\.pexels\.com)\/[^\s"'`)\\]+/g)].map((m) => m[0]))]
  return { conservados: l.conservar.map(destino), huecos: l.frontera.map((b) => destino(b.archivo)), notas: [...new Set(notas)], paquetes, letras: la.paquetes, fotosAjenas, fotosPropias }
}

/** La configuración de la app nueva acepta el código de la original tal como viene. */
export function ajustarConfig(dir: string, l: Lectura) {
  const tc = safeTarget(dir, 'tsconfig.json')
  const c = JSON.parse(readFileSync(tc, 'utf8')) as { compilerOptions: Record<string, unknown> }
  Object.assign(c.compilerOptions, { allowJs: true, checkJs: false, allowImportingTsExtensions: true, noUnusedLocals: false, noUnusedParameters: false })
  try {
    const o = (ts().parseConfigFileTextToJson('tsconfig.json', readFileSync(join(l.raiz, 'tsconfig.json'), 'utf8')).config as { compilerOptions?: Record<string, unknown> } | undefined)?.compilerOptions
    if (o?.strict === false || o?.strict === undefined) Object.assign(c.compilerOptions, { strict: !!o?.strict, ...(o?.strictNullChecks !== undefined ? { strictNullChecks: o.strictNullChecks } : {}) })
  } catch {}
  writeFileSync(tc, `${JSON.stringify(c, null, 2)}\n`)
  const vc = safeTarget(dir, 'vite.config.ts')
  const v = readFileSync(vc, 'utf8')
  if (!v.includes('process.env')) writeFileSync(vc, v.replace(/defineConfig\(\{/, "defineConfig({\n  define: { 'process.env': 'globalThis.__puzelEntorno' },"))
  const mt = safeTarget(dir, 'src/main.tsx')
  const m = readFileSync(mt, 'utf8')
  if (!m.includes('puente/entorno')) writeFileSync(mt, `import "./puente/entorno"\n${m}`)
}
