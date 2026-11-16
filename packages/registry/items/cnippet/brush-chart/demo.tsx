import { BrushChart } from "@reg/cnippet/brush-chart/brush-chart";

const data = Array.from({ length: 60 }, (_, i) => {
  const d = new Date(2026, 8, 1 + i);
  return {
    fecha: d.toLocaleDateString("es-ES", { day: "numeric", month: "short" }),
    visitas: Math.round(2400 + 900 * Math.sin(i / 5) + i * 25 + ((i * 37) % 13) * 30),
  };
});

export default function BrushChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <BrushChart
        categories={["visitas"]}
        className="aspect-auto h-72"
        config={{ visitas: { label: "Visitas" } }}
        data={data}
        defaultWindow={30}
        index="fecha"
      />
    </div>
  );
}
