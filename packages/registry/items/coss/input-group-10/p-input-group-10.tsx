import { Badge } from "@reg/coss/badge/badge";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@reg/coss/input-group/input-group";

export function InputGroup10() {
  return (
    <InputGroup>
      <InputGroupInput placeholder="Type to search…" type="search" />
      <InputGroupAddon align="inline-end">
        <Badge variant="info">Badge</Badge>
      </InputGroupAddon>
    </InputGroup>
  );
}
