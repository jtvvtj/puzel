/** Una entrada del catálogo → su fila compacta en data/apps/index.json (la usan `build` y `categorias`). */
import { programaBase } from './programas-base'
import { type AppEntry, type IndexRow, SCORE_KEYS } from './schema'

export function toRow(e: AppEntry): IndexRow {
  const desc = e.description ?? ''
  return {
    id: e.id,
    r: e.repo,
    d: desc.length > 240 ? `${desc.slice(0, 237)}…` : desc,
    h: e.homepage,
    k: e.kind,
    p: e.platforms,
    c: e.categories,
    s: e.stack,
    l: e.license,
    st: e.metrics.stars,
    fo: e.metrics.forks,
    is: e.metrics.openIssues,
    pu: e.metrics.pushedAt.slice(0, 10),
    cr: e.metrics.createdAt?.slice(0, 10) ?? null,
    lang: e.metrics.primaryLanguage,
    rel: e.metrics.latestRelease?.tag ?? null,
    sc: e.score,
    t: e.tier,
    top: e.top ? 1 : 0,
    ci: e.ci.state,
    sec: { pol: e.security.securityPolicy ? 1 : 0, bot: e.security.dependencyBot, ssf: e.security.scorecard, ...(e.security.osv ? { osv: [e.security.osv.critical, e.security.osv.high] as [number, number] } : {}) },
    v: e.verify
      ? {
          ok: e.verify.tier === 'T2',
          at: e.verify.at.slice(0, 10),
          pm: e.verify.packageManager,
          sha: e.verify.sha.slice(0, 10),
          ...(e.verify.observations?.length ? { ob: groupObservations(e.verify.observations) } : {}),
        }
      : null,
    sha: e.metrics.headSha?.slice(0, 10) ?? null,
    src: e.sources,
    sb: SCORE_KEYS.map((k) => e.scoreBreakdown[k] ?? 0),
    ...(e.necesita?.length ? { nx: e.necesita } : {}),
    ...(programaBase(e.repo) ? { es: programaBase(e.repo)!.que } : {}),
  }
}

/** Observaciones con la misma explicación se muestran una sola vez, con todas sus referencias. */
function groupObservations(obs: { kind: 'semgrep' | 'osv'; ref: string; detail: string }[]) {
  const groups = new Map<string, { k: 'semgrep' | 'osv'; refs: string[]; d: string }>()
  for (const o of obs) {
    const key = `${o.kind}\u0000${o.detail}`
    const g = groups.get(key) ?? { k: o.kind, refs: [], d: o.detail }
    g.refs.push(o.ref)
    groups.set(key, g)
  }
  return [...groups.values()].map((g) => ({ k: g.k, r: g.refs.length > 3 ? `${g.refs.slice(0, 3).join(' · ')} (+${g.refs.length - 3})` : g.refs.join(' · '), d: g.d }))
}
