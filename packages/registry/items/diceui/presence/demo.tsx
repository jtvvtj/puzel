import { useState } from 'react'
import { Presence } from '@reg/diceui/presence/presence'

export default function Demo() {
  const [open, setOpen] = useState(true)
  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="rounded-md border px-4 py-2 font-medium text-sm hover:bg-accent"
      >
        {open ? 'Ocultar aviso' : 'Mostrar aviso'}
      </button>
      <Presence present={open}>
        <div className="w-72 rounded-lg border bg-card p-4 text-sm shadow-sm">
          Presence monta y desmonta este aviso según el estado del botón.
        </div>
      </Presence>
    </div>
  )
}
