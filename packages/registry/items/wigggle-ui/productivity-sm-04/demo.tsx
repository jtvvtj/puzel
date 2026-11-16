import { TooltipProvider } from "@reg/shadcn/tooltip/tooltip";
import { WidgetDemo } from "@reg/wigggle-ui/productivity-sm-04/productivity-sm-04";

// el widget usa Tooltip de shadcn, que necesita un TooltipProvider ancestro
export default function Demo() {
  return (
    <TooltipProvider>
      <WidgetDemo />
    </TooltipProvider>
  );
}
