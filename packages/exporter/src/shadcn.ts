/**
 * Comandos `npx shadcn add` alternativos: en vez de copiar el código vendorizado, el usuario
 * puede traer cada componente desde el registry shadcn original de su librería.
 *
 * Las URLs salen de los importers (packages/registry/scripts/importers/*): son los mismos
 * endpoints `/r/<nombre>.json` de donde se importó cada item. El nombre del item en Puzel es el
 * nombre del registry original en casi todos los casos; si alguno no existe upstream, el CLI
 * de shadcn lo avisa y se usa la copia vendorizada del ZIP.
 */
import type { ManifestEntry } from './types'

type UrlFor = (name: string) => string

/** library → URL del registry-item JSON (o `null` = componente base de shadcn/ui). */
export const SHADCN_REGISTRIES: Record<string, UrlFor | null> = {
  shadcn: null,
  magicui: (n) => `https://magicui.design/r/${n}.json`,
  coss: (n) => `https://coss.com/ui/r/${n}.json`,
  'cult-ui': (n) => `https://www.cult-ui.com/r/${n}.json`,
  'eldora-ui': (n) => `https://www.eldoraui.site/r/${n}.json`,
  smoothui: (n) => `https://smoothui.dev/r/${n}.json`,
  'motion-primitives': (n) => `https://motion-primitives.com/c/${n}.json`,
  'kokonut-ui': (n) => `https://kokonutui.com/r/${n}.json`,
  fancy: (n) => `https://www.fancycomponents.dev/r/${n}.json`,
  'kibo-ui': (n) => `https://www.kibo-ui.com/r/${n}.json`,
  diceui: (n) => `https://diceui.com/r/default/${n}.json`,
  'lucide-animated': (n) => `https://lucide-animated.com/r/${n}.json`,
  '8bitcn': (n) => `https://www.8bitcn.com/r/${n}.json`,
  tailark: (n) => `https://tailark.com/r/${n}.json`,
  reui: (n) => `https://reui.io/r/radix-nova/${n}.json`,
  hextaui: (n) => `https://hextaui.com/r/${n}.json`,
  uitripled: (n) => `https://ui.tripled.work/r/${n}.json`,
  spectrumui: (n) => `https://ui.spectrumhq.in/r/${n}.json`,
  'blocks-so': (n) => `https://blocks.so/r/${n}.json`,
  'animate-ui': (n) => `https://animate-ui.com/r/${n}.json`,
  aceternity: (n) => `https://ui.aceternity.com/registry/${n}.json`,
}

const SAFE_NAME = /^[a-z0-9][a-z0-9-]*$/

export interface ShadcnCommand {
  id: string
  library: string
  command: string
}

/**
 * Comando shadcn para un item, o null si su librería no publica un registry shadcn
 * (Tremor, React Bits, UI Layouts, móviles…). Items cuya `source.url` ya es un JSON de
 * registry usan esa URL directamente.
 */
export function shadcnCommandFor(item: ManifestEntry): string | null {
  if (item.runtime === 'react-native') return null
  if (/^https:\/\/[^\s"]+\.json(\?[^\s"]*)?$/.test(item.source.url)) return `npx shadcn@latest add "${item.source.url}"`
  if (!SAFE_NAME.test(item.name) || !Object.hasOwn(SHADCN_REGISTRIES, item.library)) return null
  const urlFor = SHADCN_REGISTRIES[item.library]
  return urlFor === null ? `npx shadcn@latest add ${item.name}` : `npx shadcn@latest add "${urlFor!(item.name)}"`
}

/** Comandos para una lista de items; los componentes base de shadcn/ui se agrupan en uno solo. */
export function shadcnCommands(items: ManifestEntry[]): ShadcnCommand[] {
  const base: string[] = []
  const out: ShadcnCommand[] = []
  for (const it of items) {
    const cmd = shadcnCommandFor(it)
    if (!cmd) continue
    if (it.library === 'shadcn' && !cmd.includes('"')) base.push(it.name)
    else out.push({ id: it.id, library: it.library, command: cmd })
  }
  if (base.length) out.unshift({ id: base.map((n) => `shadcn/${n}`).join(', '), library: 'shadcn', command: `npx shadcn@latest add ${base.join(' ')}` })
  return out
}
