"use client";

import { Slider } from "@reg/coss/slider/slider";

export function Slider1() {
  return <Slider getAriaLabel={() => "Value"} defaultValue={50} />;
}
