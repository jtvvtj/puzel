import { useRef, useState } from "react"
import { useFilterRowDrag, type FilterDropDetails } from "@reg/reui/filters-dnd/filters-dnd"

type Regla = { id: string; campo: string; operador: string; valor: string }

const iniciales: Regla[] = [
  { id: "r1", campo: "Estado", operador: "es", valor: "Activo" },
  { id: "r2", campo: "País", operador: "es uno de", valor: "México, Chile" },
  { id: "r3", campo: "Plan", operador: "no es", valor: "Gratis" },
  { id: "r4", campo: "Registrado", operador: "después de", valor: "01/03/2026" },
]

export default function FiltersDndDemo() {
  const [reglas, setReglas] = useState(iniciales)
  const panel = useRef<HTMLDivElement>(null)

  const onDrop = (nodeId: string, { index, copy }: FilterDropDetails) => {
    setReglas((prev) => {
      const from = prev.findIndex((r) => r.id === nodeId)
      if (from < 0) return prev
      const next = [...prev]
      const regla = next[from]!
      if (copy) {
        next.splice(index, 0, { ...regla, id: `${regla.id}-${Date.now()}` })
        return next
      }
      next.splice(from, 1)
      next.splice(from < index ? index - 1 : index, 0, regla)
      return next
    })
  }

  const dragProps = useFilterRowDrag({ root: () => panel.current, onDrop })

  return (
    <div ref={panel} className="bg-card w-full max-w-lg rounded-xl border p-4 shadow-sm">
      <p className="mb-1 text-sm font-medium">Condiciones del filtro</p>
      <p className="text-muted-foreground mb-3 text-xs">
        Arrastra desde el asa para reordenar. Mantén Alt al soltar para duplicar.
      </p>
      <div className="flex flex-col gap-1.5">
        {reglas.map((r, i) => (
          <div
            key={r.id}
            data-slot="filter-row"
            data-node-id={r.id}
            data-parent-id="root"
            data-index={i}
            className="bg-background relative flex items-center gap-2 rounded-md border px-2 py-1.5 text-sm data-dragging:opacity-40 data-[drop-edge=after]:shadow-[0_2px_0_0_var(--color-primary)] data-[drop-edge=before]:shadow-[0_-2px_0_0_var(--color-primary)]"
          >
            <button
              type="button"
              aria-label="Arrastrar condición"
              className="text-muted-foreground hover:text-foreground cursor-grab touch-none px-1 select-none active:cursor-grabbing"
              {...dragProps(r.id)}
            >
              ⋮⋮
            </button>
            <span className="text-muted-foreground w-8 text-xs">{i === 0 ? "Donde" : "y"}</span>
            <span className="rounded bg-muted px-2 py-0.5 font-medium">{r.campo}</span>
            <span className="text-muted-foreground">{r.operador}</span>
            <span className="truncate rounded bg-muted px-2 py-0.5">{r.valor}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
