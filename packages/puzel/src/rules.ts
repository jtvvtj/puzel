/**
 * Reglas de calidad de código de una pieza (o de un componente del proyecto). Estáticas: se leen del código con el
 * parser de TypeScript, sin ejecutarlo ni usar IA. Cada regla dice si se cumple y, si no, dónde.
 *
 *  - idempotente: los efectos que se suscriben (listeners, intervalos, observers) devuelven su limpieza, así montar dos
 *    veces (StrictMode, navegar ida y vuelta) no duplica nada ni deja trabajo colgando.
 *  - pura: el render no usa azar, hora actual, ni window/document; no llama a setState. Mismo resultado cada vez y
 *    sin errores al renderizar en el servidor.
 *  - tema: los colores salen de los tokens del tema (bg-primary, text-foreground, var(--…)), no fijos (text-blue-500,
 *    #ff0044): la pieza toma los colores del proyecto en vez de traer los suyos.
 *  - latencia: sin dependencias pesadas, listeners de scroll/movimiento pasivos o con requestAnimationFrame, sin
 *    intervalos de menos de 100 ms y sin animar propiedades de layout (width, top…).
 *  - keys: cada elemento de una lista (.map) lleva key.
 *  - accesible: imágenes con alt, botones y enlaces con texto, clics solo en elementos interactivos.
 *  - tipada: sin any explícito ni @ts-ignore / @ts-nocheck.
 */
import type { Node, SourceFile } from 'typescript'
import { parse, ts } from './ast'
import { readFile } from './analyze'

export type RuleId = 'idempotente' | 'pura' | 'tema' | 'latencia' | 'keys' | 'accesible' | 'tipada'
export const RULE_IDS: RuleId[] = ['idempotente', 'pura', 'tema', 'latencia', 'keys', 'accesible', 'tipada']
/** Una palabra por regla, para el plan («falla: tema, latencia»). */
export const RULE_LABEL: Record<RuleId, string> = {
  idempotente: 'idempotencia',
  pura: 'render puro',
  tema: 'tema',
  latencia: 'latencia',
  keys: 'keys',
  accesible: 'accesibilidad',
  tipada: 'tipos',
}

export interface RuleResult {
  id: RuleId
  ok: boolean
  /** dónde falla (archivo:línea y qué), vacío si cumple */
  detalle: string[]
}

/** Dependencias que pesan cientos de KB o corren un motor propio (3D, física, animación por línea de tiempo). */
export const HEAVY_DEPS = /^(three|@react-three\/.*|gsap|@gsap\/.*|lottie-web|lottie-react|@lottiefiles\/.*|chart\.js|react-chartjs-2|ogl|matter-js|tsparticles|@tsparticles\/.*|pixi\.js|@pixi\/.*|babylonjs|@babylonjs\/.*|echarts|echarts-for-react|plotly\.js|react-plotly\.js|monaco-editor|@monaco-editor\/.*|mapbox-gl|maplibre-gl|leaflet|react-leaflet|@splinetool\/.*|tone|p5)$/

const SUBSCRIBE = /^(addEventListener|setInterval|setTimeout|requestAnimationFrame|subscribe|observe|on|watch|listen)$/
const OBSERVER = /^(Resize|Intersection|Mutation|Performance)Observer$|^(EventSource|WebSocket|BroadcastChannel)$/
const PALETTE = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const COLOR_UTIL = 'bg|text|border|ring|fill|stroke|from|to|via|shadow|outline|divide|placeholder|accent|caret|decoration|ring-offset'
const FIXED_COLOR = new RegExp(`(^|[\\s:'"\`])(${COLOR_UTIL})-((${PALETTE})-\\d{2,3}|\\[(#|rgb|hsl|oklch)[^\\]]*\\])`, 'g')
const TOKEN_COLOR = new RegExp(
  `(^|[\\s:'"\`])(${COLOR_UTIL})-(primary|secondary|muted|accent|background|foreground|card|popover|border|input|ring|destructive|success|warning|info|error|neutral|base-\\d+|base-content|primary-content|secondary-content|accent-content|sidebar[\\w-]*|chart-\\d|\\[var\\(--[^\\]]*\\)\\])(?![\\w-]*-\\d{2,3})`,
  'g',
)
const HEX = /#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d|hsla?\(\s*\d/
const LAYOUT_PROPS = /^(width|height|top|left|right|bottom|margin\w*|padding\w*|maxWidth|maxHeight|minWidth|minHeight)$/
const HOT_EVENTS = /^(scroll|resize|mousemove|pointermove|wheel|touchmove|drag)$/

