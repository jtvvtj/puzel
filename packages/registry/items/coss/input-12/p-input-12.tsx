import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@reg/coss/input-group/input-group";
import { Spinner } from "@reg/coss/spinner/spinner";

export function Input12() {
  return (
    <InputGroup>
      <InputGroupInput disabled placeholder="Processing…" type="search" />
      <InputGroupAddon>
        <Spinner />
      </InputGroupAddon>
    </InputGroup>
  );
}
