"use client";

import { Slider } from "@reg/coss/slider/slider";

export default function Particle() {
  return <Slider getAriaLabel={() => "Value"} defaultValue={50} />;
}
