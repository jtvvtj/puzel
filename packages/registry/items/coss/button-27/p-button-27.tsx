import { QrCodeIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";
import { Group, GroupSeparator } from "@reg/coss/group/group";

export function Button27() {
  return (
    <Group>
      <Button aria-label="QR code" size="icon">
        <QrCodeIcon aria-hidden="true" />
      </Button>
      <GroupSeparator className="bg-primary/72" />
      <Button>Sign in</Button>
    </Group>
  );
}
