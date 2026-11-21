/**
 * Panel de filtros del libro (barra lateral en desktop, drawer en mobile).
 * - "Mi biblioteca": todos / favoritos / colecciones.
 * - Facetas combinables (OR dentro del grupo, AND entre grupos) con contadores que
 *   reflejan el resto de filtros activos.
 */
import { useState, type ReactNode } from 'react'
import { ChevronDown, FolderOpen, Heart, LayoutGrid, Plus, Search } from '@/components/icons'
import type { LibraryView } from '@/components/book/view'
import type { ItemCollection } from '@/lib/collections'
import { createCollection } from '@/lib/collections'
import { catLabel, libTitle } from '@/components/book/catalog'
import { CategoryIcon } from '@/components/book/CategoryIcon'
import { LicenseBadge } from '@/components/LicenseBadge'
import { toast } from '@/components/ui'
import { cn } from '@/lib/cn'

export type FacetKey = 'cat' | 'lib' | 'lic' | 'platform' | 'status'
export type FacetOption = { value: string; label: string; count: number }

type Props = {
  view: LibraryView
  onView: (v: LibraryView) => void
  totalCount: number
  favoritesCount: number
  collections: ItemCollection[]
  facets: Record<FacetKey, FacetOption[]>
  selected: Record<FacetKey, string[]>
  onToggle: (key: FacetKey, value: string) => void
  onClear: () => void
  activeCount: number
}

export function FiltersPanel({ view, onView, totalCount, favoritesCount, collections, facets, selected, onToggle, onClear, activeCount }: Props) {
  const [newName, setNewName] = useState<string | null>(null)
  return (
    <nav aria-label="Filtros" className="flex flex-col gap-5 pb-6 text-sm">
      <Section title="Mi biblioteca">
        <ViewButton active={view.kind === 'all'} onClick={() => onView({ kind: 'all' })} icon={<LayoutGrid />} count={totalCount}>
          Todos los componentes
        </ViewButton>
        <ViewButton active={view.kind === 'favorites'} onClick={() => onView({ kind: 'favorites' })} icon={<Heart />} count={favoritesCount}>
          Favoritos
        </ViewButton>
        {collections.map((c) => (
          <ViewButton
            key={c.id}
            active={view.kind === 'collection' && view.id === c.id}
            onClick={() => onView({ kind: 'collection', id: c.id })}
            icon={<FolderOpen />}
            count={c.itemIds.length}
          >
            {c.name}
          </ViewButton>
        ))}
        {newName == null ? (
          <button
            type="button"
            onClick={() => setNewName('')}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Plus className="size-4" /> Nueva colección
          </button>
        ) : (
          <form
            className="px-1 pt-1"
            onSubmit={async (e) => {
              e.preventDefault()
              const name = newName.trim()
              if (!name) return setNewName(null)
              const id = await createCollection(name)
              setNewName(null)
              if (id) {
                toast(`Colección «${name}» creada`)
                onView({ kind: 'collection', id })
              }
            }}
          >
            <input
              autoFocus
              aria-label="Nombre de la colección"
              value={newName}
              maxLength={60}
              onChange={(e) => setNewName(e.target.value)}
              onBlur={() => !newName.trim() && setNewName(null)}
              onKeyDown={(e) => e.key === 'Escape' && setNewName(null)}
              placeholder="Ej. Proyecto X"
              className="h-8 w-full rounded-lg border bg-background px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </form>
        )}
      </Section>

      <div className="flex items-center justify-between border-t pt-4">
        <span className="px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Filtros</span>
        {activeCount > 0 && (
          <button type="button" onClick={onClear} className="rounded px-2 text-xs font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            Limpiar ({activeCount})
          </button>
        )}
      </div>

      <Facet title="Categoría" options={facets.cat} selected={selected.cat} onToggle={(v) => onToggle('cat', v)} limit={10} icon={(v) => <CategoryIcon category={v} className="size-3.5" />} />
      <Facet title="Librería" options={facets.lib} selected={selected.lib} onToggle={(v) => onToggle('lib', v)} limit={8} searchable />
      <Facet
        title="Licencia"
        options={facets.lic}
        selected={selected.lic}
        onToggle={(v) => onToggle('lic', v)}
        render={(o) => <LicenseBadge kind={o.value as 'permissive'} />}
      />
      <Facet title="Plataforma" options={facets.platform} selected={selected.platform} onToggle={(v) => onToggle('platform', v)} />
      <Facet title="Estado" options={facets.status} selected={selected.status} onToggle={(v) => onToggle('status', v)} />
    </nav>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-1.5 px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{title}</h2>
      <div className="flex flex-col gap-px">{children}</div>
    </div>
  )
}

