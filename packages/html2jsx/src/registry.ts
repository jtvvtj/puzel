import type { GeneratedProp } from './html-to-jsx'

/** Forma compatible con `propFieldSchema` (tipo `text`) de @puzel/registry. */
export interface RegistryTextProp {
  type: 'text'
  label: string
  default: string
}

/**
 * Convierte las props generadas en el bloque `props` de un `item.json`.
 * `className` se omite (no es un campo editable útil en el canvas).
 */
export function toRegistryProps(props: GeneratedProp[]): Record<string, RegistryTextProp> {
  const out: Record<string, RegistryTextProp> = {}
  for (const p of props) {
    if (p.source === 'className') continue
    out[p.name] = { type: 'text', label: p.label, default: p.default }
  }
  return out
}
