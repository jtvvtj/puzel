import { SparkArea } from "@reg/cnippet/spark-area/spark-area";

const data = [
  { dia: "Lun", ingresos: 1200 },
  { dia: "Mar", ingresos: 1380 },
  { dia: "Mié", ingresos: 1290 },
  { dia: "Jue", ingresos: 1560 },
  { dia: "Vie", ingresos: 1720 },
  { dia: "Sáb", ingresos: 1640 },
  { dia: "Dom", ingresos: 1910 },
];

export default function SparkAreaDemo() {
  return (
    <div className="flex items-center gap-4 rounded-lg border p-4">
      <div>
        <p className="text-muted-foreground text-xs">Ingresos semanales</p>
        <p className="font-semibold text-xl">10 700 €</p>
      </div>
      <SparkArea categories={["ingresos"]} colorByTrend data={data} index="dia" />
    </div>
  );
}
