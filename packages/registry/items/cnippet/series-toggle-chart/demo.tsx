import { SeriesToggleChart } from "@reg/cnippet/series-toggle-chart/series-toggle-chart";

const data = [
  { mes: "Ene", usuarios: 1240, sesiones: 3980, ingresos: 8200 },
  { mes: "Feb", usuarios: 1380, sesiones: 4310, ingresos: 9100 },
  { mes: "Mar", usuarios: 1520, sesiones: 4890, ingresos: 9800 },
  { mes: "Abr", usuarios: 1460, sesiones: 4620, ingresos: 9400 },
  { mes: "May", usuarios: 1710, sesiones: 5340, ingresos: 11200 },
  { mes: "Jun", usuarios: 1890, sesiones: 5920, ingresos: 12600 },
];

export default function SeriesToggleChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <SeriesToggleChart
        categories={["usuarios", "sesiones", "ingresos"]}
        className="aspect-auto h-56"
        config={{
          ingresos: { label: "Ingresos" },
          sesiones: { label: "Sesiones" },
          usuarios: { label: "Usuarios" },
        }}
        data={data}
        formatters={{ ingresos: (v) => `$${v.toLocaleString("es-ES")}` }}
        index="mes"
      />
    </div>
  );
}
