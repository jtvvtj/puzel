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
/** next/font/local: una letra que venía con la app. */
interface Propia extends Pedida { src: string | { path: string; weight?: string; style?: string }[]; declarations?: unknown }
export default function letraPropia(o: Propia) {
  const familia = `propia-${n + 1}`
  const e = document.createElement("style")
  e.textContent = (typeof o.src === "string" ? [{ path: o.src, weight: undefined, style: undefined }] : o.src).map((s) => `@font-face{font-family:"${familia}";src:url("${s.path}");font-weight:${s.weight ?? (typeof o.weight === "string" ? o.weight : "100 900")};font-style:${s.style ?? "normal"};font-display:swap}`).join("")
  document.head.append(e)
  return letra(familia)({ ...o, weight: undefined })
}
