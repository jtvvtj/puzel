/**
 * Tipos del índice de Puzel. Una «pieza» es un componente del registry de Puzel resumido en lo justo para que un
 * modelo decida si encaja, sin ver su código: el código lo copia `add` directamente al proyecto.
 */

export type Runtime = 'web' | 'react-native'
export type Styling = 'tailwind' | 'css' | 'react-native'
export type LicenseKind = 'permissive' | 'attribution' | 'restricted'

export interface Piece {
  /** `<librería>/<nombre>` */
  id: string
  title: string
  library: string
  libraryTitle: string
  description: string
  categories: string[]
  tags: string[]
  runtime: Runtime
  styling: Styling
  /** paquetes npm que trae (sin react/react-dom) */
  deps: string[]
  /** otras piezas del registry que necesita */
  pieceDeps: string[]
  license: string
  licenseKind: LicenseKind
  exportName: string
  /** props editables resumidas: `title:text`, `variant:select(a|b)`, `children:slot` */
  props: string[]
  /** import + JSX de ejemplo (≤3 líneas) */
  usage: string
  /** líneas de código que se copian (archivos propios, sin dependencias) */
  loc: number
  /** 0–100: probado en el smoke, con demo, con props, licencia, pocas dependencias, tamaño razonable */
  quality: number
  /** grupo de piezas casi iguales (ver groups.ts) */
  group: string
  /** el componente no recibe props: su contenido (textos, datos) está escrito adentro y se edita en el archivo */
  fixed?: boolean
  /** reglas de calidad de código que no cumple (rules.ts): idempotente, pura, tema, latencia, keys, accesible, tipada */
  rules?: string[]
}

export interface Group {
  key: string
  label: string
  category: string
  /** ids ordenados de mejor a peor calidad; el primero es el representante */
  pieces: string[]
}

export interface PuzelIndex {
  version: 1
  generatedAt: string
  pieces: Piece[]
  groups: Group[]
}

/** Huella de un proyecto (scan.ts). */
export interface Fingerprint {
  dir: string
  exists: boolean
  framework: 'vite' | 'next' | 'expo' | 'react-native' | 'remix' | 'astro' | 'none' | 'other'
  runtime: Runtime | null
  react: boolean
  typescript: boolean
  tailwind: 3 | 4 | null
  shadcn: boolean
  /** alias `@/` → src (o raíz en Next) */
  alias: string | null
  srcDir: string
  deps: string[]
  /** archivos de rutas/páginas detectados (relativos) */
  routes: string[]
  /** componentes ya presentes (nombres de archivo) */
  components: string[]
  /** piezas de Puzel ya instaladas (components/<lib>/<name>) */
  installed: string[]
  notes: string[]
}
