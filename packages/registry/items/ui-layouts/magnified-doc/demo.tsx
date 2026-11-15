import { FileText } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@reg/ui-layouts/magnified-doc/magnified-doc';

export default function Demo() {
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip defaultOpen>
        <TooltipTrigger asChild>
          <button className="flex items-center gap-2 rounded-lg border bg-background px-4 py-2 text-sm font-medium shadow-sm">
            <FileText className="size-4" />
            Informe-trimestral.pdf
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <p className="font-semibold">Informe trimestral Q3</p>
          <p className="mt-1 text-xs text-muted-foreground">12 páginas · actualizado hace 2 horas por Marta Gil</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
