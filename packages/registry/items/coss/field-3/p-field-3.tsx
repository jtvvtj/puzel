import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@reg/coss/field/field";
import { Input } from "@reg/coss/input/input";

export function Field3() {
  return (
    <Field disabled>
      <FieldLabel>Email</FieldLabel>
      <Input disabled placeholder="Enter your email" type="email" />
      <FieldDescription>This field is currently disabled.</FieldDescription>
    </Field>
  );
}
