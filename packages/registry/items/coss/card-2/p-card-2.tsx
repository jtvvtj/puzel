"use client";

import { Button } from "@reg/coss/button/button";
import {
  Card,
  CardAction,
  CardHeader,
  CardPanel,
  CardTitle,
} from "@reg/coss/card/card";
import { Field, FieldLabel } from "@reg/coss/field/field";
import { Form } from "@reg/coss/form/form";
import { Input } from "@reg/coss/input/input";

export function Card2({
  title = "Inicia sesión en tu cuenta",
  signUpLabel = "Regístrate",
  buttonLabel = "Entrar",
}: {
  title?: string;
  signUpLabel?: string;
  buttonLabel?: string;
}) {
  return (
    <Card className="w-full max-w-xs">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardAction>
          <a
            className="text-muted-foreground text-sm leading-4.5 hover:underline"
            href="#"
          >
            {signUpLabel}
          </a>
        </CardAction>
      </CardHeader>
      <CardPanel>
        <Form
          className="flex w-full flex-col gap-4"
          onSubmit={(event) => event.preventDefault()}
        >
          <Field>
            <FieldLabel>Correo electrónico</FieldLabel>
            <Input placeholder="tu@correo.com" type="email" />
          </Field>
          <Field>
            <FieldLabel>Contraseña</FieldLabel>
            <Input placeholder="Introduce tu contraseña" type="password" />
          </Field>
          <Button className="w-full" type="submit">
            {buttonLabel}
          </Button>
        </Form>
      </CardPanel>
    </Card>
  );
}
