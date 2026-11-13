"use client";

import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@reg/coss/meter/meter";

export function Meter3({
  label = "Valoración",
  value = 3,
  max = 5,
}: {
  label?: string;
  value?: number;
  max?: number;
}) {
  return (
    <Meter max={max} value={value}>
      <div className="flex items-center justify-between gap-2">
        <MeterLabel>{label}</MeterLabel>
        <MeterValue>{(_formatted, current) => `${current} / ${max}`}</MeterValue>
      </div>
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </Meter>
  );
}
