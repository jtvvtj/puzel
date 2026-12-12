/**
 * Panel derecho del canvas libre: propiedades del elemento elegido (texto, imagen, forma, botón o componente del
 * libro), su posición y tamaño, capas y, con varios elegidos, alinear y distribuir.
 */
import type { ReactNode } from 'react'
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  BringToFront,
  Copy,
  ImagePlus,
  SendToBack,
  Trash2,
} from '@/components/icons'
import { PropsForm } from '@/components/PropsForm'
import { itemsById } from '@/lib/registry-full'
import { cn } from '@/lib/cn'
import { DEVICES, type FreeDevice, type FreeDoc, type FreeEl } from './model'

type Props = {
  doc: FreeDoc
  sel: string[]
  /** cambia props de un elemento (con historial) */
  update: (id: string, patch: Partial<FreeEl> & { props?: Record<string, unknown> }) => void
  updateDoc: (patch: Partial<FreeDoc>) => void
  actions: { duplicate: () => void; remove: () => void; front: () => void; back: () => void; align: (a: AlignOp) => void; pickImage: (id: string) => void }
}

export type AlignOp = 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom' | 'hdist' | 'vdist'

const label = 'mb-1 block text-[12px] font-medium text-muted-foreground'
const input = 'h-8 w-full rounded-md border bg-background px-2 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25'

function Field({ name, children }: { name: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={label}>{name}</span>
      {children}
    </label>
  )
}

function Num({ name, value, onChange, min = 0, max = 4000 }: { name: string; value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <Field name={name}>
      <input type="number" className={input} value={Math.round(value)} min={min} max={max} onChange={(e) => e.target.value !== '' && onChange(Math.min(max, Math.max(min, Number(e.target.value))))} />
    </Field>
  )
}

function Color({ name, value, onChange }: { name: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field name={name}>
      <span className="flex items-center gap-2">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value)} className="h-8 w-10 cursor-pointer rounded-md border bg-background p-0.5" />
        <input className={input} value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
      </span>
    </Field>
  )
}

function Seg<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div>
      <span className={label}>{name}</span>
      <div className="flex overflow-hidden rounded-md border text-[12px]">
        {options.map(([v, l]) => (
          <button key={v} type="button" onClick={() => onChange(v)} className={cn('flex-1 py-1.5', value === v ? 'bg-primary text-primary-foreground' : 'hover:bg-accent')} aria-pressed={value === v}>
            {l}
          </button>
        ))}
      </div>
    </div>
  )
}

function IconBtn({ label: l, onClick, children, danger }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} title={l} aria-label={l} className={cn('grid size-8 place-items-center rounded-md border bg-card hover:bg-accent [&_svg]:size-4', danger && 'text-destructive hover:bg-destructive/10')}>
      {children}
    </button>
  )
}

