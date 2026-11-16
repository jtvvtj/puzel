import { IconBell } from "@tabler/icons-react"

import { Button } from "@reg/hextaui/button/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@reg/hextaui/tooltip/tooltip"

export function TooltipWithArrow() {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button variant="outline" size="icon" aria-label="Notifications" />
        }
      >
        <IconBell />
      </TooltipTrigger>
      <TooltipContent arrow>Notifications</TooltipContent>
    </Tooltip>
  )
}
