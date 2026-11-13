import { InfoIcon } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@reg/coss/alert/alert";

export function Alert4({
  title = "Nueva versión disponible",
  description = "La versión 2.4 incluye mejoras de rendimiento y nuevos atajos de teclado.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Alert variant="info">
      <InfoIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}
