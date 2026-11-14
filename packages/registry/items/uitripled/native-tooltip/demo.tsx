import { Button } from "@reg/shadcn/button/button";
import {
  NativeTooltip,
  NativeTooltipContent,
  NativeTooltipProvider,
  NativeTooltipTrigger,
} from "@reg/uitripled/native-tooltip/native-tooltip";

export default function NativeTooltipDemo() {
  return (
    <NativeTooltipProvider>
      <NativeTooltip>
        <NativeTooltipTrigger asChild>
          <Button variant="outline">Pasa el cursor</Button>
        </NativeTooltipTrigger>
        <NativeTooltipContent>Copiar enlace al portapapeles</NativeTooltipContent>
      </NativeTooltip>
    </NativeTooltipProvider>
  );
}
