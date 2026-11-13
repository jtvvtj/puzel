/**
 * Diálogo global "Guardar en colección". Se abre desde cualquier tarjeta o detalle con
 * `openSaveDialog([ids])` y se monta una sola vez en el AppShell.
 */
import { useState } from 'react'
import { Check, FolderPlus, Heart, Plus } from 'lucide-react'
import { create } from 'zustand'
import { createCollection, toggleFavorite, toggleInCollection, useCollections, useFavorites, updateCollection } from '@/lib/collections'
import { itemsById } from '@/lib/registry'
import { cn } from '@/lib/cn'
import { Button, Dialog, toast } from '../ui'
import { realId } from './catalog'

const useSave = create<{ ids: string[] | null }>(() => ({ ids: null }))
export const openSaveDialog = (ids: string[]) => useSave.setState({ ids: ids.map(realId) })

export function SaveDialog() {
  const ids = useSave((s) => s.ids)
  const close = () => useSave.setState({ ids: null })
  const collections = useCollections()
  const favorites = useFavorites()
  const [name, setName] = useState('')
  const single = ids?.length === 1 ? itemsById.get(ids[0]!) : undefined

  const create = async () => {
    if (!ids || !name.trim()) return
    const id = await createCollection(name, ids)
    if (id) toast(`Colección «${name.trim()}» creada`)
    else toast('No se pudo guardar (IndexedDB no disponible)')
    setName('')
  }
  const addAll = async (colId: string) => {
    if (!ids) return
    const c = collections.find((x) => x.id === colId)
    if (!c) return
    if (ids.length === 1) {
      const inside = await toggleInCollection(colId, ids[0]!)
      toast(inside ? `Agregado a «${c.name}»` : `Quitado de «${c.name}»`)
    } else {
      await updateCollection(colId, { itemIds: [...new Set([...c.itemIds, ...ids])] })
      toast(`${ids.length} componentes agregados a «${c.name}»`)
    }
  }

  return (
    <Dialog
      open={!!ids}
      onClose={close}
      title="Guardar en colección"
      description={single ? single.title : ids ? `${ids.length} componentes` : undefined}
      initialFocus="#tgh-new-col"
      footer={
        <Button variant="secondary" onClick={close}>
          Listo
        </Button>
      }
    >
      <div className="flex flex-col gap-1 px-3 pb-3">
        {single && (
          <button
            type="button"
            onClick={() => toggleFavorite(single.id)}
            aria-pressed={favorites.has(single.id)}
            className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Heart className={cn('size-4', favorites.has(single.id) && 'fill-current')} />
            </span>
            <span className="flex-1 font-medium">Favoritos</span>
            {favorites.has(single.id) && <Check className="size-4 text-primary" />}
          </button>
        )}
        {collections.map((c) => {
          const inside = ids?.every((i) => c.itemIds.includes(i)) ?? false
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => addAll(c.id)}
              aria-pressed={inside}
              className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">{c.name.slice(0, 1).toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{c.name}</span>
                <span className="block text-xs text-muted-foreground">{c.itemIds.length} componentes</span>
              </span>
              {inside && <Check className="size-4 text-primary" />}
            </button>
          )
        })}
        {!collections.length && (
          <p className="flex items-center gap-2 px-2.5 py-3 text-sm text-muted-foreground">
            <FolderPlus className="size-4" /> Aún no tienes colecciones. Crea la primera, por ejemplo «Proyecto X».
          </p>
        )}
        <form
          className="mt-2 flex gap-2 border-t px-1 pt-3"
          onSubmit={(e) => {
            e.preventDefault()
            void create()
          }}
        >
          <label htmlFor="tgh-new-col" className="sr-only">
            Nombre de la nueva colección
          </label>
          <input
            id="tgh-new-col"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nueva colección…"
            maxLength={60}
            className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button type="submit" variant="primary" size="sm" disabled={!name.trim()} className="h-9">
            <Plus /> Crear
          </Button>
        </form>
      </div>
    </Dialog>
  )
}
