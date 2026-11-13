"use client";

import { Slider } from "@reg/coss/slider/slider";

export function Slider9() {
  return (
    <Slider
      getAriaLabel={(index) =>
        index === 0 ? "Minimum value" : "Maximum value"
      }
      defaultValue={[25, 75]}
      thumbCollisionBehavior="none"
    />
  );
}
