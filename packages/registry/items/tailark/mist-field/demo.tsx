import { Field, FieldLabel, FieldDescription, FieldGroup, FieldSet, FieldLegend } from './field'

export default function Demo() {
  return (
    <form className="w-full max-w-sm p-6" onSubmit={(e) => e.preventDefault()}>
      <FieldSet>
        <FieldLegend>Datos de la cuenta</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="nombre">Nombre</FieldLabel>
            <input id="nombre" className="h-9 rounded-md border bg-transparent px-3 text-sm" placeholder="Lucía Martín" />
            <FieldDescription>Así te verán los demás miembros del equipo.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="correo">Correo</FieldLabel>
            <input id="correo" type="email" className="h-9 rounded-md border bg-transparent px-3 text-sm" placeholder="lucia@empresa.com" />
          </Field>
        </FieldGroup>
      </FieldSet>
    </form>
  )
}
