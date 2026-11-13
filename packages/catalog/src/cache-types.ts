import type { SourceName } from './schema'

export interface DiscoveredRepo {
  repo: string
  sources: SourceName[]
  tags?: string[]
}
export interface DiscoveredFile {
  generatedAt: string
  perSource: Record<string, number>
  repos: Record<string, DiscoveredRepo>
}

export interface EnrichedRepo {
  full: string
  url: string
  description: string | null
  homepage: string | null
  stars: number
  forks: number
  pushedAt: string
  createdAt: string | null
  archived: boolean
  template: boolean
  fork: boolean
  disabled: boolean
  mirror: boolean
  securityPolicy: boolean
  license: string | null
  topics: string[]
  primaryLanguage: string | null
  languages: string[]
  latestRelease: { tag: string; publishedAt: string | null } | null
  openIssues: number
  defaultBranch: string | null
  headSha: string | null
  ci: 'success' | 'pending' | 'failure' | 'none'
  rootFiles: string[] | null
  deps: string[] | null
  depBot: 'dependabot' | 'renovate' | 'none'
  fetchedAt: string
}

export interface EnrichedFile {
  generatedAt: string
  /** clave: owner/repo canónico en minúsculas */
  repos: Record<string, EnrichedRepo>
  /** claves de discovered que no existen (404/privados/DMCA) */
  notFound: string[]
  /** alias: clave descubierta → clave canónica (renombrados/transferidos) */
  aliases: Record<string, string>
}

export interface ScorecardEntry {
  score: number | null
  date: string | null
  vulns: number | null
  fetchedAt: string
}
