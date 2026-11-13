import { Checkbox } from "@reg/coss/checkbox/checkbox";
import { CheckboxGroup } from "@reg/coss/checkbox-group/checkbox-group";
import { Label } from "@reg/coss/label/label";

export function CheckboxGroup2() {
  return (
    <CheckboxGroup aria-label="Select frameworks" defaultValue={["next"]}>
      <Label>
        <Checkbox value="next" />
        Next.js
      </Label>
      <Label>
        <Checkbox disabled value="vite" />
        Vite
      </Label>
      <Label>
        <Checkbox value="astro" />
        Astro
      </Label>
    </CheckboxGroup>
  );
}
