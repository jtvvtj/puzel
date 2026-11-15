import { BarChart } from "@reg/cnippet/bar-chart/bar-chart";

const data = [
  { mes: "Ene", escritorio: 186, movil: 80 },
  { mes: "Feb", escritorio: 305, movil: 200 },
  { mes: "Mar", escritorio: 237, movil: 120 },
  { mes: "Abr", escritorio: 173, movil: 190 },
  { mes: "May", escritorio: 209, movil: 130 },
  { mes: "Jun", escritorio: 264, movil: 240 },
];

export default function BarChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <BarChart
        categories={["escritorio", "movil"]}
        className="aspect-auto h-72"
        config={{ escritorio: { label: "Escritorio" }, movil: { label: "Móvil" } }}
        data={data}
        index="mes"
      />
    </div>
  );
}
