import { useState } from "react"
import { GripVertical } from "lucide-react"

import {
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHandle,
  KanbanItem,
  KanbanItemHandle,
  KanbanOverlay,
} from "@reg/reui/kanban/kanban"

interface Tarea {
  id: string
  titulo: string
  prioridad: "Alta" | "Media" | "Baja"
}

const titulos: Record<string, string> = {
  pendiente: "Pendiente",
  progreso: "En progreso",
  hecho: "Hecho",
}

const inicial: Record<string, Tarea[]> = {
  pendiente: [
    { id: "t1", titulo: "Diseñar pantalla de inicio", prioridad: "Alta" },
    { id: "t2", titulo: "Redactar textos de bienvenida", prioridad: "Baja" },
    { id: "t3", titulo: "Revisar accesibilidad del formulario", prioridad: "Media" },
  ],
  progreso: [
    { id: "t4", titulo: "Integrar pasarela de pagos", prioridad: "Alta" },
    { id: "t5", titulo: "Migrar base de datos", prioridad: "Media" },
  ],
  hecho: [{ id: "t6", titulo: "Configurar dominio y SSL", prioridad: "Baja" }],
}

const colorPrioridad: Record<Tarea["prioridad"], string> = {
  Alta: "bg-red-500/15 text-red-600 dark:text-red-400",
  Media: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  Baja: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
}

function Tarjeta({ tarea }: { tarea: Tarea }) {
  return (
    <div className="rounded-md border bg-card p-3 text-sm shadow-xs">
      <div className="flex items-start gap-2">
        <KanbanItemHandle className="mt-0.5 text-muted-foreground">
          <GripVertical className="size-4" />
        </KanbanItemHandle>
        <div className="flex-1 space-y-2">
          <p className="font-medium leading-snug">{tarea.titulo}</p>
          <span
            className={`inline-block rounded px-1.5 py-0.5 text-xs ${colorPrioridad[tarea.prioridad]}`}
          >
            {tarea.prioridad}
          </span>
        </div>
      </div>
    </div>
  )
}

export default function KanbanDemo() {
  const [columnas, setColumnas] = useState(inicial)
  const todas = Object.values(columnas).flat()

  return (
    <div className="w-full p-4">
      <Kanban
        value={columnas}
        onValueChange={setColumnas}
        getItemValue={(tarea) => tarea.id}
      >
        <KanbanBoard className="grid-cols-1 sm:grid-cols-3">
          {Object.entries(columnas).map(([clave, tareas]) => (
            <KanbanColumn
              key={clave}
              value={clave}
              className="rounded-lg border bg-muted/40 p-3"
            >
              <KanbanColumnHandle className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold">{titulos[clave]}</span>
                <span className="rounded-full bg-background px-2 text-xs text-muted-foreground">
                  {tareas.length}
                </span>
              </KanbanColumnHandle>
              <KanbanColumnContent value={clave} className="min-h-16">
                {tareas.map((tarea) => (
                  <KanbanItem key={tarea.id} value={tarea.id}>
                    <Tarjeta tarea={tarea} />
                  </KanbanItem>
                ))}
              </KanbanColumnContent>
            </KanbanColumn>
          ))}
        </KanbanBoard>
        <KanbanOverlay>
          {({ value, variant }) => {
            if (variant === "column") {
              return (
                <div className="rounded-lg border bg-muted/60 p-3 text-sm font-semibold">
                  {titulos[String(value)]}
                </div>
              )
            }
            const tarea = todas.find((t) => t.id === value)
            return tarea ? <Tarjeta tarea={tarea} /> : null
          }}
        </KanbanOverlay>
      </Kanban>
    </div>
  )
}
