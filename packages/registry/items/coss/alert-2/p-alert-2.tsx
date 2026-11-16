import { InfoIcon } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@reg/coss/alert/alert";

export function Alert2({
  title = "Atención",
  description = "Tu sesión caducará en 5 minutos. Guarda los cambios para no perderlos.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Alert>
      <InfoIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}
