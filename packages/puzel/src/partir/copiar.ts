/**
 * Copia a una app nueva de Puzel todo lo que se ve de una app ajena, sin IA: páginas, componentes, estilos y letras
 * quedan como estaban; lo propio de Next.js pasa por adaptadores (plantillas/next/puente). Lo que toca el servidor queda
 * como un hueco con los mismos nombres («por conectar»), para que compile y se sepa exactamente qué falta.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Node } from 'typescript'
import { safeTarget } from '../add'
import { parse, ts } from '../ast'
import { archivos, leerModulo, nombrePaquete, paqueteDeServidor, resolver, type Lectura, type Modulo, type Pagina } from './leer'

const PLANTILLA = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'plantillas', 'next', 'puente')
export const HUECO = '// PUZEL: por conectar'
export const REFERENCIA = '.puzel/original'

function tieneJsx(archivo: string, codigo: string): boolean {
  if (!/<[A-Za-z>]/.test(codigo)) return false
  const T = ts()
  let si = false
  const ver = (n: Node) => {
    if (T.isJsxElement(n) || T.isJsxSelfClosingElement(n) || T.isJsxFragment(n)) si = true
    else if (!si) T.forEachChild(n, ver)
  }
  ver(parse(`${archivo}x`, codigo))
  return si
}
/** Dónde queda en la app nueva cada archivo de la original. */
export function destinos(l: Lectura): (f: string) => string {
  const ocupados: Record<string, string> = { 'src/lib/api.ts': 'src/lib/api-app.ts', 'src/page.tsx': 'src/page-app.tsx', 'src/lib/api.tsx': 'src/lib/api-app.tsx', 'src/main.tsx': 'src/main-app.tsx', 'src/index.css': 'src/index-app.css', 'src/puzel.css': 'src/puzel-app.css' }
  // Next acepta páginas en .js; aquí, lo que dibuja va en .jsx
  const dibuja = new Map<string, boolean>()
  const conDibujo = (f: string) => {
    let r = dibuja.get(f)
    if (r === undefined) dibuja.set(f, (r = !!l.modulos.get(f) && tieneJsx(f, l.modulos.get(f)!.codigo)))
    return r
  }
  return (f0) => {
    const f = /\.js$/.test(f0) && conDibujo(f0) ? `${f0}x` : f0
    const d = l.fuente ? f : `src/${f.replace(/^src\//, '')}`
    const x = d.startsWith('src/') ? d : `src/${d}`
    // una carpeta src/lib/api/ de la original chocaría con src/lib/api.ts de Puzel («@/lib/api» llevaría al de Puzel)
    return x.startsWith('src/base/') ? x.replace('src/base/', 'src/base-app/') : x.startsWith('src/lib/api/') ? x.replace('src/lib/api/', 'src/lib/api-app/') : (ocupados[x] ?? x)
  }
}

const NEXT: Record<string, string> = {
  'next/link': 'next-link', 'next/image': 'next-image', 'next/legacy/image': 'next-image', 'next/navigation': 'next-navigation', 'next/dynamic': 'next-varios', 'next/cache': 'next-varios', 'next/server': 'next-varios',
  'next/headers': 'next-varios', 'next/script': 'next-script', next: 'next-varios', 'next/font/google': 'letras-app', 'geist/font/sans': 'letras-app', 'geist/font/mono': 'letras-app', 'geist/font': 'letras-app',
  'next/router': 'next-router', 'next/head': 'next-head', 'next/error': 'next-error', 'next/app': 'next-varios', 'next/document': 'next-varios', 'next/amp': 'next-varios', 'next/compat/router': 'next-router',
  '@t3-oss/env-nextjs': 'env', '@t3-oss/env-core': 'env',
  'next/font/local': 'letras', 'next-international/client': 'next-international', 'next-international/server': 'next-international',
  '@vercel/analytics/react': 'next-varios', '@vercel/analytics/next': 'next-varios', '@vercel/analytics': 'next-varios', '@vercel/speed-insights/next': 'next-varios', '@vercel/speed-insights/react': 'next-varios', '@vercel/speed-insights': 'next-varios',
}
const sinExt = (f: string) => f.replace(/\.(tsx?|jsx?|mjs)$/, '').replace(/\/index$/, '')

export interface Cambio { de: number; a: number; por: string }
export const aplicar = (codigo: string, cs: Cambio[]) => [...cs].sort((x, y) => y.de - x.de || y.a - x.a).reduce((t, c) => t.slice(0, c.de) + c.por + t.slice(c.a), codigo)

/** Una hoja de estilos: lo que trae de otras carpetas se nombra desde donde quedó (Vite no conoce los alias dentro del CSS). */
export function adaptarCss(m: Modulo, destino: (f: string) => string, codigo = m.codigo): string {
  const aqui = posix.dirname(destino(m.archivo))
  // una hoja que no vino con la app (la armaba otra herramienta): sin ella, la página igual se ve
  let out = m.perdidos.reduce((t, x) => t.replace(new RegExp(`^\\s*@import\\s+(?:url\\()?\\s*["']${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']\\)?[^;\\n]*;?\\s*$`, 'gm'), `/* Puzel: «${x.replace(/\*\//g, '')}» no venía con la app */`), codigo)
  // «../../node_modules/@tailwindcss/typography»: un paquete nombrado por la carpeta donde quedaba instalado; aquí, por su nombre
  out = out.replace(/(@(?:import|plugin|reference)\s+["'])(?:\.{1,2}\/)+(?:[\w.-]+\/)*node_modules\/([^"']+)(["'])/g, '$1$2$3')
  // Tailwind 4 ya no tiene las clases de opacidad aparte (bg-opacity-25): dentro de @apply se quitan, el color queda igual
  out = out.replace(/(@apply\s[^;{}]*)/g, (x) => x.replace(/\s(?:[\w-]+:)*(?:bg|text|border|divide|placeholder|ring)-opacity-[\w.[\]]+/g, ''))
  for (const p of m.propios) {
    const nuevo = posix.relative(aqui, destino(p.a)).replace(/^(?!\.)/, './')
    const viejo = p.texto.startsWith('.') ? posix.normalize(posix.join(aqui, p.texto)) : ''
    if (viejo && viejo === destino(p.a)) continue
    const e = p.texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    out = out.replace(new RegExp(`((?:@(?:import|reference|plugin|use|forward)\\s+(?:url\\()?\\s*|url\\(\\s*)["']?)${e}(?=["')\\s?#])`, 'g'), `$1${nuevo}`)
  }
  return out
}

