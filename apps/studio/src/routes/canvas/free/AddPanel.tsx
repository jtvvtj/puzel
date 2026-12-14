/**
 * Panel «Agregar» del canvas libre: textos, imagen, formas, botón y los componentes del libro (con miniatura y vista
 * en vivo al pasar el cursor). Clic = agregar al centro de la vista; arrastrar = soltar donde se quiera.
 */
import { useMemo, useState, type ReactNode } from 'react'
import { Circle, Heading1, ImagePlus, Link, MousePointerClick, Pilcrow, Search, Square, Type } from '@/components/icons'
import { items, librariesById } from '@/lib/registry-full'
import { cn } from '@/lib/cn'
import { BlockHoverPreview, BookBlockCard } from '../BlockPreview'
import { ITEM_MIME } from './Stage'

const webItems = items.filter((i) => i.runtime !== 'react-native')
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const searchText = new Map(webItems.map((i) => [i.id, norm(`${i.title} ${i.name} ${i.library} ${i.categories.join(' ')} ${i.tags?.join(' ') ?? ''}`)]))
const MAX = 60

export type AddKind = 'title' | 'subtitle' | 'body' | 'image' | 'image-url' | 'rect' | 'circle' | 'button'

function Tool({ icon, label, onClick, hint }: { icon: ReactNode; label: string; onClick: () => void; hint?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={hint}
      className="flex flex-col items-center justify-center gap-1.5 rounded-xl border bg-card px-2 py-3 text-[12px] font-medium shadow-xs transition hover:-translate-y-px hover:border-primary/50 hover:shadow-md"
    >
      <span className="text-muted-foreground [&_svg]:size-5">{icon}</span>
      {label}
    </button>
  )
}

export function AddPanel({ onAdd, onAddItem }: { onAdd: (k: AddKind) => void; onAddItem: (id: string) => void }) {
  const [q, setQ] = useState('')
  const terms = norm(q).split(/\s+/).filter(Boolean)
  const results = useMemo(() => {
    const list = terms.length ? webItems.filter((i) => terms.every((t) => searchText.get(i.id)!.includes(t))) : webItems.filter((i) => i.status === 'ok')
    return list.slice(0, MAX)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])
  return (
    <div className="flex flex-col gap-4 p-3 text-sm" data-tour="free-add">
      <BlockHoverPreview />
      <section>
        <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Agregar</h3>
        <div className="grid grid-cols-3 gap-2">
          <Tool icon={<Heading1 />} label="Título" onClick={() => onAdd('title')} />
          <Tool icon={<Type />} label="Subtítulo" onClick={() => onAdd('subtitle')} />
          <Tool icon={<Pilcrow />} label="Párrafo" onClick={() => onAdd('body')} />
          <Tool icon={<ImagePlus />} label="Imagen" onClick={() => onAdd('image')} hint="Sube una imagen (también puedes soltarla o pegarla con Ctrl+V)" />
          <Tool icon={<Link />} label="Desde URL" onClick={() => onAdd('image-url')} />
          <Tool icon={<MousePointerClick />} label="Botón" onClick={() => onAdd('button')} />
          <Tool icon={<Square />} label="Rectángulo" onClick={() => onAdd('rect')} />
          <Tool icon={<Circle />} label="Círculo" onClick={() => onAdd('circle')} />
        </div>
      </section>
      <section className={cn('flex min-h-0 flex-col')}>
        <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Del libro</h3>
        <label className="mb-2 flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
          <Search size={14} className="opacity-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar en ${webItems.length} componentes…`} className="w-full bg-transparent outline-none" aria-label="Buscar componentes del libro" />
        </label>
        <p className="mb-2 text-[11px] leading-4 text-muted-foreground">Clic para agregarlo o arrástralo a la mesa. Pasa el cursor para verlo en vivo.</p>
        <div className="flex flex-col gap-2">
          {results.length === 0 && <p className="text-xs text-muted-foreground">Sin resultados.</p>}
          {results.map((i) => (
            <div
              key={i.id}
              role="button"
              tabIndex={0}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(ITEM_MIME, i.id)
                e.dataTransfer.effectAllowed = 'copy'
              }}
              onClick={() => onAddItem(i.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onAddItem(i.id))}
              className="cursor-grab rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:cursor-grabbing"
            >
              <span className="sr-only">Agregar </span>
              <BookBlockCard item={i} libTitle={librariesById.get(i.library)?.title ?? i.library} />
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
