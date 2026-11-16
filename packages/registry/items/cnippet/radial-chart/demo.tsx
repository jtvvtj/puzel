import { RadialChart } from "@reg/cnippet/radial-chart/radial-chart";

const data = [
  { canal: "Orgánico", visitas: 2750 },
  { canal: "Directo", visitas: 2010 },
  { canal: "Redes", visitas: 1430 },
  { canal: "Email", visitas: 860 },
];

export default function RadialChartDemo() {
  return (
    <div className="w-full max-w-sm">
      <RadialChart
        category="visitas"
        centerLabel="visitas"
        centerValue="7.050"
        className="mx-auto h-72"
        data={data}
        index="canal"
      />
    </div>
  );
}
