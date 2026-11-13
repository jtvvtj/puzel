import { Label } from "@reg/coss/label/label";
import { Radio, RadioGroup } from "@reg/coss/radio-group/radio-group";

export function RadioGroup1() {
  return (
    <RadioGroup defaultValue="next">
      <Label>
        <Radio value="next" /> Next.js
      </Label>
      <Label>
        <Radio value="vite" /> Vite
      </Label>
      <Label>
        <Radio value="astro" /> Astro
      </Label>
    </RadioGroup>
  );
}
