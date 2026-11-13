import { parseGithubRepo } from './github'

/** Extrae owner/repo de links GitHub en un README, opcionalmente solo bajo ciertos encabezados. */
export function extractRepoLinks(md: string, sections?: RegExp, skip?: RegExp): string[] {
  const heads: string[] = []
  const out = new Set<string>()
  for (const line of md.split('\n')) {
    const h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line)
    if (h) {
      const level = h[1]!.length
      heads.length = level - 1
      heads[level - 1] = h[2]!.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim()
      continue
    }
    const active = heads.filter(Boolean)
    if (sections && !active.some((x) => sections.test(x))) continue
    if (skip && active.some((x) => skip.test(x))) continue
    for (const m of line.matchAll(/https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+/g)) {
      const full = parseGithubRepo(m[0])
      if (full) out.add(full)
    }
  }
  return [...out]
}
