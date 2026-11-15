import { Treemap } from "@reg/cnippet/treemap/treemap";

const data = [
  {
    name: "Ingeniería",
    children: [
      { name: "Infraestructura", value: 42000 },
      { name: "Producto", value: 36000 },
      { name: "Datos", value: 18000 },
    ],
  },
  {
    name: "Marketing",
    children: [
      { name: "Publicidad", value: 24000 },
      { name: "Eventos", value: 9000 },
    ],
  },
  {
    name: "Ventas",
    children: [
      { name: "Comisiones", value: 21000 },
      { name: "Herramientas", value: 6000 },
    ],
  },
  { name: "Soporte", value: 12000 },
];

export default function TreemapDemo() {
  return (
    <div className="w-full max-w-xl">
      <Treemap
        className="aspect-auto h-72"
        data={data}
        valueFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
      />
    </div>
  );
}
