/**
 * Cabeceras contextuales de /book:
 * - LibraryHeader: con ?lib=<una> muestra la ficha de la librería y su LICENSE original.
 * - CollectionHeader: favoritos o una colección (renombrar, agregar al canvas, exportar, eliminar).
 */
import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ChevronDown, Copy, Download, ExternalLink, FileText, GitBranch, Heart, LayoutTemplate, MoreHorizontal, Pencil, Scale, Trash2 } from '@/components/icons'
import type { LibraryInfo, ManifestIndexEntry as ManifestEntry } from '@puzel/registry/schema'
import { canvasAddParam, clearFavorites, deleteCollection, downloadText, serializeList, slugify, updateCollection, type ExportFormat, type ItemCollection } from '@/lib/collections'
import { LicenseBadge, LICENSE_INFO } from '@/components/LicenseBadge'
import { Button, Dialog, MenuItem, Popover, btn, toast } from '@/components/ui'
import { hasLicenseText, loadLicenseText } from '@/components/book/licenses'
import { libTitle } from '@/components/book/catalog'
import { getItem } from '@/lib/registry-detail'
import { librariesById } from '@/lib/registry-index'
import { cn } from '@/lib/cn'
import { useT, locale } from '@/lib/idioma'

export function LibraryHeader({ lib, count }: { lib: LibraryInfo; count: number }) {
  const tr = useT()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    setOpen(false)
    setText(null)
  }, [lib.library])
  useEffect(() => {
    if (open && text == null) void loadLicenseText(lib.library).then((t) => setText(t ?? ''))
  }, [open, text, lib.library])
  const info = LICENSE_INFO[lib.licenseKind]
  return (
    <section aria-labelledby="lib-title" className="mx-4 mt-4 overflow-hidden rounded-2xl border bg-card shadow-xs md:mx-6">
      <div className="flex flex-wrap items-start gap-4 p-5">
        <div className="grid size-12 shrink-0 place-items-center rounded-xl border bg-muted font-serif text-xl font-semibold">{lib.title.slice(0, 1)}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="lib-title" className="font-serif text-2xl font-semibold tracking-tight">
              {lib.title}
            </h2>
            <LicenseBadge kind={lib.licenseKind} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {tr('piezas.comun.pieza_cuantas', { n: count })} · {tr('piezas.comun.licencia')} <b className="font-medium text-foreground">{lib.license}</b> — {info.title.toLowerCase()}.
          </p>
          {lib.notes && <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">{lib.notes}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={lib.url} target="_blank" rel="noreferrer" className={btn({ size: 'sm' })}>
            <ExternalLink /> {tr('piezas.detalle.sitio')}
          </a>
          {lib.repo && (
            <a href={lib.repo} target="_blank" rel="noreferrer" className={btn({ size: 'sm' })}>
              <GitBranch /> {tr('piezas.detalle.repositorio')}
            </a>
          )}
        </div>
      </div>
      {hasLicenseText(lib.library) && (
        <div className="border-t">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="flex w-full items-center gap-2 px-5 py-2.5 text-left text-[13px] font-medium hover:bg-accent/60 focus-visible:bg-accent focus-visible:outline-none"
          >
            <Scale className="size-4 text-muted-foreground" /> {tr('piezas.detalle.texto_licencia')}
            <ChevronDown className={cn('ml-auto size-4 text-muted-foreground transition-transform', open && 'rotate-180')} />
          </button>
          {open && (
            <pre className="max-h-80 overflow-auto border-t bg-muted/30 px-5 py-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">
              {text ?? tr('piezas.comun.cargando')}
            </pre>
          )}
        </div>
      )}
    </section>
  )
}

type ListHeaderProps = {
  kind: 'favorites' | 'collection'
  collection?: ItemCollection
  items: ManifestEntry[]
}

