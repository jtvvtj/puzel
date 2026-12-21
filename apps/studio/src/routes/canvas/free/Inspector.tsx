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
import { Selector } from '@/components/Selector'
import { iconoSrc, opcionesLetra, ProbarEnTuApp } from './iconos-letras'
import { TRAZOS, type Trazo } from './model'
import { itemsById } from '@/lib/registry-full'
import { cn } from '@/lib/cn'
import { DEVICES, type FreeDevice, type FreeDoc, type FreeEl } from './model'
import { useT } from '@/lib/idioma'

type Props = {
  doc: FreeDoc
  sel: string[]
  /** cambia props de un elemento (con historial) */
  update: (id: string, patch: Partial<FreeEl> & { props?: Record<string, unknown> }) => void
  updateDoc: (patch: Partial<FreeDoc>) => void
  actions: { duplicate: () => void; remove: () => void; front: () => void; back: () => void; align: (a: AlignOp) => void; pickImage: (id: string) => void }
  /** pone una letra en los textos y botones elegidos (o en todos, si no hay nada elegido); '' = la de siempre */
  ponerLetra: (nombre: string) => void
}
/** La letra que comparten todos los textos y botones del diseño ('' si es la de siempre o hay varias). */
const letraComun = (doc: FreeDoc) => {
  const fs = new Set(doc.elements.filter((e) => e.type === 'text' || e.type === 'button').map((e) => String(e.props.font ?? '')))
  return fs.size === 1 ? [...fs][0]! : ''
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

/** El selector de letra (cada una en su propia letra) y, en el escritorio con app hecha, «Probarla en tu app». */
function Letra({ name, value, onChange }: { name: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <span aria-hidden className={label}>{name}</span>
      <Selector etiqueta={name} tamano="compacto" estilo="campo" className="h-8 w-full rounded-lg" anchoMenu={240} valor={value} onCambio={onChange} opciones={opcionesLetra()} />
      <ProbarEnTuApp />
    </div>
  )
}

export function Inspector({ doc, sel, update, updateDoc, actions, ponerLetra }: Props) {
  const tr = useT()
  const els = doc.elements.filter((e) => sel.includes(e.id))
  if (!els.length)
    return (
      <div className="flex flex-col gap-4 p-4">
        <h2 className="text-[15px] font-semibold">{tr('pantalla-lienzo.inspector.mesa_trabajo')}</h2>
        <Seg<FreeDevice> name={tr('pantalla-lienzo.comun.pantalla')} value={doc.device} options={(Object.keys(DEVICES) as FreeDevice[]).map((d) => [d, DEVICES[d].label])} onChange={(device) => updateDoc({ device })} />
        <Color name={tr('pantalla-lienzo.comun.fondo')} value={doc.background} onChange={(background) => updateDoc({ background })} />
        <Num name={tr('pantalla-lienzo.inspector.alto_px')} value={doc.height} min={200} max={40000} onChange={(height) => updateDoc({ height })} />
        {doc.elements.some((e) => e.type === 'text' || e.type === 'button') ? <Letra name={tr('pantalla-lienzo.inspector.letra_todo')} value={letraComun(doc)} onChange={ponerLetra} /> : <ProbarEnTuApp />}
        <div className="rounded-xl border bg-muted/40 p-3 text-[12px] leading-5 text-muted-foreground">
          <p className="font-medium text-foreground">{tr('pantalla-lienzo.inspector.como_se_uso')}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>{tr('pantalla-lienzo.inspector.uso1')}</li>
            <li>{tr('pantalla-lienzo.inspector.uso2')}</li>
            <li>{tr('pantalla-lienzo.inspector.uso3')}</li>
            <li>{tr('pantalla-lienzo.inspector.uso4')}</li>
            <li>{tr('pantalla-lienzo.inspector.uso5')}</li>
          </ul>
        </div>
      </div>
    )

  if (els.length > 1) {
    const a = actions.align
    return (
      <div className="flex flex-col gap-4 p-4">
        <h2 className="text-[15px] font-semibold">{tr('pantalla-lienzo.inspector.elementos', { n: els.length })}</h2>
        <div>
          <span className={label}>{tr('pantalla-lienzo.inspector.alinear')}</span>
          <div className="flex flex-wrap gap-1.5">
            <IconBtn label={tr('pantalla-lienzo.inspector.alinear_izquierda')} onClick={() => a('left')}>
              <AlignStartVertical />
            </IconBtn>
            <IconBtn label={tr('pantalla-lienzo.inspector.centrar_horizontal')} onClick={() => a('hcenter')}>
              <AlignCenterVertical />
            </IconBtn>
            <IconBtn label={tr('pantalla-lienzo.inspector.alinear_derecha')} onClick={() => a('right')}>
              <AlignEndVertical />
            </IconBtn>
            <IconBtn label={tr('pantalla-lienzo.inspector.alinear_arriba')} onClick={() => a('top')}>
              <AlignStartHorizontal />
            </IconBtn>
            <IconBtn label={tr('pantalla-lienzo.inspector.centrar_vertical')} onClick={() => a('vcenter')}>
              <AlignCenterHorizontal />
            </IconBtn>
            <IconBtn label={tr('pantalla-lienzo.inspector.alinear_abajo')} onClick={() => a('bottom')}>
              <AlignEndHorizontal />
            </IconBtn>
          </div>
        </div>
        <div>
          <span className={label}>{tr('pantalla-lienzo.inspector.repartir')}</span>
          <div className="flex gap-1.5">
            <IconBtn label={tr('pantalla-lienzo.inspector.repartir_horizontal')} onClick={() => a('hdist')}>
              <AlignHorizontalDistributeCenter />
            </IconBtn>
            <IconBtn label={tr('pantalla-lienzo.inspector.repartir_vertical')} onClick={() => a('vdist')}>
              <AlignVerticalDistributeCenter />
            </IconBtn>
          </div>
        </div>
        <div className="flex gap-1.5">
          <IconBtn label={tr('pantalla-lienzo.inspector.duplicar_ctrl')} onClick={actions.duplicate}>
            <Copy />
          </IconBtn>
          <IconBtn label={tr('pantalla-lienzo.inspector.eliminar_supr')} onClick={actions.remove} danger>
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
  const title = { text: tr('pantalla-lienzo.comun.texto'), image: typeof p.icono === 'string' ? tr('pantalla-lienzo.inspector.icono') : tr('pantalla-lienzo.comun.imagen'), shape: tr('pantalla-lienzo.inspector.forma'), button: tr('pantalla-lienzo.comun.boton'), component: item?.title ?? tr('pantalla-lienzo.inspector.componente') }[el.type]

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 truncate text-[15px] font-semibold">{title}</h2>
        <div className="flex gap-1">
          <IconBtn label={tr('pantalla-lienzo.inspector.traer_frente')} onClick={actions.front}>
            <BringToFront />
          </IconBtn>
          <IconBtn label={tr('pantalla-lienzo.inspector.enviar_atras')} onClick={actions.back}>
            <SendToBack />
          </IconBtn>
          <IconBtn label={tr('pantalla-lienzo.inspector.duplicar_ctrl')} onClick={actions.duplicate}>
            <Copy />
          </IconBtn>
          <IconBtn label={tr('pantalla-lienzo.inspector.eliminar_supr')} onClick={actions.remove} danger>
            <Trash2 />
          </IconBtn>
        </div>
      </div>

      {el.type === 'text' && (
        <>
          <Field name={tr('pantalla-lienzo.comun.texto')}>
            <textarea className={cn(input, 'h-24 py-1.5')} value={String(p.text ?? '')} onChange={(e) => setP('text', e.target.value)} />
          </Field>
          <Letra name={tr('pantalla-lienzo.comun.letra')} value={String(p.font ?? '')} onChange={ponerLetra} />
          <div className="grid grid-cols-2 gap-2">
            <Num name={tr('pantalla-lienzo.inspector.tamano_px')} value={Number(p.size)} min={8} max={200} onChange={(v) => setP('size', v)} />
            <div>
              <span aria-hidden className={label}>{tr('pantalla-lienzo.inspector.peso')}</span>
              <Selector
                etiqueta={tr('pantalla-lienzo.inspector.peso')}
                tamano="compacto"
                estilo="campo"
                className="h-8 w-full rounded-lg"
                valor={String(p.weight)}
                onCambio={(v) => setP('weight', v)}
                opciones={[
                  ['400', tr('pantalla-lienzo.inspector.normal')],
                  ['500', tr('pantalla-lienzo.inspector.peso_medio')],
                  ['600', tr('pantalla-lienzo.inspector.peso_semi')],
                  ['700', tr('pantalla-lienzo.inspector.peso_negrita')],
                  ['800', tr('pantalla-lienzo.inspector.peso_extra')],
                ].map(([v, l]) => ({ valor: v!, texto: l! }))}
              />
            </div>
          </div>
          <Color name={tr('pantalla-lienzo.comun.color')} value={String(p.color)} onChange={(v) => setP('color', v)} />
          <Seg name={tr('pantalla-lienzo.inspector.alineacion')} value={String(p.align) as 'left'} options={[['left', tr('pantalla-lienzo.inspector.izq')], ['center', tr('pantalla-lienzo.inspector.centro')], ['right', tr('pantalla-lienzo.inspector.der')]] as ['left', string][]} onChange={(v) => setP('align', v)} />
        </>
      )}

      {el.type === 'image' && typeof p.icono === 'string' && (
        <>
          <Color name={tr('pantalla-lienzo.comun.color')} value={String(p.iconoColor)} onChange={(v) => update(el.id, { props: { ...p, iconoColor: v, src: iconoSrc(String(p.icono), v, p.iconoTrazo as Trazo) || p.src } })} />
          <Seg<Trazo> name={tr('pantalla-lienzo.inspector.grosor_linea')} value={(p.iconoTrazo as Trazo) ?? 'normal'} options={(Object.keys(TRAZOS) as Trazo[]).map((t) => [t, { fina: tr('pantalla-lienzo.inspector.trazo_fina'), normal: tr('pantalla-lienzo.inspector.normal'), gruesa: tr('pantalla-lienzo.inspector.trazo_gruesa') }[t]])} onChange={(v) => update(el.id, { props: { ...p, iconoTrazo: v, src: iconoSrc(String(p.icono), String(p.iconoColor), v) || p.src } })} />
          <Field name={tr('pantalla-lienzo.inspector.texto_alternativo')}>
            <input className={input} value={String(p.alt ?? '')} onChange={(e) => setP('alt', e.target.value)} placeholder={tr('pantalla-lienzo.inspector.que_muestra_icono')} />
          </Field>
        </>
      )}

      {el.type === 'image' && typeof p.icono !== 'string' && (
        <>
          <button type="button" onClick={() => actions.pickImage(el.id)} className="flex h-9 items-center justify-center gap-2 rounded-md border bg-card text-[13px] font-medium hover:bg-accent">
            <ImagePlus className="size-4" /> {p.src ? tr('pantalla-lienzo.inspector.cambiar_imagen') : tr('pantalla-lienzo.comun.subir_imagen')}
          </button>
          <Field name="URL">
            <input className={input} value={String(p.src ?? '').startsWith('data:') ? tr('pantalla-lienzo.inspector.imagen_subida') : String(p.src ?? '')} onChange={(e) => setP('src', e.target.value)} placeholder="https://…" />
          </Field>
          <Field name={tr('pantalla-lienzo.inspector.texto_alternativo')}>
            <input className={input} value={String(p.alt ?? '')} onChange={(e) => setP('alt', e.target.value)} placeholder={tr('pantalla-lienzo.inspector.que_muestra_imagen')} />
          </Field>
          <Num name={tr('pantalla-lienzo.inspector.bordes_redondeados')} value={Number(p.radius)} max={999} onChange={(v) => setP('radius', v)} />
          <Seg name={tr('pantalla-lienzo.inspector.ajuste')} value={String(p.fit) as 'cover'} options={[['cover', tr('pantalla-lienzo.inspector.cubrir')], ['contain', tr('pantalla-lienzo.inspector.contener')]] as ['cover', string][]} onChange={(v) => setP('fit', v)} />
        </>
      )}

      {el.type === 'shape' && (
        <>
          <Color name={tr('pantalla-lienzo.inspector.relleno')} value={String(p.fill)} onChange={(v) => setP('fill', v)} />
          <Num name={tr('pantalla-lienzo.inspector.bordes_redondeados')} value={Number(p.radius)} max={999} onChange={(v) => setP('radius', v)} />
        </>
      )}

      {el.type === 'button' && (
        <>
          <Field name={tr('pantalla-lienzo.comun.texto')}>
            <input className={input} value={String(p.label ?? '')} onChange={(e) => setP('label', e.target.value)} />
          </Field>
          <Field name={tr('pantalla-lienzo.inspector.enlace')}>
            <input className={input} value={String(p.href ?? '')} onChange={(e) => setP('href', e.target.value)} placeholder={tr('pantalla-lienzo.inspector.enlace_placeholder')} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Color name={tr('pantalla-lienzo.comun.fondo')} value={String(p.background)} onChange={(v) => setP('background', v)} />
            <Color name={tr('pantalla-lienzo.comun.texto')} value={String(p.color)} onChange={(v) => setP('color', v)} />
          </div>
          <Letra name={tr('pantalla-lienzo.comun.letra')} value={String(p.font ?? '')} onChange={ponerLetra} />
          <div className="grid grid-cols-2 gap-2">
            <Num name={tr('pantalla-lienzo.inspector.tamano_px')} value={Number(p.size)} min={8} max={64} onChange={(v) => setP('size', v)} />
            <Num name={tr('pantalla-lienzo.inspector.bordes_px')} value={Number(p.radius)} max={999} onChange={(v) => setP('radius', v)} />
          </div>
        </>
      )}

      {el.type === 'component' && item && (
        <>
          <a href={`/book/${item.library}/${item.name}`} target="_blank" rel="noreferrer" className="text-[12px] font-medium text-enlace hover:underline">
            {tr('pantalla-lienzo.inspector.ver_libro')}
          </a>
          <PropsForm fields={item.props} value={{ ...(item.defaultProps ?? {}), ...(p.props as Record<string, unknown>) }} onChange={(v) => setP('props', Object.fromEntries(Object.entries(v).filter(([, x]) => ['string', 'number', 'boolean'].includes(typeof x))))} />
        </>
      )}

      <div className="grid grid-cols-2 gap-2 border-t pt-4">
        <Num name="X" value={el.x} min={-2000} max={8000} onChange={(x) => update(el.id, { x })} />
        <Num name="Y" value={el.y} min={-2000} max={40000} onChange={(y) => update(el.id, { y })} />
        <Num name={tr('pantalla-lienzo.comun.ancho')} value={el.w} min={8} max={8000} onChange={(w) => update(el.id, { w })} />
        {el.type !== 'text' && <Num name={tr('pantalla-lienzo.comun.alto')} value={el.h} min={8} max={40000} onChange={(h) => update(el.id, { h })} />}
      </div>
    </div>
  )
}
