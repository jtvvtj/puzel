import { TooltipProvider } from "@reg/shadcn/tooltip/tooltip";
import { WidgetDemo } from "@reg/wigggle-ui/sale-sm-01/sale-sm-01";

// el widget usa Tooltip de shadcn, que necesita un TooltipProvider ancestro
export default function Demo() {
  return (
    <TooltipProvider>
      <WidgetDemo />
    </TooltipProvider>
  );
}
