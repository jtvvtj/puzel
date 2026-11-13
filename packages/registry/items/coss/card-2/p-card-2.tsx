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

export function Card2() {
  return (
    <Card className="w-full max-w-xs">
      <CardHeader>
        <CardTitle>Login to your account</CardTitle>
        <CardAction>
          <a
            className="text-muted-foreground text-sm leading-4.5 hover:underline"
            href="#"
          >
            Sign up
          </a>
        </CardAction>
      </CardHeader>
      <CardPanel>
        <Form
          className="flex w-full flex-col gap-4"
          onSubmit={(event) => event.preventDefault()}
        >
          <Field>
            <FieldLabel>Email</FieldLabel>
            <Input placeholder="Enter your email" type="email" />
          </Field>
          <Field>
            <FieldLabel>Password</FieldLabel>
            <Input placeholder="Enter your password" type="password" />
          </Field>
          <Button className="w-full" type="submit">
            Login
          </Button>
        </Form>
      </CardPanel>
    </Card>
  );
}
