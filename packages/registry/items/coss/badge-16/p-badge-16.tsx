import { Badge } from "@reg/coss/badge/badge";

export function Badge16({ label = "Pagado" }: { label?: string }) {
  return (
    <Badge variant="outline">
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-emerald-500"
      />
      {label}
    </Badge>
  );
}
