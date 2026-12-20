/** next/font → las mismas letras, servidas por tu propia app. */
interface Pedida { variable?: string; weight?: string | string[]; style?: string | string[]; subsets?: string[]; axes?: string[]; display?: string; preload?: boolean; fallback?: string[]; adjustFontFallback?: boolean | string }
let n = 0
export function letra(familia: string, respaldo = "sans-serif") {
  return (o: Pedida = {}) => {
    const id = `letra-${++n}`
    const pila = `"${familia} Variable", "${familia}", ${[...(o.fallback ?? []), respaldo].join(", ")}`
    const peso = typeof o.weight === "string" && /^\d+$/.test(o.weight) ? `font-weight:${o.weight};` : ""
    const e = document.createElement("style")
    e.textContent = `.${id}{font-family:${pila};${peso}}${o.variable ? `.${id}-v{${o.variable}:${pila}}` : ""}`
    document.head.append(e)
    return { className: id, variable: o.variable ? `${id}-v` : "", style: { fontFamily: pila } }
  }
}
