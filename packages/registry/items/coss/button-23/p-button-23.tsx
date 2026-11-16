import { ThumbsUpIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";

export function Button23({
  label = "Me gusta",
  count = 86,
}: {
  label?: string;
  count?: number;
}) {
  return (
    <Button className="pe-0" variant="outline">
      <ThumbsUpIcon aria-hidden="true" />
      {label}
      <span className="relative ms-1 px-3 font-medium text-muted-foreground text-xs before:absolute before:inset-0 before:left-0 before:w-px before:bg-input">
        {count}
      </span>
    </Button>
  );
}
