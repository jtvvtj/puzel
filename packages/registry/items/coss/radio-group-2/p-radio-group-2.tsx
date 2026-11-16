import { Label } from "@reg/coss/label/label";
import { Radio, RadioGroup } from "@reg/coss/radio-group/radio-group";

export function RadioGroup2() {
  return (
    <RadioGroup defaultValue="next">
      <Label>
        <Radio value="next" /> Next.js
      </Label>
      <Label>
        <Radio disabled value="vite" /> Vite (disabled)
      </Label>
      <Label>
        <Radio value="astro" /> Astro
      </Label>
    </RadioGroup>
  );
}
