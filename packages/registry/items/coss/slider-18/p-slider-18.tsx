"use client";

import { Slider } from "@reg/coss/slider/slider";

export function Slider18() {
  return (
    <div className="flex h-40 items-center justify-center">
      <Slider
        getAriaLabel={(index) =>
          index === 0 ? "Minimum value" : "Maximum value"
        }
        defaultValue={[25, 75]}
        orientation="vertical"
      />
    </div>
  );
}
