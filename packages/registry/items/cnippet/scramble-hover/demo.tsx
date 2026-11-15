import { ScrambleHover } from "@reg/cnippet/scramble-hover/scramble-hover";

export default function ScrambleHoverDemo() {
  return (
    <div className="flex flex-col items-center gap-2 p-8 text-center">
      <ScrambleHover className="font-mono text-3xl font-semibold" scrambleSpeed={40} maxIterations={10}>
        Pasa el cursor por aquí
      </ScrambleHover>
      <p className="text-sm text-muted-foreground">Las letras se mezclan al pasar el ratón</p>
    </div>
  );
}
