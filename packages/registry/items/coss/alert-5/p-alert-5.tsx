import { CircleCheckIcon } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@reg/coss/alert/alert";

export function Alert5({
  title = "Pago completado",
  description = "Hemos enviado el recibo a tu correo electrónico.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Alert variant="success">
      <CircleCheckIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}
