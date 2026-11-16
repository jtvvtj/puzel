import { Button } from "@reg/8bitcn/button/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@reg/8bitcn/tooltip/tooltip";

export default function TooltipDemo() {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline">Pasa el cursor</Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Guardar partida</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
