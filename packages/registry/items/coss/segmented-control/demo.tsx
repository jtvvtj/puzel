import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@reg/coss/radio-group/radio-group";

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@reg/coss/segmented-control/segmented-control";

export default function SegmentedControlDemo() {
  return (
    <SegmentedControl
      aria-label="Periodo de facturación"
      render={<RadioGroupPrimitive defaultValue="mensual" />}
      className="w-72"
    >
      <SegmentedControlItem className="grow" render={<RadioPrimitive.Root value="mensual" />}>
        Mensual
      </SegmentedControlItem>
      <SegmentedControlItem className="grow" render={<RadioPrimitive.Root value="anual" />}>
        Anual
      </SegmentedControlItem>
      <SegmentedControlItem className="grow" render={<RadioPrimitive.Root value="vitalicio" />}>
        Vitalicio
      </SegmentedControlItem>
    </SegmentedControl>
  );
}
