"use client";

import { CircleAlertIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardPanel,
  CardTitle,
} from "@reg/coss/card/card";
import { Field, FieldLabel } from "@reg/coss/field/field";
import { Form } from "@reg/coss/form/form";
import { Input } from "@reg/coss/input/input";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@reg/coss/select/select";

const frameworkOptions = [
  { label: "Next.js", value: "next" },
  { label: "Vite", value: "vite" },
  { label: "Remix", value: "remix" },
  { label: "Astro", value: "astro" },
];

export function Card1({
  title = "Crear proyecto",
  description = "Despliega tu nuevo proyecto en un clic.",
  buttonLabel = "Desplegar",
  note = "Esto tardará unos segundos en completarse.",
}: {
  title?: string;
  description?: string;
  buttonLabel?: string;
  note?: string;
}) {
  return (
    <Card className="w-full max-w-xs">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardPanel>
        <Form
          className="flex w-full flex-col gap-4"
          onSubmit={(event) => event.preventDefault()}
        >
          <Field>
            <FieldLabel>Nombre</FieldLabel>
            <Input placeholder="Nombre de tu proyecto" type="text" />
          </Field>
          <Field>
            <FieldLabel>Framework</FieldLabel>
            <Select defaultValue="next" items={frameworkOptions}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectPopup>
                {frameworkOptions.map(({ label, value }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>
          </Field>
          <Button className="w-full" type="submit">
            {buttonLabel}
          </Button>
        </Form>
      </CardPanel>
      <CardFooter>
        <div className="flex gap-1 text-muted-foreground text-xs">
          <CircleAlertIcon className="size-3 h-lh shrink-0" />
          <p>{note}</p>
        </div>
      </CardFooter>
    </Card>
  );
}
