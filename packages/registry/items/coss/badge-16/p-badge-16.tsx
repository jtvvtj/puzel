import { Badge } from "@reg/coss/badge/badge";

export function Badge16() {
  return (
    <Badge variant="outline">
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-emerald-500"
      />
      Paid
    </Badge>
  );
}
