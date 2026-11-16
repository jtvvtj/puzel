import { ScatterChart } from "@reg/cnippet/scatter-chart/scatter-chart";

const data = [
  { tienda: "Centro", segmento: "Urbana", visitas: 4200, ventas: 61000, m2: 320 },
  { tienda: "Norte", segmento: "Urbana", visitas: 3100, ventas: 42000, m2: 210 },
  { tienda: "Puerto", segmento: "Urbana", visitas: 3800, ventas: 55000, m2: 280 },
  { tienda: "Estación", segmento: "Urbana", visitas: 2600, ventas: 31000, m2: 150 },
  { tienda: "Las Palmas", segmento: "Centro comercial", visitas: 5200, ventas: 78000, m2: 450 },
  { tienda: "Plaza Sur", segmento: "Centro comercial", visitas: 4700, ventas: 66000, m2: 400 },
  { tienda: "Galerías", segmento: "Centro comercial", visitas: 6100, ventas: 92000, m2: 520 },
  { tienda: "Ruta 5", segmento: "Periférica", visitas: 1500, ventas: 21000, m2: 600 },
  { tienda: "Polígono", segmento: "Periférica", visitas: 1900, ventas: 27000, m2: 700 },
  { tienda: "Aeropuerto", segmento: "Periférica", visitas: 2300, ventas: 36000, m2: 180 },
];

export default function ScatterChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <ScatterChart
        className="aspect-auto h-64"
        data={data}
        groupBy="segmento"
        label="tienda"
        size="m2"
        sizeLabel="Superficie (m²)"
        x="visitas"
        xLabel="Visitas semanales"
        y="ventas"
        yLabel="Ventas"
        yValueFormatter={(v) => `$${Math.round(v / 1000)}k`}
      />
    </div>
  );
}
