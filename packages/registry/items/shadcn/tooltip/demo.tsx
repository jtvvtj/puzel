import { Button } from "@reg/shadcn/button/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@reg/shadcn/tooltip/tooltip"

export default function TooltipDemo() {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline">Pasa el cursor</Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Agregar a la biblioteca</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
