import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@reg/boldkit/tooltip/tooltip'
import { Button } from '@reg/boldkit/button/button'

export default function Demo() {
  return (
    <TooltipProvider delayDuration={100}>
      <div className="flex gap-4">
        <Tooltip defaultOpen>
          <TooltipTrigger asChild>
            <Button>Guardar</Button>
          </TooltipTrigger>
          <TooltipContent>Guarda los cambios (Ctrl+S)</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline">Compartir</Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Copia el enlace al portapapeles</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  )
}
