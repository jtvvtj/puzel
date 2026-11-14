import * as React from "react"

import { SafeAreaOverlay } from "@reg/hextaui/safe-area/safe-area"

const OPCIONES = ["Duplicar", "Mover a carpeta", "Compartir enlace", "Archivar"]

export default function SafeAreaDemo() {
  const referenceRef = React.useRef<HTMLButtonElement>(null)
  const floatingRef = React.useRef<HTMLDivElement>(null)

  const getElements = React.useCallback(() => {
    const reference = referenceRef.current
    const floating = floatingRef.current
    return reference && floating ? { reference, floating } : null
  }, [])

  return (
    <div className="flex flex-col items-center gap-6 p-8">
      <p className="max-w-sm text-center text-sm text-muted-foreground">
        Mueve el cursor desde el botón hacia el submenú: el triángulo verde es la
        zona segura que mantiene el menú abierto.
      </p>
      <div className="flex items-start gap-10">
        <button
          ref={referenceRef}
          type="button"
          className="rounded-lg border bg-card px-4 py-2 text-sm font-medium shadow-sm"
        >
          Más acciones ▸
        </button>
        <div
          ref={floatingRef}
          className="mt-6 w-48 rounded-lg border bg-popover p-1 text-sm shadow-md"
        >
          {OPCIONES.map((op) => (
            <div key={op} className="rounded-md px-3 py-1.5 hover:bg-accent">
              {op}
            </div>
          ))}
        </div>
      </div>
      <SafeAreaOverlay getElements={getElements} />
    </div>
  )
}
