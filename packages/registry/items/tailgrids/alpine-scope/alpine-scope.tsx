import { useEffect, useRef, type ReactNode } from "react"

/**
 * Intérprete mínimo y seguro (sin eval) del subconjunto de Alpine.js que usan los bloques
 * HTML de TailGrids. Los atributos Alpine se renombran al importar:
 *
 *   x-data="{ open: false }"        → data-x-data
 *   @click="open = !open"           → data-x-click
 *   @click.outside="open = false"   → data-x-click-outside
 *   x-show="openTab === 1"          → data-x-show
 *   :class="open ? 'a' : 'b'"       → data-x-class
 *
 * Gramática admitida: literales (número, booleano, 'texto'), identificadores del x-data más
 * cercano (con herencia), `!`, `===`/`==`/`!==`/`!=`, `&&`, `||`, `a ? b : c` y sentencias
 * `k = expr` separadas por `;`. Todo lo demás se ignora.
 */
export interface AlpineScopeProps {
  children?: ReactNode
  /** Clases del contenedor (por defecto `contents`, no afecta al layout). */
  className?: string
}

export function AlpineScope({ children, className }: AlpineScopeProps) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    return initAlpineLite(root)
  }, [])
  return (
    <div ref={ref} className={className || "contents"}>
      {children}
    </div>
  )
}

type Value = string | number | boolean | null | undefined
type State = Record<string, Value>

// ───────────── tokenizador + parser ─────────────

type Tok = { t: "num" | "str" | "id" | "op"; v: string }

function tokenize(src: string): Tok[] {
  const out: Tok[] = []
  let i = 0
  while (i < src.length) {
    const c = src[i]!
    if (/\s/.test(c)) {
      i++
      continue
    }
    if (c === "'" || c === '"') {
      let j = i + 1
      while (j < src.length && src[j] !== c) j++
      out.push({ t: "str", v: src.slice(i + 1, j) })
      i = j + 1
      continue
    }
    const num = /^-?\d+(\.\d+)?/.exec(src.slice(i))
    if (num && (c !== "-" || !out.length || out[out.length - 1]!.t === "op")) {
      out.push({ t: "num", v: num[0] })
      i += num[0].length
      continue
    }
    const id = /^[A-Za-z_$][\w$]*/.exec(src.slice(i))
    if (id) {
      out.push({ t: "id", v: id[0] })
      i += id[0].length
      continue
    }
    const op = /^(===|!==|==|!=|&&|\|\||[!?:=;{},()])/.exec(src.slice(i))
    if (op) {
      out.push({ t: "op", v: op[0] })
      i += op[0].length
      continue
    }
    i++ // carácter desconocido: se ignora
  }
  return out
}

class Parser {
  i = 0
  private toks: Tok[]
  private get: (k: string) => Value
  constructor(toks: Tok[], get: (k: string) => Value) {
    this.toks = toks
    this.get = get
  }
  peek(v?: string) {
    const t = this.toks[this.i]
    return t && (v === undefined || (t.t === "op" && t.v === v)) ? t : undefined
  }
  eat(v: string) {
    if (this.peek(v)) {
      this.i++
      return true
    }
    return false
  }
  expr(): Value {
    const c = this.or()
    if (this.eat("?")) {
      const a = this.expr()
      this.eat(":")
      const b = this.expr()
      return c ? a : b
    }
    return c
  }
  or(): Value {
    let l = this.and()
    while (this.eat("||")) {
      const r = this.and()
      l = l || r
    }
    return l
  }
  and(): Value {
    let l = this.eq()
    while (this.eat("&&")) {
      const r = this.eq()
      l = l && r
    }
    return l
  }
  eq(): Value {
    let l = this.unary()
    for (;;) {
      if (this.eat("===") || this.eat("==")) l = l === this.unary()
      else if (this.eat("!==") || this.eat("!=")) l = l !== this.unary()
      else return l
    }
  }
  unary(): Value {
    if (this.eat("!")) return !this.unary()
    if (this.eat("(")) {
      const v = this.expr()
      this.eat(")")
      return v
    }
    const t = this.toks[this.i++]
    if (!t) return undefined
    if (t.t === "num") return Number(t.v)
    if (t.t === "str") return t.v
    if (t.t === "id") return t.v === "true" ? true : t.v === "false" ? false : t.v === "null" ? null : this.get(t.v)
    return undefined
  }
}

