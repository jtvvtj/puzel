import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@reg/coss/field/field";
import { Input } from "@reg/coss/input/input";

export default function Particle() {
  return (
    <Field>
      <FieldLabel>Name</FieldLabel>
      <Input placeholder="Enter your name" type="text" />
      <FieldDescription>Visible on your profile</FieldDescription>
    </Field>
  );
}
