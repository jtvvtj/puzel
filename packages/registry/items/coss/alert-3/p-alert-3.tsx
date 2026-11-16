import { InfoIcon } from "lucide-react";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@reg/coss/alert/alert";
import { Button } from "@reg/coss/button/button";

export function Alert3({
  title = "Hay una actualización pendiente",
  description = "Reinicia la aplicación para aplicar los últimos cambios.",
  dismissLabel = "Ahora no",
  actionLabel = "Reiniciar",
}: {
  title?: string;
  description?: string;
  dismissLabel?: string;
  actionLabel?: string;
}) {
  return (
    <Alert>
      <InfoIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
      <AlertAction>
        <Button size="xs" variant="ghost">
          {dismissLabel}
        </Button>
        <Button size="xs">{actionLabel}</Button>
      </AlertAction>
    </Alert>
  );
}
