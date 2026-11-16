import { DrilldownChart } from "@reg/cnippet/drilldown-chart/drilldown-chart";

const data = [
  {
    name: "Europa",
    value: 482000,
    children: [
      { name: "España", value: 168000, children: [
        { name: "Madrid", value: 72000 },
        { name: "Barcelona", value: 61000 },
        { name: "Valencia", value: 35000 },
      ] },
      { name: "Francia", value: 142000 },
      { name: "Alemania", value: 172000 },
    ],
  },
  {
    name: "América",
    value: 391000,
    children: [
      { name: "México", value: 154000 },
      { name: "Argentina", value: 98000 },
      { name: "Colombia", value: 76000 },
      { name: "Chile", value: 63000 },
    ],
  },
  {
    name: "Asia",
    value: 214000,
    children: [
      { name: "Japón", value: 121000 },
      { name: "Corea del Sur", value: 93000 },
    ],
  },
];

export default function DrilldownChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <DrilldownChart
        className="aspect-auto h-64"
        data={data}
        rootLabel="Todas las regiones"
        valueFormatter={(v) => `${(v / 1000).toLocaleString("es-ES")} k€`}
        valueLabel="Ventas"
      />
    </div>
  );
}
