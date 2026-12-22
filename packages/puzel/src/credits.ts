/**
 * Créditos: cada pieza que Puzel encaja lleva su origen. Dos lugares:
 *  - una cabecera `Origen:` al inicio de cada archivo copiado (autor, repositorio, licencia, enlace);
 *  - `CREDITS.md` en la raíz del proyecto, acumulativo: por librería, sus piezas con enlace, autor, licencia, fecha
 *    en que se agregaron y el texto completo de la licencia (MIT y similares exigen conservarlo).
 * Los datos salen de `source` (item.json) y de library.json; no se le pide nada al modelo.
 */
import type { ManifestEntry, ManifestLike } from '@puzel/exporter'
import { t as tr } from './idioma'

export const CREDITS_FILE = 'CREDITS.md'
/** nombre anterior del archivo de avisos (se reemplaza por CREDITS.md) */
export const LEGACY_NOTICES_FILE = 'THIRD_PARTY_NOTICES.puzel.md'
const MARK = 'Origen:'

type Lib = ManifestLike['libraries'][number]

export interface CreditEntry {
  id: string
  /** fecha (AAAA-MM-DD) en que Puzel agregó la pieza al proyecto */
  addedAt: string
}

const KIND: Record<string, string> = {
  get permissive() { return tr('cli-3.creditos.permisiva') },
  get attribution() { return tr('cli-3.comun.atribucion') },
  get restricted() { return tr('cli-3.creditos.restringida_larga') },
}

/** Comentario de origen para un archivo, según su extensión. `null` si el formato no admite comentarios (JSON). */
export function originHeader(path: string, item: ManifestEntry, lib: Lib | undefined): string | null {
  const s = item.source
  const lines = [
    `${MARK} ${lib?.title ?? item.library} — ${item.title}${s.author ? ` · ${s.author}` : ''}`,
    `${tr('cli-3.comun.licencia')} ${s.license}${KIND[s.licenseKind] ? ` (${KIND[s.licenseKind]})` : ''}`,
    `${tr('cli-3.creditos.fuente')} ${s.url}`,
    ...(s.repo && s.repo !== s.url ? [`${tr('cli-3.comun.repositorio')} ${s.repo}`] : []),
    tr('cli-3.creditos.agregado', { file: CREDITS_FILE }),
  ]
  if (/\.(tsx?|jsx?|mjs|cjs|css)$/.test(path)) return `/*\n${lines.map((l) => ` * ${l}`).join('\n')}\n */\n`
  if (/\.(md|mdx|html)$/.test(path)) return `<!--\n${lines.join('\n')}\n-->\n`
  return null
}

/** Antepone la cabecera de origen (si no la tiene ya). Respeta una directiva inicial como "use client". */
export function withOrigin(path: string, content: string, item: ManifestEntry, lib: Lib | undefined): string {
  const head = originHeader(path, item, lib)
  if (!head || content.slice(0, 400).includes(MARK)) return content
  const directive = /^\s*(["'])use (client|server|strict)\1;?[ \t]*\n/.exec(content)
  // los comentarios antes de la directiva la invalidan en algunos bundlers: la cabecera va después
  if (directive) return directive[0] + head + content.slice(directive[0].length)
  return head + content
}

/** `src/components/<librería>/<nombre>/...` → id de la pieza (`<librería>/<nombre>`). */
export function pieceOfPath(path: string): string | null {
  const m = /(?:^|\/)components\/([^/]+)\/([^/]+)\//.exec(path)
  return m ? `${m[1]}/${m[2]}` : null
}

/** CREDITS.md completo a partir de las piezas instaladas. */
export function creditsMd(entries: CreditEntry[], manifest: ManifestLike, licenseText: (library: string) => string | null): string {
  const byId = new Map(manifest.items.map((i) => [i.id, i]))
  const libs = new Map(manifest.libraries.map((l) => [l.library, l]))
  const groups = new Map<string, { item: ManifestEntry; addedAt: string }[]>()
  for (const e of entries) {
    const item = byId.get(e.id)
    if (!item) continue
    const g = groups.get(item.library) ?? []
    g.push({ item, addedAt: e.addedAt })
    groups.set(item.library, g)
  }
  const out = [
    tr('cli-3.creditos.titulo'),
    '',
    tr('cli-3.creditos.intro'),
    tr('cli-3.creditos.gracias_1'),
    tr('cli-3.creditos.gracias_2'),
    '',
  ]
  const restricted = [...groups.values()].flat().filter(({ item }) => item.source.licenseKind === 'restricted' || libs.get(item.library)?.licenseKind === 'restricted')
  if (restricted.length) {
    out.push(
      tr('cli-3.creditos.restringida_1'),
      tr('cli-3.creditos.restringida_2'),
      tr('cli-3.creditos.restringida_3'),
      ...restricted.map(({ item }) => `> - \`${item.id}\` (${item.source.license})`),
      '',
    )
  }
  for (const [library, list] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const lib = libs.get(library)
    out.push(`## ${lib?.title ?? library}`, '')
    if (lib?.url) out.push(`- ${tr('cli-3.creditos.sitio')} ${lib.url}`)
    if (lib?.repo) out.push(`- ${tr('cli-3.comun.repositorio')} ${lib.repo}`)
    out.push(`- ${tr('cli-3.comun.licencia')} ${lib?.license ?? list[0]!.item.source.license}`, '')
    out.push(tr('cli-3.creditos.cabecera_tabla'), '|---|---|---|---|---|')
    for (const { item, addedAt } of list.sort((a, b) => a.item.id.localeCompare(b.item.id))) {
      const s = item.source
      out.push(`| ${item.title} (\`${item.id}\`) | ${s.author ?? '—'} | ${s.license} | ${s.url} | ${addedAt} |`)
    }
    out.push('')
    if (lib?.notes) out.push(`> ${lib.notes}`, '')
    const attributions = [...new Set(list.map(({ item }) => item.source.attribution).filter(Boolean))]
    if (attributions.length) out.push(...attributions.map((a) => `> ${a}`), '')
    const t = licenseText(library)
    out.push(t ? '<details><summary>' + tr('cli-3.creditos.texto_licencia') + '</summary>\n\n```text\n' + t.trim() + '\n```\n\n</details>' : tr('cli-3.creditos.sin_texto_licencia'), '')
  }
  return out.join('\n')
}
