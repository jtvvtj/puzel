import { RadarChart } from "@reg/cnippet/radar-chart/radar-chart";

const data = [
  { habilidad: "Diseño", ana: 86, luis: 64 },
  { habilidad: "Frontend", ana: 92, luis: 78 },
  { habilidad: "Backend", ana: 58, luis: 90 },
  { habilidad: "Datos", ana: 64, luis: 82 },
  { habilidad: "Producto", ana: 80, luis: 60 },
  { habilidad: "Comunicación", ana: 88, luis: 70 },
];

export default function RadarChartDemo() {
  return (
    <div className="w-full max-w-md">
      <RadarChart
        categories={["ana", "luis"]}
        className="aspect-auto h-72"
        config={{ ana: { label: "Ana" }, luis: { label: "Luis" } }}
        data={data}
        index="habilidad"
      />
    </div>
  );
}
