import { Checkbox } from "@reg/coss/checkbox/checkbox";
import { Label } from "@reg/coss/label/label";

export function Checkbox2() {
  return (
    <Label>
      <Checkbox defaultChecked disabled />
      Accept terms and conditions
    </Label>
  );
}
