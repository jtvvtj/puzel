import { useRef } from "react";
import { VariableFontCursorProximity } from "@reg/cnippet/variable-font-cursor-proximity/variable-font-cursor-proximity";

export default function VariableFontCursorProximityDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={containerRef} className="grid min-h-64 w-full place-items-center p-8">
      <VariableFontCursorProximity
        className="text-4xl leading-none"
        containerRef={containerRef}
        fromFontVariationSettings="'wght' 300"
        toFontVariationSettings="'wght' 900"
        radius={120}
        falloff="linear"
      >
        Acerca el cursor
      </VariableFontCursorProximity>
    </div>
  );
}
