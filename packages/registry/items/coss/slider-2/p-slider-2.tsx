import { Field, FieldLabel } from "@reg/coss/field/field";
import { Slider, SliderValue } from "@reg/coss/slider/slider";

export function Slider2({
  label = "Opacidad",
  defaultValue = 50,
}: {
  label?: string;
  defaultValue?: number;
}) {
  return (
    <Field>
      <Slider defaultValue={defaultValue}>
        <div className="mb-2 flex items-center justify-between gap-1">
          <FieldLabel className="font-medium text-sm">{label}</FieldLabel>
          <SliderValue />
        </div>
      </Slider>
    </Field>
  );
}
