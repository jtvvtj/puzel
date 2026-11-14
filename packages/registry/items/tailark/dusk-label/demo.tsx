import { Label } from './label'

export default function Demo() {
  return (
    <div className="flex items-center gap-2 p-6">
      <input id="terminos" type="checkbox" className="size-4" />
      <Label htmlFor="terminos">Acepto los términos y condiciones</Label>
    </div>
  )
}
