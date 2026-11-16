import { CategoryBar } from "@reg/cnippet/category-bar/category-bar";

export default function CategoryBarDemo() {
  return (
    <div className="grid w-full max-w-md gap-2 rounded-xl border bg-card p-4">
      <div className="flex items-baseline justify-between">
        <p className="font-medium text-sm">Puntuación de riesgo</p>
        <p className="font-semibold text-lg tabular-nums">62</p>
      </div>
      <CategoryBar
        colors={["#10b981", "#facc15", "#f97316", "#ef4444"]}
        labels={["Bajo", "Moderado", "Alto", "Crítico"]}
        marker={62}
        showLabels
        values={[40, 30, 20, 10]}
      />
    </div>
  );
}
