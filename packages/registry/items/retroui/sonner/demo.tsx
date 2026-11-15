import { useEffect } from "react"
import { toast } from "sonner"
import { Toaster } from "@reg/retroui/sonner/sonner"
import { Button } from "@reg/retroui/button/button"

export default function SonnerDemo() {
  useEffect(() => {
    const t = setTimeout(() => toast("Partida guardada", { description: "Nivel 3 · 12:45", duration: Infinity }), 50)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="flex gap-3">
      <Button onClick={() => toast.success("¡Logro desbloqueado!")}>Mostrar aviso</Button>
      <Toaster position="bottom-right" />
    </div>
  )
}
