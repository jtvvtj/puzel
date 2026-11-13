import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@reg/coss/number-field/number-field";

export function NumberField8() {
  return (
    <NumberField
      defaultValue={0}
      format={{ currency: "USD", style: "currency" }}
    >
      <NumberFieldGroup>
        <NumberFieldDecrement />
        <NumberFieldInput aria-label="Amount in USD" />
        <NumberFieldIncrement />
      </NumberFieldGroup>
    </NumberField>
  );
}
