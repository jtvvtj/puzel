import postcss, { type AtRule, type Container, type Declaration, type Rule } from 'postcss'
import selectorParser from 'postcss-selector-parser'
import { splitTopLevel } from './style'

export interface ScopeCssOptions {
  /**
   * Renombra los `@keyframes` definidos en este CSS (y sus usos en `animation`/`animation-name`)
   * para evitar choques entre componentes. `true` → `<nombre>-<scopeClass>`; o una función.
   */
  renameKeyframes?: boolean | ((name: string) => string)
  /** Selectores que representan "la raíz" y se sustituyen por el scope. */
  rootSelectors?: string[]
}

export interface ScopeCssResult {
  css: string
  /** keyframes renombrados: nombre original → nuevo */
  keyframes: Record<string, string>
}

const DEFAULT_ROOTS = ['html', 'body', ':root', ':host']

/** At-rules cuyo contenido NO son reglas de estilo con selectores. */
const OPAQUE_AT_RULES = /^(-\w+-)?(keyframes|font-face|property|page|counter-style|font-feature-values|font-palette-values|view-transition|position-try)$/i

type SelNode = selectorParser.Node

function isRootToken(n: SelNode, roots: Set<string>): boolean {
  if (n.type === 'tag') return roots.has(n.value.toLowerCase())
  if (n.type === 'pseudo') return roots.has(n.value.toLowerCase()) && n.nodes.length === 0
  return false
}

function nodeText(n: SelNode): string {
  const clone = n.clone() as SelNode
  clone.spaces.before = ''
  clone.spaces.after = ''
  return clone.toString()
}

/** Prefija un selector individual con `.scope`. */
function scopeSelector(sel: selectorParser.Selector, scope: string, roots: Set<string>): string {
  const scopeSel = `.${scope}`
  // Partes: compuestos separados por combinadores.
  const compounds: SelNode[][] = [[]]
  const combinators: string[] = []
  for (const n of sel.nodes) {
    if (n.type === 'combinator') {
      combinators.push(n.value.trim())
      compounds.push([])
    } else if (n.type !== 'comment') {
      compounds[compounds.length - 1]!.push(n)
    }
  }
  const raw = sel.toString().trim()
  // Ya está en el scope.
  const first = compounds[0] ?? []
  if (first.some((n) => n.type === 'class' && n.value === scope)) return raw

  // Selector relativo que empieza por combinador (`> .a`).
  if (first.length === 0 && combinators.length > 0) {
    const rest = rebuild(compounds.slice(1), combinators.slice(1))
    return `${scopeSel} ${combinators[0] || ''} ${rest}`.replace(/\s+/g, ' ').trim()
  }

  // Compuestos iniciales con html/body/:root → se funden en `.scope`.
  let consumed = 0
  const merged: string[] = []
  while (consumed < compounds.length && compounds[consumed]!.some((n) => isRootToken(n, roots))) {
    for (const n of compounds[consumed]!) if (!isRootToken(n, roots)) merged.push(nodeText(n))
    consumed++
  }
  if (consumed === 0) return `${scopeSel} ${raw}`

  // Si las raíces se unían con algo que no sea descendiente (`html > body`), da igual: se funden.
  const head = scopeSel + merged.filter((m) => m !== '*').join('')
  if (consumed >= compounds.length) return head
  const comb = combinators[consumed - 1] ?? ''
  const rest = rebuild(compounds.slice(consumed), combinators.slice(consumed))
  return comb ? `${head} ${comb} ${rest}` : `${head} ${rest}`
}

function rebuild(compounds: SelNode[][], combinators: string[]): string {
  let out = ''
  compounds.forEach((c, i) => {
    out += c.map(nodeText).join('')
    if (i < combinators.length) out += combinators[i] ? ` ${combinators[i]} ` : ' '
  })
  return out.trim()
}

function insideOpaqueOrRule(node: Rule): boolean {
  let p: Container | undefined = node.parent as Container | undefined
  while (p && p.type !== 'root') {
    if (p.type === 'rule') return true // CSS anidado: el padre ya está en el scope
    if (p.type === 'atrule' && OPAQUE_AT_RULES.test((p as AtRule).name)) return true
    p = p.parent as Container | undefined
  }
  return false
}

/**
 * Prefija todos los selectores con `.scopeClass` para aislar el CSS de un componente.
 *
 * - `html`, `body`, `:root`, `:host` → el propio scope (`body.dark .x` → `.scope.dark .x`).
 * - Respeta `@media`, `@supports`, `@container`, `@layer` (entra) y `@keyframes`, `@font-face`… (no toca).
 * - Opcionalmente renombra `@keyframes` y actualiza sus usos.
 */
export function scopeCssDetailed(css: string, scopeClass: string, options: ScopeCssOptions = {}): ScopeCssResult {
  const scope = scopeClass.replace(/^\./, '').trim()
  if (!/^-?[_a-zA-Z][\w-]*$/.test(scope)) throw new Error(`scopeClass inválido: "${scopeClass}"`)
  const roots = new Set((options.rootSelectors ?? DEFAULT_ROOTS).map((r) => r.toLowerCase()))
  const root = postcss.parse(css)

  // 1) keyframes
  const keyframes: Record<string, string> = {}
  if (options.renameKeyframes) {
    const rename =
      typeof options.renameKeyframes === 'function' ? options.renameKeyframes : (n: string) => `${n}-${scope}`
    root.walkAtRules(/^(-\w+-)?keyframes$/i, (at) => {
      const name = at.params.trim().replace(/^["']|["']$/g, '')
      if (!name) return
      keyframes[name] ??= rename(name)
      at.params = keyframes[name]!
    })
    if (Object.keys(keyframes).length) {
      root.walkDecls(/^(-\w+-)?animation(-name)?$/i, (decl: Declaration) => {
        decl.value = splitTopLevel(decl.value, ',')
          .map((part) =>
            part.replace(/(^|\s)([-_a-zA-Z][\w-]*)(?=\s|$)/g, (m, pre: string, word: string) =>
              keyframes[word] ? pre + keyframes[word] : m,
            ),
          )
          .join(',')
      })
    }
  }

  // 2) selectores
  root.walkRules((rule) => {
    if (insideOpaqueOrRule(rule)) return
    try {
      const ast = selectorParser().astSync(rule.selector)
      const scoped = ast.nodes.map((s) => scopeSelector(s, scope, roots))
      rule.selector = [...new Set(scoped)].join(', ')
    } catch {
      // Selector que el parser no entiende: se prefija tal cual.
      rule.selector = rule.selectors.map((s) => `.${scope} ${s.trim()}`).join(', ')
    }
  })

  return { css: root.toString(), keyframes }
}

/** Igual que `scopeCssDetailed` pero devuelve solo el CSS. */
export function scopeCss(css: string, scopeClass: string, options: ScopeCssOptions = {}): string {
  return scopeCssDetailed(css, scopeClass, options).css
}
