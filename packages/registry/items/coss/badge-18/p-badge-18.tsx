import { Badge } from "@reg/coss/badge/badge";

export function Badge18({ label = "Fallido" }: { label?: string }) {
  return (
    <Badge variant="outline">
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-red-500"
      />
      {label}
    </Badge>
  );
}
