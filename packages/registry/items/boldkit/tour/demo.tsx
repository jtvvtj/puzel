import { useState } from 'react'
import { Tour, type TourStep } from '@reg/boldkit/tour/tour'
import { Button } from '@reg/boldkit/button/button'

const steps: TourStep[] = [
  { target: '#tour-buscar', title: 'Busca lo que necesites', description: 'Encuentra proyectos, tareas y personas desde aquí.', placement: 'bottom' },
  { target: '#tour-nuevo', title: 'Crea un proyecto', description: 'Empieza un proyecto nuevo en segundos.', placement: 'bottom' },
  { target: '#tour-perfil', title: 'Tu perfil', description: 'Configura tu cuenta y tus notificaciones.', placement: 'left' },
]

export default function Demo() {
  const [open, setOpen] = useState(true)
  return (
    <div className="w-[520px] max-w-full border-3 border-foreground bg-background p-4 shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
      <div className="flex items-center gap-3">
        <input id="tour-buscar" placeholder="Buscar…" className="h-10 flex-1 border-3 border-foreground bg-background px-3 text-sm" />
        <Button id="tour-nuevo">Nuevo</Button>
        <div id="tour-perfil" className="grid h-10 w-10 place-items-center border-3 border-foreground bg-accent font-black">LP</div>
      </div>
      <div className="mt-6 flex justify-center">
        <Button variant="outline" onClick={() => setOpen(true)}>Repetir recorrido</Button>
      </div>
      <Tour steps={steps} open={open} onOpenChange={setOpen} />
    </div>
  )
}
