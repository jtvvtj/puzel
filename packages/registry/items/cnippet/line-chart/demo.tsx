import { LineChart } from "@reg/cnippet/line-chart/line-chart";

const data = [
  { mes: "Ene", escritorio: 186, movil: 80, meta: 150 },
  { mes: "Feb", escritorio: 305, movil: 200, meta: 200 },
  { mes: "Mar", escritorio: 237, movil: 120, meta: 250 },
  { mes: "Abr", escritorio: 273, movil: 190, meta: 280 },
  { mes: "May", escritorio: 209, movil: 130, meta: 300 },
  { mes: "Jun", escritorio: 314, movil: 240, meta: 320 },
];

export default function LineChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <LineChart
        categories={["escritorio", "movil", "meta"]}
        className="aspect-auto h-64"
        config={{
          escritorio: { label: "Escritorio" },
          meta: { label: "Meta" },
          movil: { label: "Móvil" },
        }}
        dashedCategories={["meta"]}
        data={data}
        index="mes"
      />
    </div>
  );
}
