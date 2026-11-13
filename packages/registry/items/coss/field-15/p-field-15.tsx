import { Field, FieldLabel } from "@reg/coss/field/field";
import { Switch } from "@reg/coss/switch/switch";

export function Field15() {
  return (
    <Field>
      <FieldLabel>
        <Switch />
        Email notifications
      </FieldLabel>
    </Field>
  );
}
