import { BarList } from "@reg/cnippet/bar-list/bar-list";

const data = [
  { name: "/inicio", value: 8420 },
  { name: "/precios", value: 4310 },
  { name: "/blog/guia-de-inicio", value: 2980 },
  { name: "/documentacion", value: 2140 },
  { name: "/contacto", value: 960 },
];

export default function BarListDemo() {
  return (
    <div className="w-full max-w-md">
      <p className="mb-3 font-medium text-sm">Páginas más visitadas</p>
      <BarList
        data={data}
        valueFormatter={(v) => v.toLocaleString("es-ES")}
      />
    </div>
  );
}
