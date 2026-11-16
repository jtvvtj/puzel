import { CheckIcon } from "lucide-react";
import { Badge } from "@reg/coss/badge/badge";

export function Badge11({ label = "Verificado" }: { label?: string }) {
  return (
    <Badge variant="outline">
      <CheckIcon aria-hidden="true" />
      {label}
    </Badge>
  );
}
