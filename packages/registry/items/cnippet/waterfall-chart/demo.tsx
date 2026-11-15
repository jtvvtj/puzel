import { WaterfallChart } from "@reg/cnippet/waterfall-chart/waterfall-chart";

const data: { concepto: string; monto?: number }[] = [
  { concepto: "Ingresos", monto: 120000 },
  { concepto: "Costo de ventas", monto: -46000 },
  { concepto: "Marketing", monto: -18000 },
  { concepto: "Salarios", monto: -32000 },
  { concepto: "Otros ingresos", monto: 7500 },
  { concepto: "Impuestos", monto: -9000 },
  { concepto: "Beneficio neto" },
];

export default function WaterfallChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <WaterfallChart
        category="monto"
        className="aspect-auto h-64"
        config={{
          decrease: { label: "Gasto" },
          increase: { label: "Ingreso" },
          total: { label: "Total" },
        }}
        data={data}
        index="concepto"
        totals={["Beneficio neto"]}
        valueFormatter={(v) => `$${Math.round(v / 1000)}k`}
      />
    </div>
  );
}
