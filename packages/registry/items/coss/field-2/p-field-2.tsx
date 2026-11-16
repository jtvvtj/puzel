import { Field, FieldError, FieldLabel } from "@reg/coss/field/field";
import { Input } from "@reg/coss/input/input";

export function Field2() {
  return (
    <Field>
      <FieldLabel>
        Password <span className="text-destructive-foreground">*</span>
      </FieldLabel>
      <Input placeholder="Enter password" required type="password" />
      <FieldError>Please fill out this field.</FieldError>
    </Field>
  );
}