export function CollectionHeader({ kind, collection, items }: ListHeaderProps) {
  const tr = useT()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(collection?.name ?? '')
  const [confirm, setConfirm] = useState(false)
  useEffect(() => setName(collection?.name ?? ''), [collection?.name])
  const title = kind === 'favorites' ? tr('piezas.comun.favoritos') : (collection?.name ?? tr('piezas.comun.coleccion'))
  const ids = items.map((i) => i.id)

  const exportAs = async (format: ExportFormat) => {
    // la URL de cada componente está en el detalle de su librería (el índice del libro no la trae)
    // (copiar ids no la necesita y no debe esperar: el portapapeles exige el gesto del usuario reciente)
    const full = format === 'ids' ? [] : await Promise.all(items.map((i) => getItem(i.id).catch(() => null)))
    const list = items.map((i, k) => ({ id: i.id, title: i.title, library: libTitle(i.library), license: i.source.license, url: full[k]?.source.url ?? librariesById.get(i.library)?.url ?? '' }))
    const text = serializeList(title, list, format)
    if (format === 'ids') {
      void navigator.clipboard.writeText(text).then(() => toast(tr('piezas.detalle.ids_copiados')))
      return
    }
    const ext = format === 'json' ? 'json' : 'md'
    downloadText(`${slugify(title)}.${ext}`, text, format === 'json' ? 'application/json' : 'text/markdown')
    toast(tr('piezas.detalle.exportado', { archivo: `${slugify(title)}.${ext}` }))
  }

  const save = () => {
    setEditing(false)
    if (collection && name.trim() && name.trim() !== collection.name) void updateCollection(collection.id, { name: name.trim() })
    else setName(collection?.name ?? '')
  }

  return (
    <section aria-labelledby="col-title" className="mx-4 mt-4 flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4 shadow-xs md:mx-6 md:p-5">
      <div className={cn('grid size-11 shrink-0 place-items-center rounded-xl', kind === 'favorites' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-primary/10 font-serif text-lg font-semibold text-enlace')}>
        {kind === 'favorites' ? <Heart className="size-5 fill-current" /> : title.slice(0, 1).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        {editing && collection ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <input
              autoFocus
              aria-label={tr('piezas.comun.nombre_coleccion')}
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              onBlur={save}
              onKeyDown={(e) => e.key === 'Escape' && (setName(collection.name), setEditing(false))}
              className="h-9 w-full max-w-sm rounded-lg border bg-background px-2.5 font-serif text-xl font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </form>
        ) : (
          <h2 id="col-title" className="flex items-center gap-2 truncate font-serif text-2xl font-semibold tracking-tight">
            <span className="truncate">{title}</span>
            {collection && (
              <button type="button" onClick={() => setEditing(true)} aria-label={tr('piezas.detalle.renombrar_coleccion')} className={btn({ variant: 'ghost', size: 'icon-sm' })}>
                <Pencil />
              </button>
            )}
          </h2>
        )}
        <p className="text-sm text-muted-foreground">
          {tr('piezas.comun.pieza_cuantas', { n: items.length })}
          {collection && <> · {tr('piezas.detalle.actualizada')} {new Date(collection.updatedAt).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })}</>}
          <span className="hidden sm:inline"> · {tr('piezas.detalle.guardado_navegador')}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          disabled={!ids.length}
          onClick={() => navigate({ to: '/canvas', search: { add: canvasAddParam(ids) } })}
          title={tr('piezas.detalle.abre_canvas')}
        >
          <LayoutTemplate /> {tr('piezas.detalle.agregar_canvas', { lista: (kind === 'favorites' ? tr('piezas.comun.favoritos') : tr('piezas.comun.coleccion')).toLowerCase() })}
        </Button>
        <Popover
          label={tr('piezas.detalle.exportar')}
          trigger={({ toggle, props }) => (
            <Button {...props} onClick={toggle} disabled={!ids.length}>
              <Download /> {tr('piezas.detalle.exportar')}
            </Button>
          )}
        >
          {(close) => (
            <>
              <MenuItem icon={<FileText />} onClick={() => (close(), exportAs('markdown'))} hint=".md">
                {tr('piezas.detalle.lista_markdown')}
              </MenuItem>
              <MenuItem icon={<Download />} onClick={() => (close(), exportAs('json'))} hint=".json">
                {tr('piezas.detalle.json_metadatos')}
              </MenuItem>
              <MenuItem icon={<Copy />} onClick={() => (close(), exportAs('ids'))}>
                {tr('piezas.detalle.copiar_ids')}
              </MenuItem>
            </>
          )}
        </Popover>
        <Popover
          label={tr('piezas.detalle.mas_acciones')}
          trigger={({ toggle, props }) => (
            <Button {...props} onClick={toggle} size="icon" aria-label={tr('piezas.detalle.mas_acciones')}>
              <MoreHorizontal />
            </Button>
          )}
        >
          {(close) => (
            <MenuItem icon={<Trash2 />} danger onClick={() => (close(), setConfirm(true))}>
              {kind === 'favorites' ? tr('piezas.detalle.vaciar_favoritos') : tr('piezas.detalle.eliminar_coleccion')}
            </MenuItem>
          )}
        </Popover>
      </div>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={kind === 'favorites' ? tr('piezas.detalle.vaciar_favoritos_pregunta') : tr('piezas.detalle.eliminar_pregunta', { nombre: title })}
        description={tr('piezas.detalle.eliminar_descripcion')}
        footer={
          <>
            <Button onClick={() => setConfirm(false)}>{tr('piezas.comun.cancelar')}</Button>
            <Button
              variant="danger"
              onClick={async () => {
                setConfirm(false)
                if (kind === 'favorites') await clearFavorites()
                else if (collection) {
                  await deleteCollection(collection.id)
                  toast(tr('piezas.detalle.coleccion_eliminada', { nombre: title }))
                }
              }}
            >
              <Trash2 /> {kind === 'favorites' ? tr('piezas.detalle.vaciar') : tr('piezas.detalle.eliminar')}
            </Button>
          </>
        }
      >
        <div />
      </Dialog>
    </section>
  )
}
