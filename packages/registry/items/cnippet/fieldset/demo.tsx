import { Field, FieldLabel } from "@reg/cnippet/field/field";
import { Fieldset, FieldsetLegend } from "@reg/cnippet/fieldset/fieldset";
import { Input } from "@reg/cnippet/input/input";

export default function FieldsetDemo() {
  return (
    <Fieldset>
      <FieldsetLegend>Datos de facturación</FieldsetLegend>
      <Field>
        <FieldLabel>Razón social</FieldLabel>
        <Input placeholder="Comercial Andina S.A." />
      </Field>
      <Field>
        <FieldLabel>RUT / NIF</FieldLabel>
        <Input placeholder="76.123.456-7" />
      </Field>
      <Field>
        <FieldLabel>Dirección</FieldLabel>
        <Input placeholder="Av. Providencia 1234, Santiago" />
      </Field>
    </Fieldset>
  );
}
