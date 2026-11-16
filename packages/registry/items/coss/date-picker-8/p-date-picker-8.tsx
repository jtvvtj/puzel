"use client";

import { format } from "date-fns";
import { useState } from "react";
import { Calendar } from "@reg/coss/calendar/calendar";
import {
  Popover,
  PopoverPopup,
  PopoverTrigger,
} from "@reg/coss/popover/popover";
import { SelectButton } from "@reg/coss/select/select";

export function DatePicker8() {
  const [date, setDate] = useState<Date | undefined>();

  return (
    <Popover>
      <PopoverTrigger
        render={<SelectButton data-placeholder={!date ? "" : undefined} />}
      >
        {date ? format(date, "PPP") : "Pick a date"}
      </PopoverTrigger>
      <PopoverPopup>
        <Calendar
          defaultMonth={date}
          mode="single"
          onSelect={setDate}
          selected={date}
        />
      </PopoverPopup>
    </Popover>
  );
}
