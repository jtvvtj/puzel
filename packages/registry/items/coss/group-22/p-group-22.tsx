import { Group, GroupSeparator } from "@reg/coss/group/group";
import { Label } from "@reg/coss/label/label";
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
} from "@reg/coss/number-field/number-field";

export function Group22() {
  return (
    <div className="flex flex-col gap-2">
      <Label>Range</Label>
      <Group aria-label="Range input">
        <NumberField aria-label="Min value" render={<NumberFieldGroup />}>
          <NumberFieldInput className="text-left" placeholder="From" />
        </NumberField>
        <GroupSeparator />
        <NumberField aria-label="Max value" render={<NumberFieldGroup />}>
          <NumberFieldInput className="text-left" placeholder="To" />
        </NumberField>
      </Group>
    </div>
  );
}
