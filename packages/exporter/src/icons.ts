/**
 * Íconos Iconify permitidos en el canvas y en el código exportado.
 *
 * Solo sets con licencia permisiva (MIT, ISC, Apache-2.0, CC0): se pueden usar en cualquier
 * proyecto sin atribución obligatoria. Licencias verificadas en la API de colecciones de
 * Iconify (`https://api.iconify.design/collections`). Quedan fuera los sets CC BY / CC BY-SA
 * (Solar, Streamline, Font Awesome, Game Icons, Twemoji, OpenMoji…) y los de licencia desconocida.
 */

export interface IconSetInfo {
  name: string
  license: 'MIT' | 'ISC' | 'Apache-2.0' | 'CC0-1.0'
}

export const PERMISSIVE_ICON_SETS: Record<string, IconSetInfo> = {
  lucide: { name: 'Lucide', license: 'ISC' },
  'lucide-lab': { name: 'Lucide Lab', license: 'ISC' },
  tabler: { name: 'Tabler Icons', license: 'MIT' },
  ph: { name: 'Phosphor', license: 'MIT' },
  heroicons: { name: 'Heroicons', license: 'MIT' },
  'radix-icons': { name: 'Radix Icons', license: 'MIT' },
  iconoir: { name: 'Iconoir', license: 'MIT' },
  hugeicons: { name: 'Huge Icons', license: 'MIT' },
  mynaui: { name: 'Myna UI Icons', license: 'MIT' },
  bi: { name: 'Bootstrap Icons', license: 'MIT' },
  fluent: { name: 'Fluent UI System Icons', license: 'MIT' },
  'fluent-emoji-flat': { name: 'Fluent Emoji Flat', license: 'MIT' },
  octicon: { name: 'Octicons', license: 'MIT' },
  ion: { name: 'Ionicons', license: 'MIT' },
  feather: { name: 'Feather', license: 'MIT' },
  eva: { name: 'Eva Icons', license: 'MIT' },
  majesticons: { name: 'Majesticons', license: 'MIT' },
  'akar-icons': { name: 'Akar Icons', license: 'MIT' },
  'line-md': { name: 'Material Line Icons', license: 'MIT' },
  'svg-spinners': { name: 'SVG Spinners', license: 'MIT' },
  devicon: { name: 'Devicon', license: 'MIT' },
  mdi: { name: 'Material Design Icons', license: 'Apache-2.0' },
  'material-symbols': { name: 'Material Symbols', license: 'Apache-2.0' },
  ic: { name: 'Google Material Icons', license: 'Apache-2.0' },
  ri: { name: 'Remix Icon', license: 'Apache-2.0' },
  carbon: { name: 'Carbon', license: 'Apache-2.0' },
  mingcute: { name: 'MingCute', license: 'Apache-2.0' },
  uil: { name: 'Unicons', license: 'Apache-2.0' },
  noto: { name: 'Noto Emoji', license: 'Apache-2.0' },
  'simple-icons': { name: 'Simple Icons (logos de marcas)', license: 'CC0-1.0' },
  logos: { name: 'SVG Logos', license: 'CC0-1.0' },
}

export const PERMISSIVE_ICON_PREFIXES = Object.keys(PERMISSIVE_ICON_SETS)

export const DEFAULT_ICON = 'lucide:sparkles'

const ICON_RE = /^([a-z0-9]+(?:-[a-z0-9]+)*):([a-z0-9]+(?:[-_][a-z0-9]+)*)$/

/** Separa `set:nombre`. null si el formato no es válido. */
export function parseIconName(v: unknown): { prefix: string; name: string } | null {
  if (typeof v !== 'string') return null
  const m = ICON_RE.exec(v.trim().toLowerCase())
  return m ? { prefix: m[1]!, name: m[2]! } : null
}

export const isPermissiveIconSet = (prefix: string) => Object.hasOwn(PERMISSIVE_ICON_SETS, prefix)

/**
 * Nombre de ícono seguro: formato `set:nombre` y set con licencia permisiva.
 * Cualquier otra cosa (sets CC BY, texto arbitrario, inyección en atributos) → `fallback`.
 */
export function safeIconName(v: unknown, fallback: string = DEFAULT_ICON): string {
  const p = parseIconName(v)
  if (!p || !isPermissiveIconSet(p.prefix)) return fallback
  return `${p.prefix}:${p.name}`
}

/** URL de búsqueda en la API pública de Iconify restringida a los sets permitidos. */
export function iconSearchUrl(query: string, limit = 64): string {
  return `https://api.iconify.design/search?query=${encodeURIComponent(query.trim())}&limit=${limit}&prefixes=${PERMISSIVE_ICON_PREFIXES.join(',')}`
}
