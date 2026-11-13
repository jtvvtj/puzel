import type { PropField } from '@tgh/registry/schema'

/** Formulario autogenerado desde item.props (playground del libro). */
export function PropsForm({ fields, value, onChange }: { fields: Record<string, PropField>; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void }) {
  const entries = Object.entries(fields).filter(([, f]) => f.type !== 'slot' || true)
  if (!entries.length) return <p className="text-sm text-muted-foreground">Este componente no expone props editables.</p>
  const set = (k: string, v: unknown) => onChange({ ...value, [k]: v })
  return (
    <div className="flex flex-col gap-3">
      {entries.map(([k, f]) => {
        const label = f.label ?? k
        const v = value[k]
        const cls = 'h-8 w-full rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring/40'
        return (
          <label key={k} className="flex flex-col gap-1">
            <span className="flex items-center justify-between text-xs font-medium">
              {label} <code className="text-[10px] font-normal text-muted-foreground">{k}</code>
            </span>
            {f.type === 'text' || f.type === 'slot' ? (
              <input className={cls} value={typeof v === 'string' ? v : ''} placeholder={f.type === 'slot' ? 'Texto de ejemplo (en el canvas: zona para soltar)' : ''} onChange={(e) => set(k, e.target.value)} />
            ) : f.type === 'textarea' ? (
              <textarea className={cls + ' h-20 py-1'} value={String(v ?? '')} onChange={(e) => set(k, e.target.value)} />
            ) : f.type === 'number' ? (
              <input type="number" className={cls} min={f.min} max={f.max} step={f.step ?? 'any'} value={v == null ? '' : Number(v)} onChange={(e) => set(k, e.target.value === '' ? undefined : Number(e.target.value))} />
            ) : f.type === 'boolean' ? (
              <input type="checkbox" className="size-4 accent-primary" checked={Boolean(v)} onChange={(e) => set(k, e.target.checked)} />
            ) : f.type === 'color' ? (
              <div className="flex gap-2">
                <input type="color" className="h-8 w-10 rounded border bg-background" value={typeof v === 'string' && v.startsWith('#') ? v : '#000000'} onChange={(e) => set(k, e.target.value)} />
                <input className={cls} value={String(v ?? '')} onChange={(e) => set(k, e.target.value)} />
              </div>
            ) : f.type === 'select' ? (
              <select className={cls} value={String(v ?? '')} onChange={(e) => set(k, e.target.value)}>
                <option value="">—</option>
                {f.options.map((o) => {
                  const ov = typeof o === 'string' ? o : String(o.value)
                  return <option key={ov} value={ov}>{typeof o === 'string' ? o : o.label}</option>
                })}
              </select>
            ) : null}
          </label>
        )
      })}
    </div>
  )
}
