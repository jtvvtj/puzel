"use client";

import { useState } from "react";
import { Calendar } from "@reg/coss/calendar/calendar";

export function Calendar9() {
  const [date, setDate] = useState<Date | undefined>(new Date());

  return (
    <Calendar
      classNames={{
        day_button: "rounded-full",
      }}
      mode="single"
      onSelect={setDate}
      selected={date}
    />
  );
}