export interface RuleInput {
  path: string
  code: string
}

/** Las reglas sobre los archivos de una pieza (o un componente). `deps`: paquetes npm que trae. */
export function checkRules(files: RuleInput[], deps: string[] = []): RuleResult[] {
  const fail = new Map<RuleId, string[]>(RULE_IDS.map((id) => [id, []]))
  const add = (id: RuleId, where: string) => fail.get(id)!.push(where)
  let fixedColors = 0
  let tokenColors = 0
  const heavy = deps.filter((d) => HEAVY_DEPS.test(d))
  if (heavy.length) add('latencia', `dependencias pesadas: ${heavy.join(', ')}`)

  for (const f of files.filter((x) => /\.(tsx|ts|jsx|js)$/.test(x.path))) {
    const sf = parse(f.path, f.code)
    const at = (n: Node) => `${f.path}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`
    const r = scanFile(sf, at)
    for (const [id, ws] of r.fails) for (const w of ws) add(id, w)
    fixedColors += r.fixedColors
    tokenColors += r.tokenColors
    if (/\.(tsx|jsx)$/.test(f.path)) for (const p of readFile(f.path, f.code).problemas) add('accesible', `${f.path}: ${p}`)
    if (/@ts-(ignore|nocheck)\b/.test(f.code)) add('tipada', `${f.path}: @ts-ignore/@ts-nocheck`)
  }
  // colores fijos: más de la mitad y al menos 3 (un acento suelto no cambia el tema)
  if (fixedColors >= 3 && fixedColors > tokenColors) add('tema', `${fixedColors} colores fijos y ${tokenColors} del tema`)
  return RULE_IDS.map((id) => ({ id, ok: fail.get(id)!.length === 0, detalle: fail.get(id)!.slice(0, 5) }))
}

/** Solo las que falla, en orden: lo que se guarda en el índice. */
export const failedRules = (rs: RuleResult[]): RuleId[] => rs.filter((r) => !r.ok).map((r) => r.id)

