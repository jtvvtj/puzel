import { Badge } from "@reg/cnippet/badge/badge";

export default function BadgeDemo() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Badge>Nuevo</Badge>
        <Badge variant="secondary">Borrador</Badge>
        <Badge variant="outline">Archivado</Badge>
        <Badge variant="destructive">Eliminado</Badge>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Badge variant="success">Pagado</Badge>
        <Badge variant="warning">Pendiente</Badge>
        <Badge variant="info">En revisión</Badge>
        <Badge variant="error">Rechazado</Badge>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Badge size="sm">Pequeño</Badge>
        <Badge>Normal</Badge>
        <Badge size="lg">Grande</Badge>
      </div>
    </div>
  );
}
