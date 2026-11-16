import { ChevronRightIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";

export function Button21({
  title = "Agencia de talento",
  description = "Coincidencias para tu plantilla",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Button className="h-auto! gap-4 px-4 py-3 text-left" variant="outline">
      <div className="flex flex-col gap-0.5">
        <h3>{title}</h3>
        <p className="whitespace-break-spaces font-normal text-muted-foreground">
          {description}
        </p>
      </div>
      <ChevronRightIcon
        aria-hidden="true"
        className="in-[[data-slot=button]:hover]:translate-x-0.5 transition-transform"
      />
    </Button>
  );
}
