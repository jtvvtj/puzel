import { Tracker } from "@reg/cnippet/tracker/tracker";

const incidencias: Record<number, "degradado" | "caida"> = {
  7: "degradado",
  18: "caida",
  19: "degradado",
  33: "degradado",
  41: "caida",
};

const data = Array.from({ length: 45 }, (_, i) => {
  const estado = incidencias[i];
  const dia = `Día ${i + 1}`;
  if (estado === "caida")
    return { color: "#ef4444", key: dia, tooltip: `${dia}: caída parcial` };
  if (estado === "degradado")
    return { color: "#f59e0b", key: dia, tooltip: `${dia}: rendimiento degradado` };
  return { color: "#10b981", key: dia, tooltip: `${dia}: operativo` };
});

export default function TrackerDemo() {
  return (
    <div className="grid w-full max-w-xl gap-2 rounded-xl border bg-card p-4">
      <div className="flex items-baseline justify-between">
        <p className="font-medium text-sm">API pública</p>
        <p className="text-muted-foreground text-xs">99,82 % disponibilidad</p>
      </div>
      <Tracker aria-label="Disponibilidad de la API, últimos 45 días" data={data} />
      <div className="flex justify-between text-muted-foreground text-xs">
        <span>Hace 45 días</span>
        <span>Hoy</span>
      </div>
    </div>
  );
}
