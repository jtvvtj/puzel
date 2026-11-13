import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@reg/coss/number-field/number-field";

export function NumberField11() {
  return (
    <NumberField defaultValue={0}>
      <NumberFieldGroup className="[--radius-lg:9999px] [--radius:9999px]">
        <NumberFieldDecrement />
        <NumberFieldInput aria-label="Quantity" />
        <NumberFieldIncrement />
      </NumberFieldGroup>
    </NumberField>
  );
}