export function Inspector({ doc, sel, update, updateDoc, actions }: Props) {
  const els = doc.elements.filter((e) => sel.includes(e.id))
  if (!els.length)
    return (
      <div className="flex flex-col gap-4 p-4">
        <h2 className="text-[15px] font-semibold">Mesa de trabajo</h2>
        <Seg<FreeDevice> name="Pantalla" value={doc.device} options={(Object.keys(DEVICES) as FreeDevice[]).map((d) => [d, DEVICES[d].label])} onChange={(device) => updateDoc({ device })} />
        <Color name="Fondo" value={doc.background} onChange={(background) => updateDoc({ background })} />
        <Num name="Alto (px)" value={doc.height} min={200} max={40000} onChange={(height) => updateDoc({ height })} />
        <div className="rounded-xl border bg-muted/40 p-3 text-[12px] leading-5 text-muted-foreground">
          <p className="font-medium text-foreground">Cómo se usa</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>Agrega cosas desde la izquierda o suelta imágenes aquí.</li>
            <li>Arrastra para mover; las guías rosadas te alinean.</li>
            <li>Doble clic en un texto para escribir.</li>
            <li>«Ordenar» empareja espacios y alineaciones.</li>
            <li>«Convertir en página» lo vuelve una página lista para exportar.</li>
          </ul>
        </div>
      </div>
    )

  if (els.length > 1) {
    const a = actions.align
    return (
      <div className="flex flex-col gap-4 p-4">
        <h2 className="text-[15px] font-semibold">{els.length} elementos</h2>
        <div>
          <span className={label}>Alinear</span>
          <div className="flex flex-wrap gap-1.5">
            <IconBtn label="Alinear a la izquierda" onClick={() => a('left')}>
              <AlignStartVertical />
            </IconBtn>
            <IconBtn label="Centrar horizontalmente" onClick={() => a('hcenter')}>
              <AlignCenterVertical />
            </IconBtn>
            <IconBtn label="Alinear a la derecha" onClick={() => a('right')}>
              <AlignEndVertical />
            </IconBtn>
            <IconBtn label="Alinear arriba" onClick={() => a('top')}>
              <AlignStartHorizontal />
            </IconBtn>
            <IconBtn label="Centrar verticalmente" onClick={() => a('vcenter')}>
              <AlignCenterHorizontal />
            </IconBtn>
            <IconBtn label="Alinear abajo" onClick={() => a('bottom')}>
              <AlignEndHorizontal />
            </IconBtn>
          </div>
        </div>
        <div>
          <span className={label}>Repartir el espacio</span>
          <div className="flex gap-1.5">
            <IconBtn label="Repartir en horizontal" onClick={() => a('hdist')}>
              <AlignHorizontalDistributeCenter />
            </IconBtn>
            <IconBtn label="Repartir en vertical" onClick={() => a('vdist')}>
              <AlignVerticalDistributeCenter />
            </IconBtn>
          </div>
        </div>
        <div className="flex gap-1.5">
          <IconBtn label="Duplicar (Ctrl+D)" onClick={actions.duplicate}>
            <Copy />
          </IconBtn>
          <IconBtn label="Eliminar (Supr)" onClick={actions.remove} danger>
            <Trash2 />
          </IconBtn>
        </div>
      </div>
    )
  }

  const el = els[0]!
  const p = el.props
  const setP = (k: string, v: unknown) => update(el.id, { props: { ...p, [k]: v } })
  const item = el.type === 'component' ? itemsById.get(String(p.item)) : undefined
  const title = { text: 'Texto', image: 'Imagen', shape: 'Forma', button: 'Botón', component: item?.title ?? 'Componente' }[el.type]

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 truncate text-[15px] font-semibold">{title}</h2>
        <div className="flex gap-1">
          <IconBtn label="Traer al frente" onClick={actions.front}>
            <BringToFront />
          </IconBtn>
          <IconBtn label="Enviar atrás" onClick={actions.back}>
            <SendToBack />
          </IconBtn>
          <IconBtn label="Duplicar (Ctrl+D)" onClick={actions.duplicate}>
            <Copy />
          </IconBtn>
          <IconBtn label="Eliminar (Supr)" onClick={actions.remove} danger>
            <Trash2 />
          </IconBtn>
        </div>
      </div>

      {el.type === 'text' && (
        <>
          <Field name="Texto">
            <textarea className={cn(input, 'h-24 py-1.5')} value={String(p.text ?? '')} onChange={(e) => setP('text', e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Num name="Tamaño (px)" value={Number(p.size)} min={8} max={200} onChange={(v) => setP('size', v)} />
            <Field name="Peso">
              <select className={input} value={String(p.weight)} onChange={(e) => setP('weight', e.target.value)}>
                {[
                  ['400', 'Normal'],
                  ['500', 'Medio'],
                  ['600', 'Semi'],
                  ['700', 'Negrita'],
                  ['800', 'Extra'],
                ].map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Color name="Color" value={String(p.color)} onChange={(v) => setP('color', v)} />
          <Seg name="Alineación" value={String(p.align) as 'left'} options={[['left', 'Izq.'], ['center', 'Centro'], ['right', 'Der.']] as ['left', string][]} onChange={(v) => setP('align', v)} />
        </>
      )}

      {el.type === 'image' && (
        <>
          <button type="button" onClick={() => actions.pickImage(el.id)} className="flex h-9 items-center justify-center gap-2 rounded-md border bg-card text-[13px] font-medium hover:bg-accent">
            <ImagePlus className="size-4" /> {p.src ? 'Cambiar imagen' : 'Subir imagen'}
          </button>
          <Field name="URL">
            <input className={input} value={String(p.src ?? '').startsWith('data:') ? '(imagen subida)' : String(p.src ?? '')} onChange={(e) => setP('src', e.target.value)} placeholder="https://…" />
          </Field>
          <Field name="Texto alternativo">
            <input className={input} value={String(p.alt ?? '')} onChange={(e) => setP('alt', e.target.value)} placeholder="Qué muestra la imagen" />
          </Field>
          <Num name="Bordes redondeados (px)" value={Number(p.radius)} max={999} onChange={(v) => setP('radius', v)} />
          <Seg name="Ajuste" value={String(p.fit) as 'cover'} options={[['cover', 'Cubrir'], ['contain', 'Contener']] as ['cover', string][]} onChange={(v) => setP('fit', v)} />
        </>
      )}

      {el.type === 'shape' && (
        <>
          <Color name="Relleno" value={String(p.fill)} onChange={(v) => setP('fill', v)} />
          <Num name="Bordes redondeados (px)" value={Number(p.radius)} max={999} onChange={(v) => setP('radius', v)} />
        </>
      )}

      {el.type === 'button' && (
        <>
          <Field name="Texto">
            <input className={input} value={String(p.label ?? '')} onChange={(e) => setP('label', e.target.value)} />
          </Field>
          <Field name="Enlace">
            <input className={input} value={String(p.href ?? '')} onChange={(e) => setP('href', e.target.value)} placeholder="#contacto o https://…" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Color name="Fondo" value={String(p.background)} onChange={(v) => setP('background', v)} />
            <Color name="Texto" value={String(p.color)} onChange={(v) => setP('color', v)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Num name="Letra (px)" value={Number(p.size)} min={8} max={64} onChange={(v) => setP('size', v)} />
            <Num name="Bordes (px)" value={Number(p.radius)} max={999} onChange={(v) => setP('radius', v)} />
          </div>
        </>
      )}

      {el.type === 'component' && item && (
        <>
          <a href={`/book/${item.library}/${item.name}`} target="_blank" rel="noreferrer" className="text-[12px] font-medium text-primary hover:underline">
            Ver en el libro ↗
          </a>
          <PropsForm fields={item.props} value={{ ...(item.defaultProps ?? {}), ...(p.props as Record<string, unknown>) }} onChange={(v) => setP('props', Object.fromEntries(Object.entries(v).filter(([, x]) => ['string', 'number', 'boolean'].includes(typeof x))))} />
        </>
      )}

      <div className="grid grid-cols-2 gap-2 border-t pt-4">
        <Num name="X" value={el.x} min={-2000} max={8000} onChange={(x) => update(el.id, { x })} />
        <Num name="Y" value={el.y} min={-2000} max={40000} onChange={(y) => update(el.id, { y })} />
        <Num name="Ancho" value={el.w} min={8} max={8000} onChange={(w) => update(el.id, { w })} />
        {el.type !== 'text' && <Num name="Alto" value={el.h} min={8} max={40000} onChange={(h) => update(el.id, { h })} />}
      </div>
    </div>
  )
}
