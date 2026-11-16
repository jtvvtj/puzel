"use client";

import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@reg/coss/field/field";
import { Textarea } from "@reg/coss/textarea/textarea";

export function Field10() {
  return (
    <Field>
      <FieldLabel>Bio</FieldLabel>
      <Textarea maxLength={500} placeholder="Tell us about yourself…" />
      <FieldDescription>
        Write a short bio. Maximum 500 characters.
      </FieldDescription>
    </Field>
  );
}
