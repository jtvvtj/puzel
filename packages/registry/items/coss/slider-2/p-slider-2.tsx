import { Field, FieldLabel } from "@reg/coss/field/field";
import { Slider, SliderValue } from "@reg/coss/slider/slider";

export function Slider2() {
  return (
    <Field>
      <Slider defaultValue={50}>
        <div className="mb-2 flex items-center justify-between gap-1">
          <FieldLabel className="font-medium text-sm">Opacity</FieldLabel>
          <SliderValue />
        </div>
      </Slider>
    </Field>
  );
}
