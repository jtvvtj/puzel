"use client";

import { Checkbox } from "@reg/coss/checkbox/checkbox";
import { CheckboxGroup } from "@reg/coss/checkbox-group/checkbox-group";
import { Field, FieldItem, FieldLabel } from "@reg/coss/field/field";
import { Fieldset, FieldsetLegend } from "@reg/coss/fieldset/fieldset";

export function Field13() {
  return (
    <Field
      className="gap-2"
      name="frameworks"
      render={(props) => <Fieldset {...props} />}
    >
      <FieldsetLegend className="font-medium text-sm">
        Frameworks
      </FieldsetLegend>
      <CheckboxGroup defaultValue={["react"]}>
        <FieldItem>
          <FieldLabel>
            <Checkbox value="react" /> React
          </FieldLabel>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <Checkbox value="vue" /> Vue
          </FieldLabel>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <Checkbox value="svelte" /> Svelte
          </FieldLabel>
        </FieldItem>
      </CheckboxGroup>
    </Field>
  );
}
