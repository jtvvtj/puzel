"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@reg/coss/button/button";
import { Field, FieldDescription } from "@reg/coss/field/field";
import { Fieldset, FieldsetLegend } from "@reg/coss/fieldset/fieldset";
import { Form } from "@reg/coss/form/form";
import { Slider, SliderValue } from "@reg/coss/slider/slider";

export function Slider23() {
  const [loading, setLoading] = useState<boolean>(false);
  const [value, setValue] = useState<number | readonly number[]>([25, 75]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    setLoading(false);
    const volumes = formData.getAll("volume");
    alert(`Volume: ${volumes.join(", ")}`);
  };

  return (
    <Form className="flex w-full flex-col gap-4" onSubmit={onSubmit}>
      <Fieldset className="flex w-full flex-col items-stretch gap-3">
        <Field>
          <Slider
            getAriaLabel={(index) =>
              index === 0 ? "Minimum volume" : "Maximum volume"
            }
            name="volume"
            onValueChange={setValue}
            value={value}
          >
            <div className="mb-2 flex items-center justify-between gap-1">
              <FieldsetLegend>Volume</FieldsetLegend>
              <SliderValue />
            </div>
          </Slider>
          <FieldDescription>Choose a value between 0 and 100</FieldDescription>
        </Field>
      </Fieldset>
      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}
