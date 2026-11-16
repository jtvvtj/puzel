import { Badge } from "@reg/coss/badge/badge";
import { Button } from "@reg/coss/button/button";

export function Button32({
  label = "Mensajes",
  count = 18,
}: {
  label?: string;
  count?: number;
}) {
  return (
    <Button variant="outline">
      {label}
      <Badge className="-me-1" variant="outline">
        {count}
      </Badge>
    </Button>
  );
}
