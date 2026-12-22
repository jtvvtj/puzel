/**
 * Campo de Puck para elegir un ícono de Iconify: vista previa, nombre editable y buscador
 * (API pública de Iconify, solo sets con licencia permisiva).
 */
import { useEffect, useState } from 'react'
import { PERMISSIVE_ICON_SETS, parseIconName, safeIconName } from '@puzel/exporter'
import { useT } from '@/lib/idioma'
import { IconifyIcon, searchIcons, SUGGESTED_ICONS } from './iconify'

export function IconPickerField({ value, onChange, label, optional }: { value: unknown; onChange: (v: string) => void; label: string; optional?: boolean }) {
  const tr = useT()
  const current = typeof value === 'string' ? value : ''
  const [q, setQ] = useState('')
  const [results, setResults] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open || !q.trim()) {
      setResults(null)
      setError(null)
      return
    }
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      searchIcons(q, ctrl.signal)
        .then((r) => {
          setResults(r)
          setError(null)
        })
        .catch((e: unknown) => {
          if ((e as Error).name !== 'AbortError') setError(tr('pantalla-lienzo-2.icono.buscar_error'))
        })
    }, 300)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [q, open])

  const parsed = parseIconName(current)
  const valid = current === '' ? !!optional : safeIconName(current, '') !== ''
  const set = parsed ? PERMISSIVE_ICON_SETS[parsed.prefix] : undefined
  const list = results ?? SUGGESTED_ICONS

  return (
    <div className="flex flex-col gap-1.5 text-xs">
      <span className="font-medium">{label}</span>
      <div className="flex items-center gap-2">
        <span className="grid size-9 shrink-0 place-items-center rounded border bg-white">{valid && current ? <IconifyIcon icon={safeIconName(current)} width={20} /> : <span className="text-neutral-400">—</span>}</span>
        <input
          type="text"
          value={current}
          placeholder={optional ? tr('pantalla-lienzo-2.icono.vacio') : 'lucide:star'}
          onChange={(e) => onChange(e.target.value.trim())}
          spellCheck={false}
          className="h-9 min-w-0 flex-1 rounded border px-2 font-mono"
        />
        {optional && current && (
          <button type="button" onClick={() => onChange('')} className="h-9 rounded border px-2 hover:bg-neutral-100" title={tr('pantalla-lienzo-2.icono.quitar')}>
            ✕
          </button>
        )}
      </div>
      {!valid && <span className="text-amber-700">{tr('pantalla-lienzo-2.icono.formato')}</span>}
      {valid && set && <span className="text-neutral-500">{set.name} · {set.license}</span>}
      <button type="button" onClick={() => setOpen((o) => !o)} className="self-start text-[11px] font-medium text-blue-700 hover:underline">
        {open ? tr('pantalla-lienzo-2.icono.ocultar') : tr('pantalla-lienzo-2.icono.buscar')}
      </button>
      {open && (
        <div className="flex flex-col gap-2 rounded border bg-neutral-50 p-2">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('pantalla-lienzo-2.icono.buscar_placeholder')} className="h-8 rounded border bg-white px-2" autoFocus />
          {error && <span className="text-amber-700">{error}</span>}
          {results && results.length === 0 && <span className="text-neutral-500">{tr('pantalla-lienzo-2.icono.sin_resultados')}</span>}
          <div className="grid max-h-56 grid-cols-6 gap-1 overflow-y-auto">
            {list.map((name) => (
              <button
                key={name}
                type="button"
                title={name}
                aria-label={name}
                onClick={() => onChange(name)}
                className={`grid aspect-square place-items-center rounded border bg-white hover:border-neutral-900 ${name === current ? 'border-neutral-900 ring-1 ring-neutral-900' : ''}`}
              >
                <IconifyIcon icon={name} width={18} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
