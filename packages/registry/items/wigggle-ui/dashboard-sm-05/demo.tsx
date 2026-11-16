import { TooltipProvider } from "@reg/shadcn/tooltip/tooltip";
import { WidgetDemo } from "@reg/wigggle-ui/dashboard-sm-05/dashboard-sm-05";

// el widget usa Tooltip de shadcn, que necesita un TooltipProvider ancestro
export default function Demo() {
  return (
    <TooltipProvider>
      <WidgetDemo />
    </TooltipProvider>
  );
}
