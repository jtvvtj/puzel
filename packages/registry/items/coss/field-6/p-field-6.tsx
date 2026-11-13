import { ArrowRightIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";
import { Field, FieldError, FieldLabel } from "@reg/coss/field/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@reg/coss/input-group/input-group";

export function Field6() {
  return (
    <Field>
      <FieldLabel>Subscribe</FieldLabel>
      <InputGroup>
        <InputGroupInput placeholder="Your best email" type="email" />
        <InputGroupAddon align="inline-end">
          <Button aria-label="Subscribe" size="icon-xs" variant="ghost">
            <ArrowRightIcon aria-hidden="true" />
          </Button>
        </InputGroupAddon>
      </InputGroup>
      <FieldError>Please enter a valid email address.</FieldError>
    </Field>
  );
}
