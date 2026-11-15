import { useRef } from "react";
import { TextCursorProximity } from "@reg/cnippet/text-cursor-proximity/text-cursor-proximity";

export default function TextCursorProximityDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={containerRef} className="grid min-h-64 w-full place-items-center p-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <TextCursorProximity
          className="text-4xl font-bold leading-none"
          containerRef={containerRef}
          radius={100}
          falloff="exponential"
          styles={{ transform: { from: "scale(1)", to: "scale(1.4)" }, color: { from: "#71717a", to: "#ef4444" } }}
        >
          Mueve el cursor
        </TextCursorProximity>
        <p className="text-sm text-muted-foreground">Las letras reaccionan a la proximidad del ratón</p>
      </div>
    </div>
  );
}
