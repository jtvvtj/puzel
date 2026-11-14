/**
 * Panel de filtros del catálogo de apps: tipo, nivel (tier), plataforma, licencia, stack,
 * categoría y rango de score. Cada faceta muestra cuántos repos tiene en todo el índice.
 */
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { activeFilterCount, LICENSE_FAMILIES, type Filters } from './catalog'

export type Facet = { value: string; count: number; label?: string; hint?: string }

function FacetGroup({
  title,
  values,
  selected,
  onToggle,
  initial = Infinity,
}: {
  title: string
  values: Facet[]
  selected: Set<string>
  onToggle: (v: string) => void
  initial?: number
}) {
  const [all, setAll] = useState(false)
  if (!values.length) return null
  // los seleccionados siempre visibles aunque estén fuera del corte
  const shown = all ? values : values.filter((v, i) => i < initial || selected.has(v.value))
  return (
    <fieldset>
      <legend className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
        {selected.size > 0 && <span className="ml-1.5 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{selected.size}</span>}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {shown.map((v) => {
          const on = selected.has(v.value)
          return (
            <button
              key={v.value}
              type="button"
              aria-pressed={on}
              title={v.hint}
              onClick={() => onToggle(v.value)}
              className={cn(
                'rounded-full border px-2.5 py-0.5 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                on ? 'border-foreground bg-foreground text-background' : 'bg-card hover:bg-accent',
              )}
            >
              {v.label ?? v.value} <span className="tabular-nums opacity-60">{v.count.toLocaleString('es')}</span>
            </button>
          )
        })}
      </div>
      {values.length > initial && (
        <button type="button" onClick={() => setAll(!all)} className="mt-1.5 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
          {all ? 'Ver menos' : `Ver todos (${values.length})`}
        </button>
      )}
    </fieldset>
  )
}

export type FacetSet = {
  kinds: Facet[]
  tiers: Facet[]
  plats: Facet[]
  licFamilies: Facet[]
  licenses: Facet[]
  stacks: Facet[]
  cats: Facet[]
}
type SetKey = 'kinds' | 'tiers' | 'plats' | 'licFamilies' | 'licenses' | 'stacks' | 'cats'

export function AppsFilters({
  facets,
  filters,
  onChange,
  onClear,
}: {
  facets: FacetSet
  filters: Filters
  onChange: (f: Filters) => void
  onClear: () => void
}) {
  const toggle = (key: SetKey) => (v: string) => {
    const n = new Set(filters[key])
    if (n.has(v)) n.delete(v)
    else n.add(v)
    onChange({ ...filters, [key]: n })
  }
  const count = activeFilterCount(filters)
  const setScore = (min: number, max: number) => onChange({ ...filters, minScore: Math.min(min, max), maxScore: Math.max(min, max) })

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Filtros</h2>
        {count > 0 && (
          <button type="button" onClick={onClear} className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
            Limpiar ({count})
          </button>
        )}
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={filters.onlyTop} onChange={(e) => onChange({ ...filters, onlyTop: e.target.checked })} className="accent-primary" />
        Solo top curado
      </label>

      <fieldset>
        <legend className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          Score: {filters.minScore}–{filters.maxScore}
        </legend>
        <div className="space-y-1">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-8">mín</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={filters.minScore}
              onChange={(e) => setScore(Number(e.target.value), filters.maxScore)}
              className="w-full accent-primary"
              aria-label="Score mínimo"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-8">máx</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={filters.maxScore}
              onChange={(e) => setScore(filters.minScore, Number(e.target.value))}
              className="w-full accent-primary"
              aria-label="Score máximo"
            />
          </label>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {[
            ['Todos', 0, 100],
            ['≥ 60', 60, 100],
            ['≥ 75', 75, 100],
            ['≥ 90', 90, 100],
          ].map(([label, min, max]) => {
            const on = filters.minScore === min && filters.maxScore === max
            return (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                onClick={() => setScore(min as number, max as number)}
                className={cn('rounded-md border px-2 py-0.5 text-xs', on ? 'border-foreground bg-foreground text-background' : 'bg-card hover:bg-accent')}
              >
                {label}
              </button>
            )
          })}
        </div>
      </fieldset>

      <FacetGroup title="Nivel" values={facets.tiers} selected={filters.tiers} onToggle={toggle('tiers')} />
      <FacetGroup title="Tipo" values={facets.kinds} selected={filters.kinds} onToggle={toggle('kinds')} />
      <FacetGroup title="Plataforma" values={facets.plats} selected={filters.plats} onToggle={toggle('plats')} />
      <FacetGroup title="Licencia" values={facets.licFamilies} selected={filters.licFamilies} onToggle={toggle('licFamilies')} />
      <FacetGroup title="Licencia (SPDX)" values={facets.licenses} selected={filters.licenses} onToggle={toggle('licenses')} initial={8} />
      <FacetGroup title="Stack" values={facets.stacks} selected={filters.stacks} onToggle={toggle('stacks')} initial={18} />
      <FacetGroup title="Categoría" values={facets.cats} selected={filters.cats} onToggle={toggle('cats')} initial={18} />

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Las familias de licencia son orientativas ({Object.values(LICENSE_FAMILIES)
          .map((f) => f.label.toLowerCase())
          .join(', ')}
        ). Antes de usar un repo lee su LICENSE.
      </p>
    </div>
  )
}
