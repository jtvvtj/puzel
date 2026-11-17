import { useState } from "react"
import { GripVertical } from "lucide-react"

import {
  Sortable,
  SortableItem,
  SortableItemHandle,
  SortableOverlay,
} from "@reg/reui/sortable/sortable"

interface Paso {
  id: string
  titulo: string
  detalle: string
}

const inicial: Paso[] = [
  { id: "p1", titulo: "Crear la cuenta", detalle: "Correo y contraseña" },
  { id: "p2", titulo: "Completar el perfil", detalle: "Nombre, foto y empresa" },
  { id: "p3", titulo: "Invitar al equipo", detalle: "Hasta 5 personas gratis" },
  { id: "p4", titulo: "Conectar el calendario", detalle: "Google u Outlook" },
  { id: "p5", titulo: "Publicar el primer proyecto", detalle: "Listo para compartir" },
]

function Fila({ paso, indice }: { paso: Paso; indice: number }) {
  return (
    <div className="flex items-center gap-3 rounded-md border bg-card px-3 py-2.5 text-sm shadow-xs">
      <SortableItemHandle className="text-muted-foreground">
        <GripVertical className="size-4" />
      </SortableItemHandle>
      <span className="grid size-6 place-items-center rounded-full bg-muted text-xs font-medium">
        {indice + 1}
      </span>
      <div className="flex-1">
        <p className="font-medium">{paso.titulo}</p>
        <p className="text-xs text-muted-foreground">{paso.detalle}</p>
      </div>
    </div>
  )
}

export default function SortableDemo() {
  const [pasos, setPasos] = useState(inicial)

  return (
    <div className="w-full max-w-sm">
      <p className="mb-3 text-sm text-muted-foreground">
        Arrastra los pasos para cambiar el orden.
      </p>
      <Sortable
        value={pasos}
        onValueChange={setPasos}
        getItemValue={(paso) => paso.id}
        className="flex flex-col gap-2"
      >
        {pasos.map((paso, indice) => (
          <SortableItem key={paso.id} value={paso.id}>
            <Fila paso={paso} indice={indice} />
          </SortableItem>
        ))}
        <SortableOverlay>
          {({ value }) => {
            const indice = pasos.findIndex((p) => p.id === value)
            return indice >= 0 ? <Fila paso={pasos[indice]} indice={indice} /> : null
          }}
        </SortableOverlay>
      </Sortable>
    </div>
  )
}
