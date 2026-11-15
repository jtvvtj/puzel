import { SyncedCharts } from "@reg/cnippet/synced-charts/synced-charts";

const data = Array.from({ length: 12 }, (_, i) => {
  const hora = `${String(i * 2).padStart(2, "0")}:00`;
  const carga = Math.round(30 + 40 * Math.sin((i / 11) * Math.PI) + (i % 3) * 4);
  return {
    hora,
    cpu: carga,
    memoria: Math.round(45 + carga * 0.4),
    peticiones: Math.round(800 + carga * 22),
  };
});

export default function SyncedChartsDemo() {
  return (
    <div className="w-full max-w-xl">
      <SyncedCharts
        data={data}
        index="hora"
        panelClassName="aspect-auto h-28"
        panels={[
          {
            categories: ["cpu", "memoria"],
            config: { cpu: { label: "CPU" }, memoria: { label: "Memoria" } },
            title: "Uso de recursos (%)",
            type: "line",
          },
          {
            categories: ["peticiones"],
            config: { peticiones: { label: "Peticiones" } },
            title: "Peticiones por minuto",
            type: "bar",
          },
        ]}
      />
    </div>
  );
}
