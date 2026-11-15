import { PieChart } from "@reg/cnippet/pie-chart/pie-chart";

const data = [
  { navegador: "Chrome", usuarios: 6120 },
  { navegador: "Safari", usuarios: 2840 },
  { navegador: "Firefox", usuarios: 1130 },
  { navegador: "Edge", usuarios: 920 },
  { navegador: "Otros", usuarios: 410 },
];

export default function PieChartDemo() {
  return (
    <div className="w-full max-w-sm">
      <PieChart
        category="usuarios"
        className="aspect-auto h-72"
        data={data}
        index="navegador"
      />
    </div>
  );
}
