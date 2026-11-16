import { Field, FieldCounter, FieldLabel } from "@reg/hextaui/field/field"
import { Textarea } from "@reg/hextaui/textarea/textarea"

export function TextareaCounter() {
  return (
    <Field className="w-full max-w-sm">
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel>Bio</FieldLabel>
        <FieldCounter />
      </div>
      <Textarea name="bio" maxLength={160} minRows={2} />
    </Field>
  )
}
