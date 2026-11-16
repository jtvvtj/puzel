import { NativeNestedList } from "@reg/uitripled/native-nested-list/native-nested-list";

const items = [
  {
    id: "docs",
    label: "Documentación",
    children: [
      { id: "intro", label: "Introducción" },
      { id: "instalacion", label: "Instalación" },
      {
        id: "componentes",
        label: "Componentes",
        children: [
          { id: "boton", label: "Botón" },
          { id: "tarjeta", label: "Tarjeta" },
        ],
      },
    ],
  },
  { id: "guias", label: "Guías", children: [{ id: "temas", label: "Temas y colores" }] },
  { id: "cambios", label: "Registro de cambios" },
];

export default function NativeNestedListDemo() {
  return (
    <div className="w-72">
      <NativeNestedList items={items} activeId="instalacion" defaultExpanded />
    </div>
  );
}
