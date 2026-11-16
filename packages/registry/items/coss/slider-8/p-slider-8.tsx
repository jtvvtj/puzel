"use client";

import { Slider } from "@reg/coss/slider/slider";

export function Slider8() {
  return (
    <Slider
      getAriaLabel={(index) => `Value ${index + 1}`}
      defaultValue={[20, 50, 80]}
    />
  );
}
