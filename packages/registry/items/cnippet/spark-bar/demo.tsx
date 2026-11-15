import { SparkBar } from "@reg/cnippet/spark-bar/spark-bar";

const data = [
  { dia: "Lun", pedidos: 42 },
  { dia: "Mar", pedidos: 58 },
  { dia: "Mié", pedidos: 36 },
  { dia: "Jue", pedidos: 71 },
  { dia: "Vie", pedidos: 64 },
  { dia: "Sáb", pedidos: 88 },
  { dia: "Dom", pedidos: 52 },
];

export default function SparkBarDemo() {
  return (
    <div className="flex w-full max-w-sm items-center justify-between gap-4 rounded-xl border bg-card p-4">
      <div>
        <p className="text-muted-foreground text-xs">Pedidos esta semana</p>
        <p className="font-semibold text-2xl tabular-nums">411</p>
      </div>
      <SparkBar
        categories={["pedidos"]}
        className="h-12 w-36"
        config={{ pedidos: { label: "Pedidos" } }}
        data={data}
        index="dia"
      />
    </div>
  );
}