export function evaluate(src: string, get: (k: string) => Value): Value {
  return new Parser(tokenize(src), get).expr()
}

/** `{ open: false, tab: 'a' }` → objeto de estado (solo literales y expresiones simples). */
export function parseData(src: string): State {
  const state: State = {}
  const body = src.trim().replace(/^\{/, "").replace(/\}$/, "")
  for (const part of body.split(/,(?=\s*[A-Za-z_$][\w$]*\s*:)/)) {
    const m = /^\s*([A-Za-z_$][\w$]*)\s*:\s*([\s\S]*?)\s*$/.exec(part)
    if (m) state[m[1]!] = evaluate(m[2]!, () => undefined)
  }
  return state
}

// ───────────── runtime ─────────────

/** Activa el subconjunto de Alpine dentro de `root`. Devuelve la limpieza. */
export function initAlpineLite(root: HTMLElement): () => void {
  const scopes = new Map<Element, State>()
  for (const el of Array.from(root.querySelectorAll("[data-x-data]"))) scopes.set(el, parseData(el.getAttribute("data-x-data") ?? "{}"))

  const chain = (el: Element): State[] => {
    const out: State[] = []
    let cur: Element | null = el.closest("[data-x-data]")
    while (cur && root.contains(cur)) {
      const s = scopes.get(cur)
      if (s) out.push(s)
      cur = cur.parentElement?.closest("[data-x-data]") ?? null
    }
    return out
  }
  const getter = (el: Element) => {
    const c = chain(el)
    return (k: string) => c.find((s) => k in s)?.[k]
  }
  const run = (el: Element, code: string) => {
    const c = chain(el)
    const get = getter(el)
    for (const stmt of code.split(";")) {
      const m = /^\s*([A-Za-z_$][\w$]*)\s*=(?!=)\s*([\s\S]+?)\s*$/.exec(stmt)
      if (!m) continue
      const target = c.find((s) => m[1]! in s) ?? c[0]
      if (target) target[m[1]!] = evaluate(m[2]!, get)
    }
    render()
  }

  const applied = new WeakMap<Element, string[]>()
  const render = () => {
    for (const el of Array.from(root.querySelectorAll<HTMLElement>("[data-x-show]"))) {
      const v = evaluate(el.getAttribute("data-x-show") ?? "", getter(el))
      el.style.display = v ? "" : "none"
    }
    for (const el of Array.from(root.querySelectorAll("[data-x-class]"))) {
      const v = evaluate(el.getAttribute("data-x-class") ?? "", getter(el))
      const next = typeof v === "string" ? v.split(/\s+/).filter(Boolean) : []
      const prev = applied.get(el) ?? []
      el.classList.remove(...prev.filter((c) => !next.includes(c)))
      el.classList.add(...next)
      applied.set(el, next)
    }
  }
  render()

  const onClick = (e: MouseEvent) => {
    const target = e.target as Element | null
    const el = target?.closest("[data-x-click]")
    if (!el || !root.contains(el)) return
    if (el.tagName === "A" && (el.getAttribute("href") ?? "#").startsWith("#")) e.preventDefault()
    run(el, el.getAttribute("data-x-click") ?? "")
  }
  const onDocClick = (e: MouseEvent) => {
    const t = e.target as Node | null
    for (const el of Array.from(root.querySelectorAll("[data-x-click-outside]"))) {
      if (t && el.contains(t)) continue
      run(el, el.getAttribute("data-x-click-outside") ?? "")
    }
  }
  root.addEventListener("click", onClick)
  document.addEventListener("click", onDocClick)
  return () => {
    root.removeEventListener("click", onClick)
    document.removeEventListener("click", onDocClick)
  }
}
