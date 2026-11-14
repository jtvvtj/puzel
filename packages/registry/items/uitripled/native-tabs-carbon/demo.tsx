import { NativeTabs } from "@reg/uitripled/native-tabs-carbon/native-tabs-carbon";

const items = [
  { id: "resumen", label: "Resumen", content: <p className="text-sm text-muted-foreground">Ventas del mes: 1.240 pedidos, un 12 % más que en octubre.</p> },
  { id: "actividad", label: "Actividad", content: <p className="text-sm text-muted-foreground">Ana publicó una nueva versión del catálogo hace 3 horas.</p> },
  { id: "ajustes", label: "Ajustes", content: <p className="text-sm text-muted-foreground">Gestiona notificaciones, idioma y permisos del equipo.</p> },
];

export default function NativeTabsDemo() {
  return (
    <div className="w-full max-w-md">
      <NativeTabs items={items} defaultValue="resumen" />
    </div>
  );
}
