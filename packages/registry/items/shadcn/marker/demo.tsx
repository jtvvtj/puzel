import { Check, UserPlus } from "lucide-react"

import { Marker, MarkerContent, MarkerIcon } from "@reg/shadcn/marker/marker"

export default function MarkerDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <Marker variant="separator">
        <MarkerContent>Hoy</MarkerContent>
      </Marker>
      <Marker>
        <MarkerIcon>
          <UserPlus />
        </MarkerIcon>
        <MarkerContent>
          Camila se unió a la conversación
        </MarkerContent>
      </Marker>
      <Marker>
        <MarkerIcon>
          <Check />
        </MarkerIcon>
        <MarkerContent>
          Tarea marcada como completada · <a href="#">ver detalle</a>
        </MarkerContent>
      </Marker>
      <Marker variant="border">
        <MarkerContent>Mensajes anteriores</MarkerContent>
      </Marker>
    </div>
  )
}
