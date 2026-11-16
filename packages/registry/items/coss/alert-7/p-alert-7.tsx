import { CircleAlertIcon } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@reg/coss/alert/alert";

export function Alert7({
  title = "No se pudo guardar",
  description = "Revisa tu conexión a internet e inténtalo de nuevo.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Alert variant="error">
      <CircleAlertIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}
