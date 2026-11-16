import { ProgressCircle } from "@reg/cnippet/progress-circle/progress-circle";

export default function ProgressCircleDemo() {
  return (
    <div className="flex items-center gap-6">
      <ProgressCircle aria-label="Almacenamiento usado" size={96} value={72}>
        <span className="font-semibold text-lg tabular-nums">72 %</span>
      </ProgressCircle>
      <div>
        <p className="font-medium text-sm">Almacenamiento</p>
        <p className="text-muted-foreground text-sm">36 GB de 50 GB usados</p>
      </div>
    </div>
  );
}
