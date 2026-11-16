import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@reg/coss/field/field";
import { Slider } from "@reg/coss/slider/slider";

export function Field16() {
  return (
    <Field className="items-stretch gap-3">
      <FieldLabel>Country</FieldLabel>
      <Slider defaultValue={50} />
      <FieldDescription>This is an optional field</FieldDescription>
    </Field>
  );
}
