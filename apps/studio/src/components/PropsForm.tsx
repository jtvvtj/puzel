import { useId } from 'react'
import type { PropField } from '@puzel/registry/schema'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { Selector } from '@/components/Selector'

const input =
  'h-8 w-full min-w-0 rounded-lg border bg-background px-2.5 text-[13px] shadow-xs outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25'

/** Formulario autogenerado desde item.props (playground del libro). */
export function PropsForm({ fields, value, onChange }: { fields: Record<string, PropField>; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void }) {
  const entries = Object.entries(fields)
  const base = useId()
  const t = useT()
  if (!entries.length)
    return <p className="text-[13px] text-pretty text-muted-foreground">{t('pantalla-resto-2.propsform.sin_props')}</p>
  const set = (k: string, v: unknown) => onChange({ ...value, [k]: v })
  return (
    <div className="flex flex-col gap-4">
      {entries.map(([k, f]) => {
        const label = f.label ?? k
        const v = value[k]
        const id = `${base}-${k}`
        const head = (
          <span className="flex items-baseline justify-between gap-2">
            <label htmlFor={id} className="text-xs font-medium">
              {label}
            </label>
            <code className="truncate font-mono text-[10px] text-muted-foreground">{k}</code>
          </span>
        )
        if (f.type === 'boolean')
          return (
            <div key={k} className="flex items-center justify-between gap-3">
              <span className="min-w-0">
                <label htmlFor={id} className="block text-xs font-medium">
                  {label}
                </label>
                <code className="font-mono text-[10px] text-muted-foreground">{k}</code>
              </span>
              <button
                id={id}
                type="button"
                role="switch"
                aria-checked={Boolean(v)}
                onClick={() => set(k, !v)}
                className={cn(
                  'relative h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none',
                  v ? 'bg-primary' : 'bg-input',
                )}
              >
                <span className={cn('absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-transform', Boolean(v) && 'translate-x-4')} />
              </button>
            </div>
          )
        return (
          <div key={k} className="flex flex-col gap-1.5">
            {head}
            {f.type === 'text' || f.type === 'slot' ? (
              <input
                id={id}
                className={input}
                value={typeof v === 'string' ? v : ''}
                placeholder={f.type === 'slot' ? t('pantalla-resto-2.propsform.slot_placeholder') : ''}
                onChange={(e) => set(k, e.target.value)}
              />
            ) : f.type === 'textarea' ? (
              <textarea id={id} className={cn(input, 'h-20 resize-y py-1.5')} value={String(v ?? '')} onChange={(e) => set(k, e.target.value)} />
            ) : f.type === 'number' ? (
              <div className="flex items-center gap-2">
                {f.min != null && f.max != null && (
                  <input
                    type="range"
                    aria-label={t('pantalla-resto-2.propsform.deslizador', { label })}
                    className="puzel-range min-w-0 flex-1"
                    min={f.min}
                    max={f.max}
                    step={f.step ?? (f.max - f.min > 20 ? 1 : 0.1)}
                    value={v == null ? f.min : Number(v)}
                    onChange={(e) => set(k, Number(e.target.value))}
                  />
                )}
                <input
                  id={id}
                  type="number"
                  className={cn(input, f.min != null && f.max != null ? 'w-20' : '')}
                  min={f.min}
                  max={f.max}
                  step={f.step ?? 'any'}
                  value={v == null ? '' : Number(v)}
                  onChange={(e) => set(k, e.target.value === '' ? undefined : Number(e.target.value))}
                />
              </div>
            ) : f.type === 'color' ? (
              <div className="flex gap-2">
                <input
                  type="color"
                  aria-label={t('pantalla-resto-2.propsform.selector', { label })}
                  className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border bg-background p-0.5"
                  value={typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : '#000000'}
                  onChange={(e) => set(k, e.target.value)}
                />
                <input id={id} className={cn(input, 'font-mono')} value={String(v ?? '')} placeholder="#ffffff, rgb(…), var(--…)" onChange={(e) => set(k, e.target.value)} />
              </div>
            ) : f.type === 'select' ? (
              <Selector
                id={id}
                etiqueta={label}
                estilo="campo"
                className="w-full"
                valor={String(v ?? '')}
                onCambio={(x) => set(k, x)}
                opciones={[
                  { valor: '', texto: '—' },
                  ...f.options.map((o) => (typeof o === 'string' ? { valor: o, texto: o } : { valor: String(o.value), texto: o.label })),
                ]}
              />
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
