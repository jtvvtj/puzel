import { useMemo } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import MiniSearch from 'minisearch'
import { Search } from 'lucide-react'
import { items, manifest, CATEGORY_LABELS } from '@/lib/registry'
import { PreviewFrame } from '@/components/PreviewFrame'
import { LicenseBadge } from '@/components/LicenseBadge'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/cn'

const search = new MiniSearch({
  fields: ['title', 'description', 'tags', 'library', 'categories', 'name'],
  storeFields: ['id'],
  searchOptions: { prefix: true, fuzzy: 0.2, boost: { title: 3, tags: 2 } },
  extractField: (doc, f) => {
    const v = (doc as Record<string, unknown>)[f]
    return Array.isArray(v) ? v.join(' ') : String(v ?? '')
  },
})
search.addAll(items)

export function BookPage() {
  const s = useSearch({ from: '/book' })
  const navigate = useNavigate({ from: '/book' })
  const theme = useTheme((t) => t.theme)
  const set = (patch: Record<string, string | undefined>) => navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })

  const filtered = useMemo(() => {
    let list = items
    if (s.q?.trim()) {
      const ids = new Set(search.search(s.q).map((r) => r.id as string))
      list = list.filter((i) => ids.has(i.id))
    }
    if (s.cat) list = list.filter((i) => i.categories.includes(s.cat as never))
    if (s.lib) list = list.filter((i) => i.library === s.lib)
    if (s.lic) list = list.filter((i) => i.source.licenseKind === s.lic)
    if (s.platform) list = list.filter((i) => i.platforms.includes(s.platform as never))
    return list
  }, [s.q, s.cat, s.lib, s.lic, s.platform])

  const catCounts = useMemo(() => {
    const m = new Map<string, number>()
    for (const i of items) for (const c of i.categories) m.set(c, (m.get(c) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [])

  return (
    <div className="flex h-full">
      <aside className="hidden w-60 shrink-0 overflow-y-auto border-r p-3 md:block">
        <FilterGroup title="Categoría">
          <Chip active={!s.cat} onClick={() => set({ cat: undefined })}>Todas <Count n={items.length} /></Chip>
          {catCounts.map(([c, n]) => (
            <Chip key={c} active={s.cat === c} onClick={() => set({ cat: s.cat === c ? undefined : c })}>
              {CATEGORY_LABELS[c] ?? c} <Count n={n} />
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup title="Librería">
          {manifest.libraries.map((l) => (
            <Chip key={l.library} active={s.lib === l.library} onClick={() => set({ lib: s.lib === l.library ? undefined : l.library })}>
              {l.title} <Count n={items.filter((i) => i.library === l.library).length} />
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup title="Licencia">
          {(['permissive', 'attribution', 'restricted'] as const).map((k) => (
            <Chip key={k} active={s.lic === k} onClick={() => set({ lic: s.lic === k ? undefined : k })}>
              <LicenseBadge kind={k} />
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup title="Plataforma">
          {(['web', 'mobile'] as const).map((p) => (
            <Chip key={p} active={s.platform === p} onClick={() => set({ platform: s.platform === p ? undefined : p })}>
              {p === 'web' ? 'Web' : 'Mobile'}
            </Chip>
          ))}
        </FilterGroup>
      </aside>
      <section className="min-w-0 flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 border-b bg-background/90 p-3 backdrop-blur">
          <label className="relative block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              autoFocus
              value={s.q ?? ''}
              onChange={(e) => set({ q: e.target.value || undefined })}
              placeholder={`Buscar en ${items.length} componentes…  (ej. "boton brillante", "background", "pricing")`}
              className="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            />
          </label>
          <p className="mt-2 text-xs text-muted-foreground">{filtered.length} resultados</p>
        </div>
        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((i) => (
            <Link
              key={i.id}
              to="/book/$lib/$name"
              params={{ lib: i.library, name: i.name }}
              className="group overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-lg"
            >
              <div className="pointer-events-none relative border-b bg-muted/20">
                <PreviewFrame id={i.id} theme={theme} height={220} />
              </div>
              <div className="flex items-start justify-between gap-2 p-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-medium group-hover:underline">{i.title}</h3>
                  <p className="truncate text-xs text-muted-foreground">{i.library} · {i.categories.map((c) => CATEGORY_LABELS[c] ?? c).join(', ')}</p>
                </div>
                <LicenseBadge kind={i.source.licenseKind} />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h4 className="mb-1.5 px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{title}</h4>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  )
}
function Chip({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn('flex items-center justify-between rounded-md px-2 py-1 text-left text-sm hover:bg-accent', active && 'bg-accent font-medium')}>
      {children}
    </button>
  )
}
const Count = ({ n }: { n: number }) => <span className="text-xs text-muted-foreground tabular-nums">{n}</span>
