import { ZoomInIcon, ZoomOutIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";
import { Group, GroupSeparator } from "@reg/coss/group/group";

export function Group9() {
  return (
    <Group aria-label="Zoom controls" orientation="vertical">
      <Button aria-label="Zoom in" size="icon" variant="outline">
        <ZoomInIcon />
      </Button>
      <GroupSeparator orientation="horizontal" />
      <Button aria-label="Zoom Out" size="icon" variant="outline">
        <ZoomOutIcon />
      </Button>
    </Group>
  );
}
