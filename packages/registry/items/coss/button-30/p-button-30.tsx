import { ArrowRightIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";

type Variant = "default" | "outline" | "secondary" | "ghost";

export function Button30({
  label = "Empezar ahora",
  variant = "default",
}: {
  label?: string;
  variant?: Variant;
}) {
  return (
    <Button variant={variant}>
      {label}
      <ArrowRightIcon
        aria-hidden="true"
        className="in-[[data-slot=button]:hover]:translate-x-0.5 transition-transform"
      />
    </Button>
  );
}
