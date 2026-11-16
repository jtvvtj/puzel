import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@reg/coss/input-group/input-group";
import { Kbd } from "@reg/coss/kbd/kbd";

export function Input11() {
  return (
    <InputGroup>
      <InputGroupInput
        aria-label="Search"
        placeholder="Search…"
        type="search"
      />
      <InputGroupAddon align="inline-end">
        <Kbd>/</Kbd>
      </InputGroupAddon>
    </InputGroup>
  );
}
