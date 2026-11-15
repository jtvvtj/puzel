import { SparkLine } from "@reg/cnippet/spark-line/spark-line";

const data = [
  { semana: "S1", ingresos: 12400 },
  { semana: "S2", ingresos: 13100 },
  { semana: "S3", ingresos: 12800 },
  { semana: "S4", ingresos: 14600 },
  { semana: "S5", ingresos: 15200 },
  { semana: "S6", ingresos: 14900 },
  { semana: "S7", ingresos: 16800 },
  { semana: "S8", ingresos: 17950 },
];

export default function SparkLineDemo() {
  return (
    <div className="flex w-full max-w-sm items-center justify-between gap-4 rounded-xl border bg-card p-4">
      <div>
        <p className="text-muted-foreground text-xs">Ingresos semanales</p>
        <p className="font-semibold text-2xl tabular-nums">$17.950</p>
        <p className="text-emerald-600 text-xs">+44,8 % en 8 semanas</p>
      </div>
      <SparkLine
        categories={["ingresos"]}
        className="h-12 w-36"
        colorByTrend
        config={{ ingresos: { label: "Ingresos" } }}
        data={data}
        index="semana"
        showLastDot
      />
    </div>
  );
}