function scanFile(sf: SourceFile, at: (n: Node) => string) {
  const T = ts()
  const fails = new Map<RuleId, string[]>()
  const add = (id: RuleId, where: string) => fails.set(id, [...(fails.get(id) ?? []), where])
  let fixedColors = 0
  let tokenColors = 0
  const nameOf = (e: import('typescript').Expression): string => (T.isIdentifier(e) ? e.text : T.isPropertyAccessExpression(e) ? e.name.text : '')
  const isFn = (n: Node): n is import('typescript').FunctionLikeDeclaration =>
    T.isArrowFunction(n) || T.isFunctionExpression(n) || T.isFunctionDeclaration(n) || T.isMethodDeclaration(n) || T.isGetAccessor(n) || T.isSetAccessor(n) || T.isConstructorDeclaration(n)
  const colors = (text: string) => {
    fixedColors += (text.match(FIXED_COLOR) ?? []).length
    tokenColors += (text.match(TOKEN_COLOR) ?? []).length
  }
  const hasRaf = /requestAnimationFrame|throttle|debounce|passive\s*:\s*true/.test(sf.text)

  // ¿la llamada está dentro de un `typeof x !== 'undefined'`? (acceso protegido, válido)
  const guarded = (n: Node) => {
    for (let p = n.parent; p && !isFn(p); p = p.parent) {
      if (T.isIfStatement(p) || T.isConditionalExpression(p) || T.isBinaryExpression(p)) {
        const cond = T.isIfStatement(p) ? p.expression : T.isConditionalExpression(p) ? p.condition : p.left
        if (/typeof\s+(window|document|localStorage|navigator)/.test(cond.getText(sf))) return true
      }
    }
    return false
  }

  /** Cuerpo del render de un componente: sin bajar a funciones anidadas (manejadores, efectos, useMemo…). */
  const renderBody = (body: Node) => {
    const visit = (n: Node) => {
      if (n !== body && isFn(n)) return
      if (T.isCallExpression(n)) {
        const callee = n.expression.getText(sf)
        if (/^Math\.random$|^Date\.now$|^crypto\.randomUUID$/.test(callee)) add('pura', `${at(n)} ${callee}() en el render`)
        // setState suelto en el cuerpo (no dentro de un if: «ajustar estado cuando cambia una prop» es un patrón válido)
        if (/^set[A-Z]\w*$/.test(callee) && T.isExpressionStatement(n.parent) && n.parent.parent === body) add('pura', `${at(n)} ${callee}() en el render`)
      }
      // el año del copyright (new Date().getFullYear()) es estable: no cuenta
      const yearOnly = T.isPropertyAccessExpression(n.parent) && n.parent.name.text === 'getFullYear'
      if (T.isNewExpression(n) && n.expression.getText(sf) === 'Date' && !n.arguments?.length && !yearOnly) add('pura', `${at(n)} new Date() en el render`)
      if (T.isPropertyAccessExpression(n) && T.isIdentifier(n.expression) && /^(window|document|localStorage|sessionStorage|navigator)$/.test(n.expression.text) && !guarded(n) && !T.isTypeOfExpression(n.parent))
        add('pura', `${at(n)} ${n.expression.text}. en el render`)
      T.forEachChild(n, visit)
    }
    visit(body)
  }

  const visit = (n: Node) => {
    // componente: función con nombre en Mayúscula (declaración o const X = () => / forwardRef / memo)
    if (T.isFunctionDeclaration(n) && n.name && /^[A-Z]/.test(n.name.text) && n.body) renderBody(n.body)
    if (T.isVariableDeclaration(n) && T.isIdentifier(n.name) && /^[A-Z]/.test(n.name.text) && n.initializer) {
      let init: Node = n.initializer
      while (T.isCallExpression(init) && /forwardRef|memo/.test(init.expression.getText(sf)) && init.arguments[0]) init = init.arguments[0]
      if ((T.isArrowFunction(init) || T.isFunctionExpression(init)) && init.body) renderBody(init.body)
    }

    if (T.isCallExpression(n)) {
      const callee = nameOf(n.expression)
      // efectos que se suscriben sin devolver limpieza
      if (/^use(Layout)?Effect$/.test(callee) && n.arguments[0] && (T.isArrowFunction(n.arguments[0]) || T.isFunctionExpression(n.arguments[0]))) {
        const fn = n.arguments[0]
        const subs: string[] = []
        const scan = (x: Node) => {
          if (x !== fn && isFn(x)) return // lo que pasa dentro de un callback no cuenta como suscripción del efecto
          if (T.isCallExpression(x) && SUBSCRIBE.test(nameOf(x.expression)) && !/^(on|watch|listen)$/.test(nameOf(x.expression))) subs.push(nameOf(x.expression))
          if (T.isNewExpression(x) && OBSERVER.test(x.expression.getText(sf))) subs.push(x.expression.getText(sf))
          T.forEachChild(x, scan)
        }
        if (T.isBlock(fn.body)) {
          fn.body.statements.forEach(scan)
          // devuelve limpieza en algún camino (también dentro de un if), sin contar funciones anidadas
          let returns = false
          const findReturn = (x: Node) => {
            if (x !== fn && isFn(x)) return
            if (T.isReturnStatement(x) && x.expression) returns = true
            T.forEachChild(x, findReturn)
          }
          findReturn(fn.body)
          // setTimeout solo: suele ser un retraso de una vez; cuenta si no hay limpieza y hay setState adentro
          const real = subs.filter((s) => s !== 'setTimeout' || /\bset(?!Timeout|Interval)[A-Z]\w*\(/.test(fn.body.getText(sf)))
          if (real.length && !returns && !/AbortController/.test(fn.body.getText(sf))) add('idempotente', `${at(n)} ${callee} con ${[...new Set(real)].join(', ')} sin limpieza`)
        }
      }
      // listeners de eventos frecuentes sin passive ni requestAnimationFrame en el archivo
      if (callee === 'addEventListener' && n.arguments[0] && T.isStringLiteral(n.arguments[0]) && HOT_EVENTS.test(n.arguments[0].text) && !n.arguments[2] && !hasRaf)
        add('latencia', `${at(n)} listener de ${n.arguments[0].text} sin passive ni requestAnimationFrame`)
      if (callee === 'setInterval' && n.arguments[1] && T.isNumericLiteral(n.arguments[1]) && Number(n.arguments[1].text) < 100) add('latencia', `${at(n)} setInterval de ${n.arguments[1].text} ms`)
      // .map(...) que devuelve JSX sin key
      if (callee === 'map' && n.arguments[0] && (T.isArrowFunction(n.arguments[0]) || T.isFunctionExpression(n.arguments[0]))) {
        const fn = n.arguments[0]
        const out: Node[] = []
        if (!T.isBlock(fn.body)) out.push(fn.body)
        else
          for (const s of fn.body.statements) if (T.isReturnStatement(s) && s.expression) out.push(s.expression)
        for (let e of out) {
          while (T.isParenthesizedExpression(e)) e = e.expression
          const el = T.isJsxElement(e) ? e.openingElement : T.isJsxSelfClosingElement(e) ? e : null
          if (T.isJsxFragment(e)) add('keys', `${at(e)} <>…</> en una lista (usa <Fragment key>)`)
          if (el && !el.attributes.properties.some((a) => T.isJsxAttribute(a) && a.name.getText(sf) === 'key') && !el.attributes.properties.some((a) => T.isJsxSpreadAttribute(a)))
            add('keys', `${at(el)} <${el.tagName.getText(sf)}> sin key en .map`)
        }
      }
    }

    // animar propiedades de layout (motion: animate/initial/whileHover={{ width: … }})
    if (T.isJsxAttribute(n) && /^(animate|initial|exit|whileHover|whileInView|whileTap)$/.test(n.name.getText(sf)) && n.initializer && T.isJsxExpression(n.initializer) && n.initializer.expression && T.isObjectLiteralExpression(n.initializer.expression)) {
      const props = n.initializer.expression.properties.map((p) => (p.name ? p.name.getText(sf) : '')).filter((x) => LAYOUT_PROPS.test(x))
      if (props.length) add('latencia', `${at(n)} anima ${props.join(', ')} (mejor transform/opacity)`)
    }
    if (T.isStringLiteral(n) || T.isNoSubstitutionTemplateLiteral(n) || T.isTemplateHead(n) || T.isTemplateMiddle(n) || T.isTemplateTail(n) || T.isJsxText(n)) {
      if (!T.isImportDeclaration(n.parent) && !T.isExportDeclaration(n.parent)) {
        colors(` ${n.text} `)
        if (/transition-\[(width|height|top|left|right|bottom|margin|padding)/.test(n.text)) add('latencia', `${at(n)} transición de layout (${/transition-\[[^\]]+\]/.exec(n.text)![0]})`)
      }
    }
    // style={{ color: '#f04' }}
    if (T.isPropertyAssignment(n) && /color|background|border|fill|stroke/i.test(n.name.getText(sf)) && (T.isStringLiteral(n.initializer) || T.isNoSubstitutionTemplateLiteral(n.initializer)) && HEX.test(n.initializer.text)) fixedColors++
    if (n.kind === T.SyntaxKind.AnyKeyword) add('tipada', `${at(n)} any`)
    T.forEachChild(n, visit)
  }
  visit(sf)
  return { fails, fixedColors, tokenColors }
}
