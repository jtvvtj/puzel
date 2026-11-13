import { BoldIcon } from "lucide-react";
import { Toggle } from "@reg/coss/toggle/toggle";

export function Toggle3() {
  return (
    <Toggle aria-label="Toggle bold" variant="outline">
      <BoldIcon />
    </Toggle>
  );
}
