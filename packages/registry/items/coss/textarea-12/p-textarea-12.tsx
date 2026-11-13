import { Field, FieldError, FieldLabel } from "@reg/coss/field/field";
import { Textarea } from "@reg/coss/textarea/textarea";

export function Textarea12() {
  return (
    <Field>
      <FieldLabel>
        Message <span className="text-destructive-foreground">*</span>
      </FieldLabel>
      <Textarea placeholder="Type your message here" required />
      <FieldError>Please fill out this field.</FieldError>
    </Field>
  );
}
