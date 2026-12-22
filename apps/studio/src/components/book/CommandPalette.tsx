/**
 * Paleta de comandos global (⌘K / Ctrl+K): salta a cualquier componente, colección o sección.
 * Patrón ARIA combobox + listbox con aria-activedescendant.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowRight, Boxes, CornerDownLeft, FolderOpen, Heart, History, Library, Moon, Search, Sun } from '@/components/icons'
import type { ManifestIndexEntry as ManifestEntry } from '@puzel/registry/schema'
import { indexById as itemsById } from '@/lib/registry-index'
import { useCollections } from '@/lib/collections'
import { GRUPOS } from '@/lib/secciones'
import { normalize } from './text'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/cn'
import { Dialog, Highlight, Kbd } from '../ui'
import { catLabel, getRecent, highlightTerms, libTitle, searchItems, sortItems, bookItems } from './catalog'
import { CategoryIcon } from './CategoryIcon'
import { setLibraryView } from './view'

import { closePalette, usePalette } from './overlays'
import { useT } from '@/lib/idioma'

export { openPalette, usePalette } from './overlays'

type Entry = { key: string; group: string; label: ReactNode; hint?: ReactNode; icon: ReactNode; run: () => void; text: string }

export function CommandPalette() {
  const t = useT()
  const open = usePalette((s) => s.open)
  const close = closePalette
  const navigate = useNavigate()
  const collections = useCollections()
  const { theme, toggle } = useTheme()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (open) {
      setQ('')
      setActive(0)
    }
  }, [open])

  const go = (item: ManifestEntry) => {
    close()
    void navigate({ to: '/book/$lib/$name', params: { lib: item.library, name: item.name } })
  }

  const entries = useMemo<Entry[]>(() => {
    if (!open) return []
    const out: Entry[] = []
    const query = q.trim()
    if (query) {
      const hits = searchItems(query)
      const list = sortItems(
        bookItems.filter((i) => hits.has(i.id) && !i.id.includes('#')),
        'relevance',
        hits,
      ).slice(0, 40)
      for (const i of list) {
        const terms = highlightTerms(query, hits.get(i.id))
        out.push({
          key: i.id,
          group: t('piezas.comun.piezas'),
          text: i.title,
          icon: <CategoryIcon category={i.categories[0] ?? 'misc'} />,
          label: <Highlight text={i.title} terms={terms} />,
          hint: `${libTitle(i.library)} · ${catLabel(i.categories[0] ?? 'misc')}`,
          run: () => go(i),
        })
      }
    } else {
      for (const id of getRecent().slice(0, 6)) {
        const i = itemsById.get(id)
        if (!i) continue
        out.push({ key: 'r:' + id, group: t('piezas.paleta.vistos_recientemente'), text: i.title, icon: <History />, label: i.title, hint: libTitle(i.library), run: () => go(i) })
      }
    }
    const nav: Omit<Entry, 'group'>[] = [
      ...GRUPOS.flatMap((g) =>
        g.items.map(({ to, label, icon: Icon }) => ({
          key: `n:${to}`,
          text: `${label} ${g.titulo}${to === '/book' ? ' libro componentes' : to === '/canvas' ? ' canvas lienzo' : ''}`,
          icon: <Icon />,
          label,
          hint: g.titulo,
          run: () => {
            if (to === '/book') setLibraryView({ kind: 'all' })
            void navigate({ to })
          },
        })),
      ),
      { key: 'n:fav', text: `Favoritos ${t('piezas.paleta.ver_favoritos')}`, icon: <Heart />, label: t('piezas.paleta.ver_favoritos'), run: () => (setLibraryView({ kind: 'favorites' }), navigate({ to: '/book' })) },
      ...collections.map((c) => ({
        key: 'c:' + c.id,
        text: `Colección ${t('piezas.paleta.coleccion_label', { nombre: c.name })}`,
        icon: <FolderOpen />,
        label: t('piezas.paleta.coleccion_label', { nombre: c.name }),
        hint: `${c.itemIds.length}`,
        run: () => (setLibraryView({ kind: 'collection', id: c.id }), navigate({ to: '/book' })),
      })),
      { key: 'n:apps', text: `Apps catálogo ${t('piezas.paleta.catalogo_apps')}`, icon: <Boxes />, label: t('piezas.paleta.catalogo_apps'), run: () => navigate({ to: '/apps' }) },
      { key: 'n:res', text: `Más letras íconos dibujos recursos ${t('piezas.paleta.mas_recursos')}`, icon: <Library />, label: t('piezas.paleta.mas_recursos'), run: () => navigate({ to: '/resources' }) },
      { key: 'n:theme', text: `Tema oscuro claro ${t('piezas.paleta.tema_oscuro')} ${t('piezas.paleta.tema_claro')}`, icon: theme === 'dark' ? <Sun /> : <Moon />, label: theme === 'dark' ? t('piezas.paleta.tema_claro') : t('piezas.paleta.tema_oscuro'), run: toggle },
    ]
    const nq = normalize(q.trim())
    const van = nav.filter((n) => !nq || normalize(n.text).includes(nq)).map((n) => ({ ...n, group: t('piezas.paleta.ir_a') }))
    // si lo que escribió es el nombre de una sección, va primero
    return nq ? [...van, ...out] : [...out, ...van]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, q, collections, theme, t])

  useEffect(() => setActive(0), [q])
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const run = (e?: Entry) => {
    if (!e) return
    close()
    e.run()
  }

  let lastGroup = ''
  const idBase = 'puzel-cmd'
  return (
    <Dialog open={open} onClose={close} title={t('piezas.comun.buscar')} hideTitle side="top" initialFocus="#puzel-cmd-input" className="max-h-[min(70vh,560px)]">
      <div className="flex items-center gap-2 px-4">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          id="puzel-cmd-input"
          role="combobox"
          aria-expanded="true"
          aria-controls={`${idBase}-list`}
          aria-activedescendant={entries[active] ? `${idBase}-${active}` : undefined}
          aria-autocomplete="list"
          aria-label={t('piezas.paleta.buscar_piezas_comandos')}
          autoComplete="off"
          spellCheck={false}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') e.preventDefault(), setActive((a) => Math.min(a + 1, entries.length - 1))
            else if (e.key === 'ArrowUp') e.preventDefault(), setActive((a) => Math.max(a - 1, 0))
            else if (e.key === 'Home') e.preventDefault(), setActive(0)
            else if (e.key === 'End') e.preventDefault(), setActive(entries.length - 1)
            else if (e.key === 'Enter') e.preventDefault(), run(entries[active])
          }}
          placeholder={t('piezas.paleta.placeholder')}
          className="h-14 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
        <Kbd>Esc</Kbd>
      </div>
      <ul id={`${idBase}-list`} ref={listRef} role="listbox" aria-label={t('piezas.paleta.resultados')} className="max-h-[min(55vh,440px)] overflow-y-auto p-2">
        {entries.length === 0 && <li className="px-3 py-10 text-center text-sm text-muted-foreground">{t('piezas.paleta.sin_resultados', { q })}</li>}
        {entries.map((e, k) => {
          const header = e.group !== lastGroup ? e.group : null
          lastGroup = e.group
          return (
            <li key={e.key} role="presentation">
              {header && (
                <div role="presentation" className="px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  {header}
                </div>
              )}
              <div
                id={`${idBase}-${k}`}
                data-idx={k}
                role="option"
                aria-selected={k === active}
                onPointerMove={() => setActive(k)}
                onClick={() => run(e)}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground',
                  k === active && 'bg-accent',
                )}
              >
                {e.icon}
                <span className="min-w-0 flex-1 truncate">{e.label}</span>
                {e.hint && <span className="shrink-0 truncate text-xs text-muted-foreground">{e.hint}</span>}
                {k === active && (e.group === t('piezas.comun.piezas') ? <CornerDownLeft className="!size-3.5" aria-hidden /> : <ArrowRight className="!size-3.5" aria-hidden />)}
              </div>
            </li>
          )
        })}
      </ul>
      <div className="flex items-center gap-3 px-4 py-2 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> {t('piezas.paleta.navegar')}
        </span>
        <span className="flex items-center gap-1">
          <Kbd>↵</Kbd> {t('piezas.paleta.abrir')}
        </span>
        <span className="ml-auto hidden sm:inline">{t('piezas.comun.pieza_cuantas', { n: bookItems.filter((i) => !i.id.includes('#')).length })}</span>
      </div>
    </Dialog>
  )
}

