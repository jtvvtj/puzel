"use client";

import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@reg/coss/radio-group/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@reg/coss/segmented-control/segmented-control";

export function RadioGroup7() {
  return (
    <SegmentedControl
      aria-label="Billing period"
      render={<RadioGroupPrimitive defaultValue="monthly" />}
      size="sm"
    >
      <SegmentedControlItem
        className="grow"
        render={<RadioPrimitive.Root value="monthly" />}
      >
        Monthly
      </SegmentedControlItem>
      <SegmentedControlItem
        className="grow"
        render={<RadioPrimitive.Root value="yearly" />}
      >
        Yearly
      </SegmentedControlItem>
    </SegmentedControl>
  );
}
