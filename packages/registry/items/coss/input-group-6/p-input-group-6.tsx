import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
} from "@reg/coss/input-group/input-group";
import {
  NumberField,
  NumberFieldInput,
} from "@reg/coss/number-field/number-field";

export function InputGroup6() {
  return (
    <InputGroup>
      <NumberField defaultValue={10}>
        <NumberFieldInput aria-label="Enter the amount" className="text-left" />
      </NumberField>
      <InputGroupAddon>
        <InputGroupText>€</InputGroupText>
      </InputGroupAddon>
      <InputGroupAddon align="inline-end">
        <InputGroupText>EUR</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  );
}
