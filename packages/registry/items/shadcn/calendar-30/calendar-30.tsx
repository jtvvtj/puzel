"use client"

import * as React from "react"
import { ChevronDownIcon } from "lucide-react"
import { type DateRange } from "react-day-picker"

import { Button } from "@reg/shadcn/button/button"
import { Calendar } from "@reg/shadcn/calendar/calendar"
import { Label } from "@reg/shadcn/label/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@reg/shadcn/popover/popover"

export function Calendar30() {
  const [range, setRange] = React.useState<DateRange | undefined>({
    from: new Date(2025, 5, 4),
    to: new Date(2025, 5, 10),
  })

  return (
    <div className="flex flex-col gap-3">
      <Label htmlFor="dates" className="px-1">
        Select your stay
      </Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            id="dates"
            className="w-56 justify-between font-normal"
          >
            {range?.from && range?.to
              ? formatDateRange(range.from, range.to, {
                  includeTime: false,
                })
              : "Select date"}
            <ChevronDownIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
          <Calendar
            mode="range"
            selected={range}
            captionLayout="dropdown"
            onSelect={(range) => {
              setRange(range)
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

export default Calendar30

function formatDateRange(from: Date, to: Date, opts: { includeTime?: boolean } = {}) {
  const day = new Intl.DateTimeFormat("es", { day: "numeric", month: "short" })
  const time = new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" })
  const sameDay = from.toDateString() === to.toDateString()
  const withTime = opts.includeTime ?? true
  if (sameDay) return withTime ? `${day.format(from)}, ${time.format(from)} – ${time.format(to)}` : day.format(from)
  return `${day.format(from)} – ${day.format(to)}`
}