/** Un archivo que se conserva: solo cambian de dónde importa y quién espera los datos. */
export function adaptar(m: Modulo, l: Lectura, destino: (f: string) => string, letras: Map<string, string[]>, notas: string[], sinPaquete = new Map<string, string>()): string {
  if (!/\.(tsx?|jsx?|mjs)$/.test(m.archivo)) return m.codigo
  const T = ts()
  const f = parse(m.archivo, m.codigo)
  const cs: Cambio[] = []
  const puente = new Set<string>()
  const spec = (n: Node & { text: string }) => {
    const s = n.text
    const poner = (x: string) => cs.push({ de: n.getStart(f) + 1, a: n.getEnd() - 1, por: x })
    if (NEXT[s]) return poner(`@/puente/${NEXT[s]}`)
    if (/^geist\/font(\/|$)/.test(s)) return poner('@/puente/letras-app')
    if (s === 'next-intl/server' && intl(l)) return poner('@/puente/next-intl-servidor')
    if (sinPaquete.has(s)) return poner(sinPaquete.get(s)!)
    // una app de Vite se dibujaba sola en su archivo de partida: ese dibujo lo recibe la página de Puzel
    if (l.tipo === 'vite' && (s === 'react-dom/client' || (s === 'react-dom' && m.archivo === l.entrada))) return poner('@/puente/raiz')
    const con = m.contenidos.find((x) => x.texto === s)
    if (con) return poner(posix.relative(posix.dirname(destino(m.archivo)), con.a))
    if ((s === '@prisma/client' || m.prismas?.includes(s)) && l.prisma) return poner('@/puente/prisma-tipos')
    // la base de Puzel usa zod 4, que trae la 3 adentro para el código escrito con ella
    if (s === 'zod' && /^\D*3\b/.test(l.pkg.dependencies?.zod ?? '')) return poner('zod/v3')
    if (m.perdidos.includes(s)) notas.push(`${destino(m.archivo)} importa ${/^[\w@~#./-]{1,120}$/.test(s) ? `«${s}»` : 'un archivo'}, que no venía con la app.`)
    const fa = m.faltan?.find((x) => x.texto === s)
    // con su terminación: «x.generated» parecería ya tener una
    if (fa) return poner(`@/${destino(`${fa.a}.ts`).slice(4)}`)
    if (/^next\/dist\//.test(s)) return poner('@/puente/next-resto')
    if (/^next\//.test(s)) return void notas.push(`${destino(m.archivo)} usa «${s}», que no tiene adaptador: reemplázalo por algo equivalente.`)
    const p = m.propios.find((x) => x.texto === s)
    if (!p) return
    const d = destino(p.a)
    // si el mismo texto sigue llevando al mismo archivo, no se toca
    const lleva = s.startsWith('.') ? posix.join(posix.dirname(destino(m.archivo)), s) : s.startsWith('@/') ? `src/${s.slice(2)}` : ''
    // archivos de texto que Next cargaba con un «loader» (.bib, .txt, .yaml…): en Vite llegan como texto con ?raw
    if (!s.includes('?') && (RAW.test(d) || (/\.mdx?$/.test(d) && !usaMdx(l)))) return poner(`@/${d.slice(4)}?raw`)
    // «./Widget.js» que pasó a Widget.jsx: con la terminación escrita, hay que cambiarla
    if (lleva && sinExt(lleva) === sinExt(d) && !(/\.\w+$/.test(s) && posix.extname(s) !== posix.extname(d))) return
    // «./logo.svg?react»: lo que va después del ? también es parte de lo que pide
    // «@/sanity.config» o «x.generated»: sin terminación, Vite creería que .config ya es una
    poner(`@/${/\.(tsx?|jsx?|mjs)$/.test(d) && !/\.[\w-]+$/.test(posix.basename(sinExt(d))) ? sinExt(d).slice(4) : d.slice(4)}${/\?[\w&=.-]*$/.exec(s)?.[0] ?? ''}`)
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
      // «import X from "paquete"» de un paquete hecho a la antigua (CommonJS): Next entrega X, Vite a veces { default: X }
      const c = T.isImportDeclaration(n) ? n.importClause : undefined
      if (c?.name && !c.isTypeOnly && !/^(\.|@\/|~\/|#|react($|\/|-dom)|next($|\/)|geist\/)/.test(de) && !NEXT[de] && !sinPaquete.has(de) && !m.propios.some((x) => x.texto === de) && !m.contenidos.some((x) => x.texto === de) && !m.faltan?.some((x) => x.texto === de) && !m.prismas?.includes(de) && de !== '@prisma/client' && !/\.\w+$|\?/.test(de)) {
        const x = c.name.text
        const b = c.namedBindings
        cs.push({ de: c.getStart(f), a: c.getEnd(), por: `* as __pz_${x}` })
        cs.push({ de: n.getEnd(), a: n.getEnd(), por: `${b && T.isNamedImports(b) ? `\nimport ${b.getText(f)} from ${JSON.stringify(de)}` : ''}${b && T.isNamespaceImport(b) ? `\nimport ${b.getText(f)} from ${JSON.stringify(de)}` : ''}\nconst ${x} = deDefecto(__pz_${x})` })
        puente.add('deDefecto')
      }
      if (T.isImportDeclaration(n) && (de === 'next/font/google' || de.startsWith('geist/font')) && n.importClause?.namedBindings && T.isNamedImports(n.importClause.namedBindings))
        for (const e of n.importClause.namedBindings.elements) {
          const ejes = new RegExp(`\\b${e.name.text}\\(\\{[^}]*?axes:\\s*\\[([^\\]]*)\\]`).exec(m.codigo)?.[1]?.match(/\w+/g) ?? []
          letras.set((e.propertyName ?? e.name).text, ejes.map((x) => x.toLowerCase()).filter((x) => x !== 'wght'))
        }
    } else if (T.isCallExpression(n) && n.expression.kind === T.SyntaxKind.ImportKeyword && n.arguments[0] && T.isStringLiteral(n.arguments[0])) spec(n.arguments[0])
    else if (T.isCallExpression(n) && n.expression.kind === T.SyntaxKind.ImportKeyword && n.arguments[0] && T.isTemplateExpression(n.arguments[0]) && /^\.{1,2}\/.*\/$/.test(n.arguments[0].head.text)) {
      // import(`../messages/${x}.json`): la carpeta se nombra desde donde quedó cada una
      const h = n.arguments[0].head
      const carpeta = posix.join(posix.dirname(m.archivo), h.text)
      const nueva = `${posix.relative(posix.dirname(destino(m.archivo)), posix.dirname(destino(`${carpeta}x.json`)))}/`.replace(/^(?!\.)/, './')
      if (nueva !== h.text && !carpeta.startsWith('..')) cs.push({ de: h.getStart(f) + 1, a: h.getEnd() - 2, por: nueva })
    }
    // el TypeScript de ahora pregunta de qué memoria es; el de la original daba por hecho que de la normal
    if (T.isTypeReferenceNode(n) && n.typeName.getText(f) === 'Uint8Array' && !n.typeArguments) cs.push({ de: n.getEnd(), a: n.getEnd(), por: '<ArrayBuffer>' })
    // el archivo de una letra propia: Vite le pone su dirección final
    if (T.isPropertyAssignment(n) && T.isStringLiteral(n.initializer) && /^(src|path)$/.test(n.name.getText(f)) && m.codigo.includes('next/font/local')) {
      const a = m.propios.find((x) => x.texto === (n.initializer as unknown as { text: string }).text)
      if (a) cs.push({ de: n.initializer.getStart(f), a: n.initializer.getEnd(), por: `new URL(${JSON.stringify(posix.relative(posix.dirname(destino(m.archivo)), destino(a.a)).replace(/^(?!\.)/, './'))}, import.meta.url).href` })
    }
    // los artículos (MDX) venían como texto para ejecutar; aquí ya son parte del programa (scripts/contenido.mjs)
    if (l.contenido && T.isNewExpression(n) && n.expression.getText(f) === 'Function' && n.arguments?.length === 1) {
      puente.add('funcionDe')
      cs.push({ de: n.getStart(f), a: n.arguments[0]!.getStart(f), por: 'funcionDe(' })
    }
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
  const mdx = puente.delete('funcionDe')
  if (mdx) puente.add('')
  if (puente.size) out = out.replace(/^((?:\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*|["']use [a-z ]+["'];?)\s*)*)/, (x) => `${x}${mdx ? 'import { funcionDe } from "@/puente/mdx"\n' : ''}${[...puente].some(Boolean) ? `import { ${[...puente].filter(Boolean).sort().join(', ')} } from "@/puente/nucleo"\n` : ''}`)
  return out
}

/** Un módulo del servidor que las páginas importan: los mismos nombres, por conectar. */
export function hueco(b: Lectura['frontera'][number], destino: (f: string) => string): string {
  const otros = b.nombres.filter((n) => n !== 'default' && n !== '*')
  // en un archivo .js no caben los tipos
  if (/\.(jsx?|mjs)$/.test(b.archivo))
    return [
      `${HUECO}. Escríbelo de nuevo con estos mismos nombres, pidiendo los datos a /api con api() de @/lib/api.`,
      `// Cómo era: ${REFERENCIA}/${b.archivo}`,
      `// Lo usan: ${b.usan.slice(0, 6).map(destino).join(', ')}${b.usan.length > 6 ? ` y ${b.usan.length - 6} más` : ''}`,
      '/** @type {(que: string) => any} */',
      '// mientras no se conecta, todo lo de aquí está vacío: listas sin nada, textos en blanco, y lo que envuelve muestra lo de adentro',
      'const vacios = { map: () => [], filter: () => [], flatMap: () => [], slice: () => [], sort: () => [], reverse: () => [], concat: () => [], keys: () => [], values: () => [], entries: () => [], find: () => undefined, findIndex: () => -1, indexOf: () => -1, some: () => false, every: () => false, includes: () => false, has: () => false, forEach: () => {}, reduce: (_f, x) => x, join: () => "", toString: () => "", toFixed: () => "", toLocaleString: () => "", toJSON: () => null }',
      'const falta = (que, listo = false) => new Proxy(() => {}, { get: (_, k) => (k === "then" ? (listo ? undefined : (ok, mal) => Promise.resolve(falta(que, true)).then(ok, mal)) : k === Symbol.iterator ? () => [][Symbol.iterator]() : k === Symbol.toPrimitive ? () => "" : typeof k === "symbol" || k === "prototype" || k === "$$typeof" ? undefined : k === "length" ? 0 : Object.hasOwn(vacios, k) ? vacios[k] : falta(`${que}.${k}`)), apply: (_, __, a) => (console.warn(`Falta conectar ${que}`), a[0] && typeof a[0] === "object" && "children" in a[0] ? a[0].children : falta(que)), construct: () => falta(que) })',
      ...otros.map((n) => `export const ${n} = falta("${n}")`),
      ...(b.nombres.includes('default') ? ['export default falta("default")'] : otros.length ? [] : ['export {}']),
      '',
    ].join('\n')
  return [
    `${HUECO}. Escríbelo de nuevo con estos mismos nombres, pidiendo los datos a /api con api() de @/lib/api.`,
    `// Cómo era: ${REFERENCIA}/${b.archivo}`,
    `// Lo usan: ${b.usan.slice(0, 6).map(destino).join(', ')}${b.usan.length > 6 ? ` y ${b.usan.length - 6} más` : ''}`,
    '/* eslint-disable */',
    '// mientras no se conecta, todo lo de aquí está vacío: listas sin nada, textos en blanco, y lo que envuelve muestra lo de adentro',
    'const vacios: Record<string, unknown> = { map: () => [], filter: () => [], flatMap: () => [], slice: () => [], sort: () => [], reverse: () => [], concat: () => [], keys: () => [], values: () => [], entries: () => [], find: () => undefined, findIndex: () => -1, indexOf: () => -1, some: () => false, every: () => false, includes: () => false, has: () => false, forEach: () => {}, reduce: (_f: unknown, x: unknown) => x, join: () => "", toString: () => "", toFixed: () => "", toLocaleString: () => "", toJSON: () => null }',
    'const falta = (que: string, listo = false): any => new Proxy(() => {}, { get: (_, k) => (k === "then" ? (listo ? undefined : (ok?: (x: any) => unknown, mal?: (e: unknown) => unknown) => Promise.resolve(falta(que, true)).then(ok, mal)) : k === Symbol.iterator ? () => [][Symbol.iterator]() : k === Symbol.toPrimitive ? () => "" : typeof k === "symbol" || k === "prototype" || k === "$$typeof" ? undefined : k === "length" ? 0 : Object.hasOwn(vacios, k) ? vacios[k] : falta(`${que}.${k}`)), apply: (_, __, a: any[]) => (console.warn(`Falta conectar ${que}`), a[0] && typeof a[0] === "object" && "children" in a[0] ? a[0].children : falta(que)), construct: () => falta(que) })',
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
  const ranuras = l.ranuras.filter((r) => r.paginas.length || r.defecto)
  const conIdioma = (ruta: string) => (l.idiomas ? [ruta, ...l.idiomas.lista.map((i) => `/${i}${ruta === '/' ? '' : ruta}`)] : [ruta])
  const enRanura = (m: string) => {
    const rs = ranuras.filter((r) => r.marco === m)
    return rs.length ? ` ranuras={{ ${rs.map((r) => `${r.nombre}: <Ranura${r.defecto ? ` defecto={${id(r.defecto)}}` : ''} paginas={[${r.paginas.flatMap((p) => conIdioma(p.ruta).map((x) => `{ ruta: ${JSON.stringify(x)}, de: ${id(p.archivo)}, encima: ${p.encima} }`)).join(', ')}]} />`).join(', ')} }}` : ''
  }
  const el = (p: Pagina, como?: Record<string, string>) => p.marcos.reduceRight((hijo, m) => `<Marco de={${id(m)}} nivel={${nivel(m)}}${enRanura(m)}>${hijo}</Marco>`, `<Pagina de={${id(p.archivo)}} orden={${JSON.stringify(nombresDe(p))}} ${como ? ` como={${JSON.stringify(como)}}` : ''} noExiste={<NoEsta />}${p.cargando ? ` Cargando={${id(p.cargando)}}` : ''}${p.error ? ` Falla={${id(p.error)}}` : ''} />`)
  // en varios idiomas la misma página va en varias direcciones: se escribe una vez
  const una = (p: Pagina) => (l.idiomas ? `E${id(p.archivo)}` : el(p))
  const rutas = l.paginas.map((p) => `        <Route path=${JSON.stringify(p.ruta)} element={${una(p)}} />`)
  // cada idioma también tiene su dirección: /fr/about
  if (l.idiomas) rutas.push(`        {${JSON.stringify(l.idiomas.lista)}.map((x) => <Route key={x} path={\`/\${x}\`} element={<Idioma valor={{ ${l.idiomas.param}: x }} />}>`, ...l.paginas.map((p) => `          <Route ${p.ruta === '/' ? 'index' : `path=${JSON.stringify(p.ruta.slice(1))}`} element={${una(p)}} />`), '        </Route>)}')
  const encima = ranuras.flatMap((r) => r.paginas.filter((p) => p.encima).flatMap((p) => conIdioma(p.ruta)))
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
import { ${[...(l.idiomas ? ['Idioma'] : []), 'Marco', 'Pagina', 'Puente', ...(ranuras.length ? ['Ranura'] : []), 'useFondo'].join(', ')} } from "@/puente/nucleo"
${l.marcoRaiz ? (l.tipo === 'next-pages' ? `import { createContext, useContext, type ReactNode } from "react"\nimport AppOriginal from "${imp(l.marcoRaiz)}"\n// _app de la original recibe la página como «Component»: aquí es la que corresponde a la dirección\nconst HijoCtx = createContext<ReactNode>(null)\nconst Hijo = () => <>{useContext(HijoCtx)}</>\nconst Raiz = ({ children }: { children: ReactNode }) => <HijoCtx.Provider value={children}><AppOriginal Component={Hijo} pageProps={{}} /></HijoCtx.Provider>\n` : `import Raiz from "${imp(l.marcoRaiz)}"\n`) : ''}${[...marcos, ...cargando, ...errores].map((f) => `import ${id(f)} from "${imp(f)}"`).join('\n')}

${[...new Set([...l.paginas.map((p) => p.archivo), ...(l.noExiste ? [l.noExiste] : []), ...ranuras.flatMap((r) => [...(r.defecto ? [r.defecto] : []), ...r.paginas.map((p) => p.archivo)])])].map((f) => `const ${id(f)} = () => import("${imp(f)}")`).join('\n')}
const NoEsta = () => ${l.noExiste ? `<Pagina de={${id(l.noExiste)}} noExiste={<NoExiste />} />` : '<NoExiste />'}

${l.idiomas ? `${l.paginas.map((p) => `const ${una(p)} = ${el(p)}`).join('\n')}\n` : ''}
function Paginas() {
  // con una ventana encima, atrás se sigue viendo la página de donde se vino
  const fondo = useFondo()
  return (
      <Routes location={fondo ?? undefined}>
${[...rutas, ...alias].join('\n')}
${conServidor ? '        {rutasDeCuentas}\n' : ''}        <Route path="*" element={<NoEsta />} />
      </Routes>
  )
}
export default function Page() {
  return <Puente${encima.length ? ` encima={${JSON.stringify(encima)}}` : ''}${l.idiomas ? ` fijos={{ ${l.idiomas.param}: ${JSON.stringify(l.idiomas.defecto)} }}` : ''}>${l.marcoRaiz ? `<Marco de={Raiz} nivel={0}${enRanura(l.marcoRaiz)}><Paginas /></Marco>` : '<Paginas />'}</Puente>
}
`
}

const RESULTADO = /^\/((checkout|payment|order|pago|compra)\/)?(result|success|thank-?you|thanks|gracias|confirmation|order-confirmation|checkout-success|payment-success|completed?)$/
// next/font/google separa las palabras con _ («JetBrains_Mono»), Fontsource con guiones («jetbrains-mono»)
const KEBAB = (n: string) => n.replace(/[_\s]+/g, '-').toLowerCase()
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
  const importes = [...css.matchAll(/^\s*@import[^;]+;\s*$/gm)].map((m) => m[0].trim()).filter((x) => !/["']tailwindcss(\/[\w.-]+)*["']/.test(x))
  const cuerpo = css.replace(/^\s*@import[^;]+;\s*$/gm, '').replace(/^\s*@tailwind\s+\w+\s*;\s*$/gm, '')
    // la configuración la nombra Puzel desde donde quedó (puede haber cambiado de nombre: .js → .cjs)
    .replace(o.config ? /^\s*@config\s[^;]+;\s*$/gm : /$^/, '')
    .trim()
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

/**
 * Las versiones exactas que usaba la original, de su archivo de bloqueo (package-lock, pnpm-lock o yarn.lock): con «^4»
 * hoy se instalaría otra, y a veces ya no trae lo mismo (un ícono que se quitó, por ejemplo). Solo se leen.
 */
export function versionesFijas(raiz: string, deps: Record<string, string>): Map<string, string> {
  const out = new Map<string, string>()
  const ok = (v: string | undefined) => !!v && /^\d+\.\d+\.\d+[\w.+-]*$/.test(v)
  const leer = (f: string) => (existsSync(join(raiz, f)) && statSync(join(raiz, f)).size < 30e6 ? readFileSync(join(raiz, f), 'utf8') : '')
  const npm = leer('package-lock.json')
  if (npm) try {
    const j = JSON.parse(npm) as { packages?: Record<string, { version?: string }>; dependencies?: Record<string, { version?: string }> }
    for (const n of Object.keys(deps)) {
      const v = j.packages?.[`node_modules/${n}`]?.version ?? j.dependencies?.[n]?.version
      if (ok(v)) out.set(n, v!)
    }
  } catch {}
  const pnpm = leer('pnpm-lock.yaml')
  if (pnpm) for (const n of Object.keys(deps)) {
    if (out.has(n)) continue
    const e = n.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
    const v = new RegExp(`\\n\\s+'?${e}'?:\\s*\\n\\s+specifier:[^\\n]*\\n\\s+version:\\s*'?(\\d[^\\s('"]*)`).exec(pnpm)?.[1]
    if (ok(v)) out.set(n, v!)
  }
  const yarn = leer('yarn.lock')
  if (yarn) for (const [n, r] of Object.entries(deps)) {
    if (out.has(n)) continue
    const e = `${n}@${r}`.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
    const v = new RegExp(`(?:^|\\n)[^\\n]*"?${e}"?[^\\n]*:\\n\\s+version:?\\s+"?([^"\\s]+)`).exec(yarn)?.[1]
    if (ok(v)) out.set(n, v!)
  }
  return out
}

/** Paquetes muy usados que una app a veces importa sin declarar: solo estos se instalan sin que la original los nombre. */
export const CONOCIDOS = /^(xlsx|moment|dayjs|date-fns|lodash|lodash-es|clsx|classnames|uuid|nanoid|zod|axios|swr|@tanstack\/react-query|@tanstack\/react-table|lucide-react|react-icons|framer-motion|motion|recharts|chart\.js|react-chartjs-2|tailwind-merge|class-variance-authority|sonner|react-hot-toast|react-markdown|remark-gfm|cmdk|vaul|next-themes|zustand|jotai|immer|react-hook-form|@hookform\/resolvers|embla-carousel-react|react-day-picker|input-otp|react-resizable-panels|@radix-ui\/react-[a-z-]+|@heroicons\/react|@headlessui\/react|qrcode\.react|papaparse|marked|dompurify|highlight\.js|prismjs|katex|tw-animate-css|tailwindcss-animate)$/

export interface Copia {
  conservados: string[]
  huecos: string[]
  notas: string[]
  /** paquete → versión que pedía la original */
  paquetes: Record<string, string>
  /** los que usan las páginas sin versión que sirva: se prueban uno por uno con la publicada */
  sueltos: string[]
  letras: [string, string][]
  /** direcciones de imágenes de otros sitios que aparecen en el código */
  fotosAjenas: string[]
  fotosPropias: number
}
const MAX_PUBLICO = 60 * 1024 * 1024

export function copiar(l: Lectura, dir: string, conServidor = true): Copia {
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
  if (l.prisma) escribir('src/puente/prisma-tipos.ts', tiposPrisma(l.prisma))
  escribir('src/puente/idiomas.ts', `/** Los idiomas de la app original. El principal va sin prefijo en la dirección. */\nexport const idiomas: string[] = ${JSON.stringify(l.idiomas?.lista ?? [])}\nexport const principal = ${JSON.stringify(l.idiomas?.defecto ?? 'es')}\n`)
  if (l.idiomas) notas.push(`La app tiene sus páginas en varios idiomas (${l.idiomas.lista.join(', ')}). El principal es «${l.idiomas.defecto}», y sus textos quedan en español: si hay un selector de idioma, ese se llama «Español».`)
  if (l.contenido) ponerContenido(l, dir, escribir)
  escribir('src/puente/inicio.ts', '/** Lo que la original hacía antes de mostrar la página (por ejemplo, poner el tema guardado). */\nexport {}\n')
  // lo que se ve
  // paquetes que no se pueden traer sin riesgo (de una dirección propia, o sin declarar y desconocidos): quedan vacíos
  // con los mismos nombres, para que la app arme y se vea; la nota dice cuáles reemplazar
  const sinPaquete = new Map<string, string>()
  const usos = new Map<string, { nombres: Set<string>; tipos: Set<string> }>()
  for (const f of l.conservar) for (const [spec, u] of Object.entries(l.modulos.get(f)!.usos ?? {})) {
    const n = nombrePaquete(spec)
    const v = deps[n]
    if (NEXT[spec] || /^(next|react|react-dom|tailwindcss)(\/|$)/.test(spec) || /\.css$/.test(spec) || (spec === '@prisma/client' && l.prisma) || (spec === 'next-intl/server' && intl(l))) continue
    // también lo del servidor (base de datos, sesión de Clerk…) que nombra una página conservada: lo conecta la IA
    const propio = paqueteDeServidor(spec) || (v ? /^(git|https?|github|git\+\w+|bitbucket|gitlab|file|link|workspace|portal):/.test(v) || /^[\w.-]+\/[\w.-]+(#.*)?$/.test(v) : !CONOCIDOS.test(n))
    if (!propio) continue
    const x = usos.get(spec) ?? { nombres: new Set<string>(), tipos: new Set<string>() }
    for (const a of u.nombres) x.nombres.add(a)
    for (const a of u.tipos) x.tipos.add(a)
    usos.set(spec, x)
  }
  for (const [spec, u] of usos) {
    const rel = `src/puente/sin-paquete/${spec.replace(/^@/, '').replace(/[^\w.-]+/g, '-')}.ts`
    sinPaquete.set(spec, `@/${rel.slice(4, -3)}`)
    const v = deps[nombrePaquete(spec)]
    if (paqueteDeServidor(spec)) notas.push(`${spec} es del servidor: quedó vacío en ${rel}; conéctalo con lo de Puzel.`)
    else notas.push(v ? `El paquete «${nombrePaquete(spec)}» venía de una dirección propia (${v.slice(0, 120)}): quedó vacío en ${rel}; reemplázalo por algo equivalente.` : `Las páginas usan el paquete «${nombrePaquete(spec)}», que la original no declaraba: quedó vacío en ${rel}; reemplázalo por algo equivalente.`)
    escribir(rel, hueco({ archivo: rel, nombres: [...u.nombres], tipos: [...u.tipos].filter((t) => !u.nombres.has(t)), usan: [] }, (f) => f).replace(/^\/\/ Cómo era: .*$/m, `// Era el paquete «${spec}», que no se pudo traer de forma segura: reemplázalo por algo equivalente.`))
  }
  for (const f of l.conservar) {
    const m = l.modulos.get(f)!
    if (/\.(tsx?|jsx?|mjs)$/.test(f)) escribir(destino(f), adaptar(m, l, destino, letras, notas, sinPaquete))
    else if (/\.(css|s[ac]ss|less)$/.test(f)) escribir(destino(f), adaptarCss(m, destino))
    else escribir(destino(f), readFileSync(join(l.raiz, f)))
  }
  const cfgIntl = intl(l)
  if (cfgIntl) escribir('src/puente/next-intl-servidor.ts', readFileSync(join(PLANTILLA, '..', 'next-intl-servidor.ts'), 'utf8').replace('CONFIGURACION', `@/${sinExt(destino(cfgIntl)).slice(4)}`))
  // src/lib/utils/ de la original (con index): el utils.ts de Puzel taparía esa carpeta; su cn pasa a vivir adentro
  const indice = l.conservar.map(destino).find((f) => /^src\/lib\/utils\/index\.[tj]sx?$/.test(f))
  if (indice && !l.conservar.map(destino).includes('src/lib/utils.ts') && existsSync(safeTarget(dir, 'src/lib/utils.ts'))) {
    const nuestro = readFileSync(safeTarget(dir, 'src/lib/utils.ts'), 'utf8')
    rmSync(safeTarget(dir, 'src/lib/utils.ts'))
    escribir('src/lib/utils/puzel.ts', nuestro)
    const t = readFileSync(safeTarget(dir, indice), 'utf8')
    if (/export\s+(const|function)\s+cn\b|export\s*\{[^}]*\bcn\b/.test(nuestro) && !/\bcn\b/.test(t)) escribir(indice, `${t}\nexport { cn } from "./puzel"\n`)
  }
  const utiles = safeTarget(dir, 'src/lib/utils.ts')
  if (!existsSync(utiles) && !indice) escribir('src/lib/utils.ts', 'export {}\n')
  for (const b of l.frontera) escribir(destino(b.archivo), hueco(b, destino))
  // un .json que armaba otra herramienta y no vino: vacío, para que la app arme
  for (const f of l.conservar) for (const x of l.modulos.get(f)!.perdidos) {
    if (!/\.json$/.test(x)) continue
    const a = posix.normalize(posix.join(posix.dirname(f), x))
    if (!x.startsWith('.') || a.startsWith('..')) continue
    if (!existsSync(safeTarget(dir, destino(a)))) (escribir(destino(a), '{}\n'), notas.push(`${destino(a)} lo armaba otra herramienta en la original: quedó vacío.`))
  }
  // lo que la original armaba con otra herramienta (artículos, clientes generados): los mismos nombres, vacíos
  for (const x of l.faltan) {
    const d = destino(`${x.a}.ts`)
    if (existsSync(safeTarget(dir, d))) continue
    escribir(d, hueco({ archivo: `${x.a}.ts`, nombres: x.nombres, tipos: x.tipos, usan: x.usan }, destino).replace(/^\/\/ Cómo era: .*$/m, '// La original lo armaba con otra herramienta al armar la app; no venía con ella.'))
    notas.push(`${d} lo armaba otra herramienta en la original y no venía con ella: quedó con los mismos nombres (${[...x.nombres, ...x.tipos].slice(0, 8).join(', ') || 'sin nombres'}), por llenar.`)
  }
  if (l.tipo === 'vite') {
    escribir('src/page.tsx', `/** La app original tal como se dibujaba en su archivo de partida (${l.entrada}). */\nimport "@/puente/inicio"\nimport "@/${sinExt(destino(l.entrada!)).slice(4)}"\nimport { useRaiz } from "@/puente/raiz"\n\nexport default function Page() {\n  return <>{useRaiz()}</>\n}\n`)
    if (conServidor) notas.push('La app original tiene sus propias direcciones; las de cuentas de Puzel (/entrar, /registro) se agregan a su router si hacen falta.')
    ponerCabeza(l, dir)
  } else escribir('src/page.tsx', paginaRaiz(l, destino, conServidor))
  const la = letrasApp([...letras.keys()])
  // con ejes propios (ancho, inclinación…) la letra viene en otro archivo
  const hojas = la.paquetes.map(([v], i) => { const e = letras.get([...letras.keys()].sort()[i]!)!; return e.length ? `${v}/${e.length === 1 ? e[0] : 'full'}.css` : v })
  escribir('src/puente/letras-app.ts', letras.size ? la.codigo : 'export {}\n')
  // estilos: el que trae Tailwind es la raíz
  const config = ['tailwind.config.ts', 'tailwind.config.js', 'tailwind.config.cjs', 'tailwind.config.mjs'].find((f) => existsSync(join(l.raiz, f)))
  const tw = deps.tailwindcss ? (Number(/\d+/.exec(deps.tailwindcss)?.[0] ?? 4) >= 4 ? 4 : 3) : null
  const textoConfig = config ? readFileSync(join(l.raiz, config), 'utf8') : ''
  const raizCss = l.estilos.find((f) => /@tailwind\s|@import\s+["']tailwindcss/.test(readFileSync(join(l.raiz, f), 'utf8')))
  const css = (f: string) => (l.modulos.get(f) ? adaptarCss(l.modulos.get(f)!, destino) : readFileSync(join(l.raiz, f), 'utf8'))
  let configNueva: string | undefined
  if (config && raizCss) {
    configNueva = /module\.exports|require\(/.test(textoConfig) && /\.js$/.test(config) ? 'tailwind.config.cjs' : config
    escribir(configNueva, configConSusArchivos(l, config, textoConfig, configNueva, destino, escribir))
  }
  if (raizCss && tw) {
    const d = destino(raizCss)
    escribir(d, estilo(css(raizCss), { version: tw, letras: hojas, textoConfig, ...(configNueva ? { config: posix.relative(posix.dirname(d), configNueva) } : {}) }))
    escribir('src/index.css', '/* Los estilos son los de la app original y los carga su layout. */\n')
  } else {
    // sin Tailwind: solo las clases que usan las páginas de cuentas, sin tocar los estilos de la original
    escribir('src/index.css', ['@layer theme, utilities;', '@import "tailwindcss/theme.css" layer(theme);', '@import "tailwindcss/utilities.css" layer(utilities);', ...hojas.map((v) => `@import "${v}";`), '@theme inline {', ...NOMBRES_BASE.map(([n, v]) => `  --color-${n}: ${v};`), '}', ''].join('\n'))
  }
  // las que la raíz ya trae con @import se arman dentro de ella: un @reference de vuelta daría una vuelta sin fin
  const enRaiz = new Set<string>()
  for (const pila = raizCss ? [raizCss] : []; pila.length; ) {
    const f = pila.pop()!
    if (enRaiz.has(f)) continue
    enRaiz.add(f)
    pila.push(...(l.modulos.get(f)?.propios ?? []).map((x) => x.a).filter((x) => /\.css$/.test(x)))
  }
  for (const f of l.estilos) if (!enRaiz.has(f) && /@apply|theme\(/.test(readFileSync(join(l.raiz, f), 'utf8')) && raizCss) {
    const d = destino(f)
    escribir(d, `@reference "${posix.relative(posix.dirname(d), destino(raizCss)).replace(/^(?!\.)/, './')}";\n${css(f)}`)
  }
  // paquetes de lo que se ve, con la versión que usaba la original (menos los que Puzel ya trae)
  const paquetes: Record<string, string> = {}
  const sueltos: string[] = []
  const fijas = versionesFijas(l.raiz, deps)
  const pide = [...l.paquetes.filter((s) => !NEXT[s] && !/^(geist|@vercel\/(analytics|speed-insights))(\/|$)/.test(s)).map(nombrePaquete), ...[...textoConfig.matchAll(/(?:require\(|from\s+)["']([^"'.][^"']*)["']/g)].map((m) => nombrePaquete(m[1]!)), ...(raizCss ? [...readFileSync(join(l.raiz, raizCss), 'utf8').matchAll(/@(?:import|plugin)\s+["']([^"'.][^"']*)["']/g)].map((m) => nombrePaquete(m[1]!)) : [])]
  if (l.contenido) pide.push('velite', ...[...readFileSync(join(l.raiz, l.contenido.config), 'utf8').matchAll(/(?:require\(|from\s+|import\s+)["']([^"'.][^"']*)["']/g)].map((m) => nombrePaquete(m[1]!)))
  for (const p of new Set(pide.filter((x) => ![...sinPaquete.keys()].some((k) => nombrePaquete(k) === x)))) {
    const v = p === '@hookform/resolvers' && /^\D*[1-4]\b/.test(deps[p] ?? '') && /^\D*3\b/.test(deps.zod ?? '') ? '^5.2.2' : deps[p] && fijas.get(p) && !/^(git|https?|github|file|link|workspace|portal)/.test(deps[p]!) ? fijas.get(p) : deps[p]
    if (p === 'tailwindcss' || p === 'server-only') continue
    // lo que no declaraba, o traía de una dirección propia, se prueba con la versión publicada (si no está, queda la nota)
    // lo que no declaraba se instala solo si es un paquete conocido (no cualquier nombre que aparezca en el código);
    // lo que traía de una dirección propia (git, https) no se cambia por otro con el mismo nombre: queda la nota
    if (!v) (CONOCIDOS.test(p) && sueltos.push(p), notas.push(`Las páginas usan el paquete «${p}», que la original no declaraba.`))
    // solo una versión del registro de npm, escrita como versión (1.2.3, ^1.2, ~1, >=2 <3, *): todo lo demás viene de
    // una dirección propia y no se cambia por otro paquete con el mismo nombre
    else if (/^[\w.^~<>=| *-]+$/.test(v) && !/latest|next|beta|canary/i.test(v)) paquetes[p] = v
    else notas.push(`El paquete «${p}» venía de una dirección propia (${v.slice(0, 120)}): reemplázalo por algo equivalente.`)
    const t = deps[`@types/${p.replace(/^@/, '').replace('/', '__')}`]
    if (t) paquetes[`@types/${p.replace(/^@/, '').replace('/', '__')}`] = t
  }
  // dibujos SVG usados como componentes («logo.svg?react»): Vite los entiende con el mismo agregado que usaba la original
  // estilos escritos en Sass o Less: Vite los arma si está la herramienta
  if (l.conservar.some((f) => /\.s[ac]ss$/.test(f))) paquetes.sass = deps.sass ?? '^1.80.0'
  if (l.conservar.some((f) => /\.less$/.test(f))) paquetes.less = deps.less ?? '^4.2.0'
  if (usaMdx(l)) paquetes['@mdx-js/rollup'] = deps['@mdx-js/rollup'] ?? '^3.1.0'
  if (usaSvgr(l)) paquetes['vite-plugin-svgr'] = deps['vite-plugin-svgr'] ?? '^4.3.0'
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
  return { conservados: l.conservar.map(destino), huecos: l.frontera.map((b) => destino(b.archivo)), notas: [...new Set(notas)], paquetes, sueltos, letras: la.paquetes, fotosAjenas, fotosPropias }
}

/** De la cabeza del index.html original: el título y las hojas, letras e ícono que pedía. */
function ponerCabeza(l: Lectura, dir: string) {
  const de = join(l.raiz, 'index.html')
  const a = safeTarget(dir, 'index.html')
  if (!existsSync(de) || !existsSync(a)) return
  const html = readFileSync(de, 'utf8')
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).filter((x) => /rel=["']?(stylesheet|preconnect|icon|shortcut icon|apple-touch-icon)["'\s>]/i.test(x) && /href=["'](https:\/\/|\/(?!\/))[^"'<>]*["']/i.test(x) && !/\son\w+=/i.test(x))
  const titulo = /<title>([^<]{0,200})<\/title>/i.exec(html)?.[1]
  let t = readFileSync(a, 'utf8')
  if (titulo) t = t.replace(/<title>[^<]*<\/title>/i, `<title>${titulo}</title>`)
  if (links.length) t = t.replace(/<\/head>/i, `    ${links.join('\n    ')}\n  </head>`)
  writeFileSync(a, t)
}

/** Artículos y textos en archivos: se copian con su herramienta, y cada vez que se arma la app se vuelven a leer. */
function ponerContenido(l: Lectura, dir: string, escribir: (rel: string, t: string | Buffer) => void) {
  const c = l.contenido!
  escribir(c.config, readFileSync(join(l.raiz, c.config)))
  const de = join(l.raiz, c.raiz)
  if (existsSync(de)) for (const f of archivos(de)) {
    // solo textos e imágenes, y nunca encima de algo que ya está
    if (/\.(mdx?|json|ya?ml|txt|csv|png|jpe?g|webp|avif|gif|svg)$/i.test(f) && !/(^|\/)\./.test(f) && !existsSync(safeTarget(dir, `${c.raiz}/${f}`))) escribir(`${c.raiz}/${f}`, readFileSync(join(de, f)))
  }
  escribir('scripts/contenido.mjs', readFileSync(join(PLANTILLA, '..', 'contenido.mjs'), 'utf8').replace('SALIDA', c.salida))
  escribir('src/puente/mdx-partes.ts', '// @ts-nocheck\nexport const partes = {}\n')
  const p = safeTarget(dir, 'package.json')
  const j = JSON.parse(readFileSync(p, 'utf8')) as { scripts?: Record<string, string> }
  const s = (j.scripts ??= {})
  s.contenido = 'velite build && node scripts/contenido.mjs'
  for (const k of ['dev', 'build']) if (s[k] && !s[k]!.includes('contenido')) s[k] = `npm run contenido && ${s[k]}`
  writeFileSync(p, `${JSON.stringify(j, null, 2)}\n`)
}
/** schema.prisma → tipos de TypeScript, con los mismos nombres que entregaba @prisma/client. */
export function tiposPrisma(esquema: string): string {
  const limpio = esquema.replace(/\/\/.*$/gm, '')
  const bloques = [...limpio.matchAll(/^\s*(model|type|enum)\s+(\w+)\s*\{([\s\S]*?)^\s*\}/gm)].map((m) => ({ clase: m[1]!, nombre: m[2]!, cuerpo: m[3]! }))
  const modelos = new Set(bloques.filter((b) => b.clase === 'model').map((b) => b.nombre))
  const TIPO: Record<string, string> = { String: 'string', Int: 'number', Float: 'number', Decimal: 'number', BigInt: 'number', Boolean: 'boolean', DateTime: 'Date', Json: 'unknown', Bytes: 'Uint8Array' }
  const campos = (c: string) => c.split('\n').flatMap((r) => {
    const m = /^\s*(\w+)\s+(\w+)(\[\])?(\?)?/.exec(r)
    // las relaciones no vienen en el tipo simple de Prisma
    if (!m || modelos.has(m[2]!)) return []
    return [`  ${m[1]}: ${TIPO[m[2]!] ?? m[2]}${m[3] ? '[]' : ''}${m[4] ? ' | null' : ''}`]
  })
  return [
    '/** Las tablas de la app original, como tipos. Salen de su schema.prisma. */',
    ...bloques.map((b) => {
      if (b.clase !== 'enum') return `export interface ${b.nombre} {\n${campos(b.cuerpo).join('\n')}\n}`
      const v = b.cuerpo.split('\n').map((x) => /^\s*(\w+)/.exec(x)?.[1]).filter(Boolean)
      return `export const ${b.nombre} = { ${v.map((x) => `${x}: "${x}"`).join(', ')} } as const\nexport type ${b.nombre} = (typeof ${b.nombre})[keyof typeof ${b.nombre}]`
    }),
    '',
  ].join('\n')
}

/**
 * La configuración de Tailwind puede traer otra («@repo/ui/tailwind.config», «./tema»): esos archivos vienen con ella,
 * en el mismo lugar que el resto de lo copiado, y se nombran desde donde quedó la configuración.
 */
function configConSusArchivos(l: Lectura, config: string, texto: string, nueva: string, destino: (f: string) => string, escribir: (rel: string, t: string | Buffer) => void): string {
  const vistos = new Set<string>()
  const traer = (f: string) => {
    if (vistos.has(f) || vistos.size > 30 || l.conservar.includes(f)) return
    vistos.add(f)
    const m = leerModulo(l.raiz, f, l.alias)
    let t = m.codigo
    for (const p of m.propios) {
      traer(p.a)
      if (!p.texto.startsWith('.')) t = t.replaceAll(`"${p.texto}"`, `"${posix.relative(posix.dirname(destino(f)), destino(p.a)).replace(/^(?!\.)/, './')}"`).replaceAll(`'${p.texto}'`, `'${posix.relative(posix.dirname(destino(f)), destino(p.a)).replace(/^(?!\.)/, './')}'`)
    }
    escribir(destino(f), t)
  }
  // Tailwind 4 ya no entrega por dentro flattenColorPalette (lo usan muchas configuraciones copiadas de Aceternity): va escrito aquí
  const PALETA = '((c) => { const f = (o) => Object.assign({}, ...Object.entries(o ?? {}).flatMap(([k, v]) => (v && typeof v === "object" ? Object.entries(f(v)).map(([n, x]) => ({ [n === "DEFAULT" ? k : `${k}-${n}`]: x })) : [{ [k]: v }]))); return f(c) })'
  let out = texto
    .replace(/import\s+(\w+)\s+from\s+["']tailwindcss\/lib\/util\/flattenColorPalette(?:\.js)?["'];?/g, `const $1 = ${PALETA};`)
    .replace(/require\(\s*["']tailwindcss\/lib\/util\/flattenColorPalette(?:\.js)?["']\s*\)/g, `(() => { const f = ${PALETA}; f.default = f; return f })()`)
  for (const x of texto.matchAll(/(?:require\(\s*|from\s+|import\s+)["']([^"']+)["']/g)) {
    const a = resolver(l.raiz, config, x[1]!, l.alias)
    if (!a) continue
    traer(a)
    out = out.replaceAll(`"${x[1]}"`, `"${posix.relative(posix.dirname(nueva), destino(a)).replace(/^(?!\.)/, './')}"`).replaceAll(`'${x[1]}'`, `'${posix.relative(posix.dirname(nueva), destino(a)).replace(/^(?!\.)/, './')}'`)
  }
  return out
}

/** La configuración de next-intl (i18n/request) que vino con la app, si la hay. */
const intl = (l: Lectura) => (l.pkg.dependencies?.['next-intl'] || l.pkg.devDependencies?.['next-intl'] ? l.conservar.find((f) => /^(src\/)?i18n(\/request)?\.[tj]sx?$/.test(f) && /getRequestConfig/.test(l.modulos.get(f)!.codigo)) : undefined)

const RAW = /\.(bib|txt|csv|tsv|ya?ml|graphql|gql|glsl|frag|vert|wgsl|xml|tex|toml)$/i
/** MDX como componentes (@next/mdx): Vite lo arma con @mdx-js/rollup */
const usaMdx = (l: Lectura) => !!['@next/mdx', '@mdx-js/loader', '@mdx-js/react', '@mdx-js/rollup'].some((n) => l.pkg.dependencies?.[n] || l.pkg.devDependencies?.[n]) && l.conservar.some((f) => /\.mdx?$/.test(f))

const usaSvgr = (l: Lectura) => l.conservar.some((f) => /\.svg\?react["']/.test(l.modulos.get(f)!.codigo))
/** La configuración de la app nueva acepta el código de la original tal como viene. */
export function ajustarConfig(dir: string, l: Lectura) {
  const tc = safeTarget(dir, 'tsconfig.json')
  const c = JSON.parse(readFileSync(tc, 'utf8')) as { compilerOptions: Record<string, unknown> }
  Object.assign(c.compilerOptions, { allowJs: true, checkJs: false, allowImportingTsExtensions: true, noUnusedLocals: false, noUnusedParameters: false, noImplicitAny: false })
  try {
    const o = (ts().parseConfigFileTextToJson('tsconfig.json', readFileSync(join(l.raiz, 'tsconfig.json'), 'utf8')).config as { compilerOptions?: Record<string, unknown> } | undefined)?.compilerOptions
    if (o?.strict === false || o?.strict === undefined) Object.assign(c.compilerOptions, { strict: !!o?.strict, ...(o?.strictNullChecks !== undefined ? { strictNullChecks: o.strictNullChecks } : {}) })
  } catch {}
  writeFileSync(tc, `${JSON.stringify(c, null, 2)}\n`)
  const vc = safeTarget(dir, 'vite.config.ts')
  const v = readFileSync(vc, 'utf8')
  let nv = v.includes('process.env') ? v : v.replace(/defineConfig\(\{/, "defineConfig({\n  define: { 'process.env': 'globalThis.__puzelEntorno' },")
  // paquetes que traen su parte para Next (nuqs, next-themes…) piden next/navigation por dentro: reciben los mismos adaptadores
  if (l.tipo !== 'vite' && !nv.includes('puente/next-navigation') && /alias:\s*\{/.test(nv)) {
    const dePuente = Object.entries(NEXT).filter(([k]) => k.startsWith('next/')).flatMap(([k, v]) => [k, `${k}.js`].map((x) => `      ${JSON.stringify(x)}: fileURLToPath(new URL("./src/puente/${v}", import.meta.url)),`))
    // «server-only» dentro de un paquete: en el navegador no hace nada
    dePuente.push('      "server-only": fileURLToPath(new URL("./src/puente/nada.ts", import.meta.url)),', '      "client-only": fileURLToPath(new URL("./src/puente/nada.ts", import.meta.url)),')
    nv = nv.replace(/alias:\s*\{/, (x) => `${x}\n${dePuente.join('\n')}`)
    if (!/import\s*\{[^}]*fileURLToPath/.test(nv)) nv = `import { fileURLToPath } from "node:url"\n${nv}`
  }
  if (usaMdx(l) && !nv.includes('@mdx-js/rollup')) nv = `import mdx from "@mdx-js/rollup"\n${nv.replace(/plugins:\s*\[/, 'plugins: [{ enforce: "pre", ...mdx() }, ')}`
  if (usaSvgr(l) && !nv.includes('vite-plugin-svgr')) nv = `import svgr from "vite-plugin-svgr"\n${nv.replace(/plugins:\s*\[/, 'plugins: [svgr(), ')}`
  if (nv !== v) writeFileSync(vc, nv)
  const mt = safeTarget(dir, 'src/main.tsx')
  const m = readFileSync(mt, 'utf8')
  let nm = m.includes('puente/entorno') ? m : `import "./puente/entorno"\n${m}`
  const suRouter = l.tipo === 'vite' && l.conservar.some((f) => /\b(BrowserRouter|HashRouter|MemoryRouter|RouterProvider|createBrowserRouter|createHashRouter)\b/.test(l.modulos.get(f)!.codigo))
  // las páginas copiadas de Next andan sobre React Router; una app de Vite que trae el suyo no puede tener dos
  if (suRouter) nm = nm.replace(/import \{ BrowserRouter \} from "react-router-dom"\n/, '').replace(/<BrowserRouter>\s*(<Page \/>)\s*<\/BrowserRouter>/, '$1')
  else if (l.tipo !== 'vite' && !nm.includes('BrowserRouter')) nm = nm.replace('import Page from "./page"', 'import { BrowserRouter } from "react-router-dom"\nimport Page from "./page"').replace('<Page />', '<BrowserRouter>\n      <Page />\n    </BrowserRouter>')
  if (nm !== m) writeFileSync(mt, nm)
}
