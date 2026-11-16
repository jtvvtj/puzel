import { Field, FieldError, FieldLabel } from "@reg/coss/field/field";
import { Input } from "@reg/coss/input/input";

export function Field4() {
  return (
    <Field>
      <FieldLabel>Email</FieldLabel>
      <Input placeholder="Enter your email" type="email" />
      <FieldError>Please enter a valid email address.</FieldError>
    </Field>
  );
}
