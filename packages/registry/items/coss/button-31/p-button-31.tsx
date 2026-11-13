import { PrinterIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";
import { Kbd, KbdGroup } from "@reg/coss/kbd/kbd";

export function Button31() {
  return (
    <Button variant="outline">
      <PrinterIcon aria-hidden="true" />
      Print
      <KbdGroup className="-me-1">
        <Kbd>&#8984;</Kbd>
        <Kbd>P</Kbd>
      </KbdGroup>
    </Button>
  );
}
