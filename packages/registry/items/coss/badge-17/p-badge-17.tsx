import { Badge } from "@reg/coss/badge/badge";

export function Badge17({ label = "Pendiente" }: { label?: string }) {
  return (
    <Badge variant="outline">
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-amber-500"
      />
      {label}
    </Badge>
  );
}