function ViewButton({ active, onClick, icon, count, children }: { active: boolean; onClick: () => void; icon: ReactNode; count: number; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground',
        active && 'bg-accent font-medium text-foreground [&_svg]:text-primary',
      )}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
    </button>
  )
}

function Facet({
  title,
  options,
  selected,
  onToggle,
  limit,
  searchable,
  icon,
  render,
}: {
  title: string
  options: FacetOption[]
  selected: string[]
  onToggle: (v: string) => void
  limit?: number
  searchable?: boolean
  icon?: (v: string) => ReactNode
  render?: (o: FacetOption) => ReactNode
}) {
  const [open, setOpen] = useState(true)
  const [all, setAll] = useState(false)
  const [filter, setFilter] = useState('')
  const id = `facet-${title}`
  if (!options.length) return null
  let list = options
  if (filter) list = list.filter((o) => o.label.toLowerCase().includes(filter.toLowerCase()))
  const hidden = limit && !all && !filter ? Math.max(0, list.length - limit) : 0
  // las opciones seleccionadas siempre se ven aunque queden fuera del límite
  const shown = hidden ? [...list.slice(0, limit), ...list.slice(limit).filter((o) => selected.includes(o.value))] : list
  return (
    <section aria-labelledby={id}>
      <h3 id={id}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-[13px] font-semibold hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <span>
            {title}
            {selected.length > 0 && <span className="ml-1.5 rounded-full bg-primary/10 px-1.5 text-[11px] font-medium text-primary">{selected.length}</span>}
          </span>
          <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', !open && '-rotate-90')} />
        </button>
      </h3>
      {open && (
        <div className="mt-1 flex flex-col gap-px">
          {searchable && options.length > limit! && (
            <label className="relative mx-1 mb-1 block">
              <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <span className="sr-only">Filtrar {title.toLowerCase()}</span>
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={`Filtrar ${title.toLowerCase()}…`}
                className="h-7 w-full rounded-md border bg-background pr-2 pl-7 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          )}
          {shown.map((o) => {
            const on = selected.includes(o.value)
            return (
              <label
                key={o.value}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-[13px] transition-colors hover:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                  o.count === 0 && !on && 'opacity-50',
                )}
              >
                <input type="checkbox" checked={on} onChange={() => onToggle(o.value)} className="tgh-check" />
                {icon && <span className="text-muted-foreground">{icon(o.value)}</span>}
                <span className="min-w-0 flex-1 truncate">{render ? render(o) : o.label}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{o.count}</span>
              </label>
            )
          })}
          {hidden > 0 && (
            <button type="button" onClick={() => setAll(true)} className="rounded-lg px-2 py-1 text-left text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              Ver {hidden} más…
            </button>
          )}
          {all && limit && options.length > limit && !filter && (
            <button type="button" onClick={() => setAll(false)} className="rounded-lg px-2 py-1 text-left text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              Ver menos
            </button>
          )}
        </div>
      )}
    </section>
  )
}

/** Estados visibles en el libro (los `broken` se ocultan antes). */
export const STATUS_LABELS: Record<string, string> = { ok: 'Verificado', untested: 'Sin probar' }

export const facetLabel = (key: FacetKey, value: string) =>
  key === 'cat' ? catLabel(value) : key === 'lic' ? ({ permissive: 'Libre', attribution: 'Atribución', restricted: 'Uso privado' } as Record<string, string>)[value] ?? value : key === 'platform' ? (value === 'web' ? 'Web' : 'Mobile') : key === 'status' ? (STATUS_LABELS[value] ?? value) : libTitle(value)
