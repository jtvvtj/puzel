import { useState } from "react";
import { Button } from "@reg/cnippet/button/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@reg/cnippet/field/field";
import { Form } from "@reg/cnippet/form/form";
import { Input } from "@reg/cnippet/input/input";

export default function FormDemo() {
  const [enviado, setEnviado] = useState<string | null>(null);

  return (
    <Form
      className="max-w-72"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setEnviado(String(data.get("email") ?? ""));
      }}
    >
      <Field name="nombre">
        <FieldLabel>Nombre</FieldLabel>
        <Input placeholder="María López" required />
        <FieldError>Ingresa tu nombre.</FieldError>
      </Field>
      <Field name="email">
        <FieldLabel>Correo electrónico</FieldLabel>
        <Input type="email" placeholder="maria@ejemplo.com" required />
        <FieldDescription>Te enviaremos la confirmación aquí.</FieldDescription>
        <FieldError>Ingresa un correo válido.</FieldError>
      </Field>
      <Button type="submit">Crear cuenta</Button>
      {enviado && (
        <p className="text-muted-foreground text-sm">Listo, revisa {enviado}.</p>
      )}
    </Form>
  );
}
