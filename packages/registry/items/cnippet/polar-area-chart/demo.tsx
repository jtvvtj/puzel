import { PolarAreaChart } from "@reg/cnippet/polar-area-chart/polar-area-chart";

const data = [
  { dia: "Lunes", pedidos: 320 },
  { dia: "Martes", pedidos: 280 },
  { dia: "Miércoles", pedidos: 360 },
  { dia: "Jueves", pedidos: 410 },
  { dia: "Viernes", pedidos: 520 },
  { dia: "Sábado", pedidos: 470 },
  { dia: "Domingo", pedidos: 240 },
];

export default function PolarAreaChartDemo() {
  return (
    <div className="w-full max-w-sm">
      <PolarAreaChart
        category="pedidos"
        className="aspect-auto h-72"
        data={data}
        index="dia"
      />
    </div>
  );
}
