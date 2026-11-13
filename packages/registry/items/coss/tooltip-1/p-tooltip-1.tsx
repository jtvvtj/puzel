import { Button } from "@reg/coss/button/button";
import {
  Tooltip,
  TooltipPopup,
  TooltipTrigger,
} from "@reg/coss/tooltip/tooltip";

export function Tooltip1() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>
        Hover me
      </TooltipTrigger>
      <TooltipPopup>Helpful hint</TooltipPopup>
    </Tooltip>
  );
}
