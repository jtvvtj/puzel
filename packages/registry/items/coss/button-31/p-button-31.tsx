import { PrinterIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";
import { Kbd, KbdGroup } from "@reg/coss/kbd/kbd";

export function Button31({
  label = "Imprimir",
  shortcutKey = "P",
}: {
  label?: string;
  shortcutKey?: string;
}) {
  return (
    <Button variant="outline">
      <PrinterIcon aria-hidden="true" />
      {label}
      <KbdGroup className="-me-1">
        <Kbd>&#8984;</Kbd>
        <Kbd>{shortcutKey}</Kbd>
      </KbdGroup>
    </Button>
  );
}
