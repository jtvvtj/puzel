import { NativeActionDropdown } from "@reg/uitripled/native-action-dropdown/native-action-dropdown";

const items = [
  {
    id: "proyectos",
    name: "Proyectos",
    group: "Espacio de trabajo",
    children: [
      { id: "web", name: "Sitio web", detail: "Actualizado hace 2 h" },
      { id: "app", name: "App móvil", detail: "Actualizado ayer" },
    ],
  },
  {
    id: "equipo",
    name: "Equipo",
    group: "Espacio de trabajo",
    children: [
      { id: "diseno", name: "Diseño", meta: "6 personas" },
      { id: "ingenieria", name: "Ingeniería", meta: "12 personas" },
    ],
  },
  { id: "ajustes", name: "Ajustes", group: "Cuenta", summary: "Preferencias y facturación" },
];

export default function NativeActionDropdownDemo() {
  return (
    <div className="w-72">
      <NativeActionDropdown
        items={items}
        defaultValue="web"
        label="Elige una sección"
        placeholder="Seleccionar…"
      />
    </div>
  );
}
