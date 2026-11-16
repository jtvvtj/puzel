import { ComboChart } from "@reg/cnippet/combo-chart/combo-chart";

const data = [
  { mes: "Ene", ingresos: 42000, conversion: 2.1 },
  { mes: "Feb", ingresos: 46500, conversion: 2.4 },
  { mes: "Mar", ingresos: 51200, conversion: 2.6 },
  { mes: "Abr", ingresos: 48900, conversion: 2.3 },
  { mes: "May", ingresos: 57300, conversion: 2.9 },
  { mes: "Jun", ingresos: 63800, conversion: 3.2 },
];

export default function ComboChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <ComboChart
        barCategories={["ingresos"]}
        className="aspect-auto h-64"
        config={{
          conversion: { label: "Conversión" },
          ingresos: { label: "Ingresos" },
        }}
        data={data}
        dualAxis
        index="mes"
        lineCategories={["conversion"]}
        lineValueFormatter={(v) => `${v.toFixed(1)} %`}
        valueFormatter={(v) => `$${Math.round(v / 1000)}k`}
      />
    </div>
  );
}
