import { TriangleAlertIcon } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@reg/coss/alert/alert";

export function Alert6({
  title = "Almacenamiento casi lleno",
  description = "Has usado el 90 % de tu espacio. Libera archivos o amplía tu plan.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Alert variant="warning">
      <TriangleAlertIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}
