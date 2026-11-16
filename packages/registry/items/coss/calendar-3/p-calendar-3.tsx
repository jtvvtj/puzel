"use client";

import type { DateRange } from "react-day-picker";
import * as React from "react";
import { Calendar } from "@reg/coss/calendar/calendar";

export function Calendar3() {
  const [range, setRange] = React.useState<DateRange | undefined>({
    from: new Date(),
    to: new Date(new Date().setDate(new Date().getDate() + 7)),
  });

  return <Calendar mode="range" onSelect={setRange} selected={range} />;
}
