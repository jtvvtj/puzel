import { DonutChart } from "@reg/cnippet/donut-chart/donut-chart";

const data = [
  { canal: "Orgánico", visitas: 4820 },
  { canal: "Redes sociales", visitas: 3150 },
  { canal: "Email", visitas: 1940 },
  { canal: "Referidos", visitas: 1210 },
  { canal: "Pago", visitas: 880 },
];

export default function DonutChartDemo() {
  return (
    <div className="w-full max-w-sm">
      <DonutChart
        category="visitas"
        centerLabel="Visitas"
        centerValue="12 000"
        className="aspect-auto h-72"
        data={data}
        index="canal"
      />
    </div>
  );
}
