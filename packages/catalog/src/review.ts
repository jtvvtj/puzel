import { stringify as stringifyYaml } from 'yaml'

import type { VerifyResult } from './schema'

/**
 * Informe para revisar a mano los hallazgos PENDIENTES de una verificación: cada ERROR de Semgrep con su código
 * alrededor, agrupado por regla, y cada crítica de osv con su lockfile. Devuelve además borradores YAML (sin
 * `reason`/`verdict`) para pegar en data/semgrep-reviews.yml y data/osv-reviews.yml después de revisarlos.
 */
export function reviewReport(id: string, v: VerifyResult, readFile: (path: string) => string | null, context = 5) {
  const out: string[] = [`# Revisión de ${id} @ ${v.sha.slice(0, 10)}`]
  const pendingSg = (v.scans.semgrep?.errors ?? []).filter((e) => (e.status ?? (e.reviewed ? 'falso-positivo' : 'pendiente')) === 'pendiente')
  const byRule = new Map<string, typeof pendingSg>()
  for (const e of pendingSg) byRule.set(e.rule, [...(byRule.get(e.rule) ?? []), e])
  out.push(`\n## Semgrep: ${pendingSg.length} pendientes en ${byRule.size} reglas`)
  for (const [rule, list] of [...byRule].sort((a, b) => b[1].length - a[1].length)) {
    out.push(`\n### ${rule} (${list.length})`)
    for (const e of list) {
      const lines = (readFile(e.path) ?? '').split('\n')
      const from = Math.max(0, e.line - 1 - context)
      const snippet = lines
        .slice(from, e.line + context)
        .map((l, i) => `${from + i + 1 === e.line ? '>' : ' '} ${String(from + i + 1).padStart(5)} | ${l.slice(0, 200)}`)
        .join('\n')
      out.push(`\n- ${e.path}:${e.line} (huella ${e.hash})\n${snippet}`)
    }
  }
  const pendingOsv = (v.scans.osv.criticals ?? []).filter((c) => c.status === 'pendiente')
  out.push(`\n## osv: ${pendingOsv.length} críticas pendientes`)
  for (const c of pendingOsv) out.push(`- ${c.id} · ${c.pkg}@${c.version} (${c.source}) → https://osv.dev/vulnerability/${c.id}`)

  const today = new Date().toISOString().slice(0, 10)
  const sgDraft = pendingSg.length
    ? stringifyYaml({ [id]: pendingSg.map((e) => ({ rule: e.rule, path: e.path, hash: e.hash, verdict: 'falso-positivo', reason: 'TODO', reviewedAt: today })) })
    : ''
  const osvDraft = pendingOsv.length
    ? stringifyYaml({ [id]: pendingOsv.map((c) => ({ id: c.id, pkg: c.pkg, version: c.version, verdict: 'falso-positivo', reason: 'TODO', reviewedAt: today })) })
    : ''
  return { text: out.join('\n'), sgDraft, osvDraft, pending: pendingSg.length + pendingOsv.length }
}
