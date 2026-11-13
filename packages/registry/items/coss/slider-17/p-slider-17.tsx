"use client";

import { Slider } from "@reg/coss/slider/slider";

export function Slider17() {
  return (
    <Slider
      getAriaLabel={() => "Value"}
      defaultValue={50}
      orientation="vertical"
    />
  );
}
