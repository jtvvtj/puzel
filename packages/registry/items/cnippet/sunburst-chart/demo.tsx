import { SunburstChart } from "@reg/cnippet/sunburst-chart/sunburst-chart";

const data = [
  {
    name: "Ropa",
    children: [
      { name: "Camisetas", value: 320 },
      { name: "Pantalones", value: 210 },
      { name: "Abrigos", value: 140 },
    ],
  },
  {
    name: "Calzado",
    children: [
      { name: "Zapatillas", value: 260 },
      { name: "Botas", value: 90 },
    ],
  },
  {
    name: "Accesorios",
    children: [
      { name: "Bolsos", value: 150 },
      { name: "Gorras", value: 70 },
      { name: "Relojes", value: 60 },
    ],
  },
];

export default function SunburstChartDemo() {
  return (
    <div className="w-full max-w-sm">
      <SunburstChart className="h-72" data={data} valueFormatter={(v) => `${v} uds.`} />
    </div>
  );
}
