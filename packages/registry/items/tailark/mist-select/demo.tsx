import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from './select'

export default function Demo() {
  return (
    <div className="p-6">
      <Select defaultValue="es">
        <SelectTrigger className="w-56">
          <SelectValue placeholder="Elige un idioma" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Idioma</SelectLabel>
            <SelectItem value="es">Español</SelectItem>
            <SelectItem value="en">Inglés</SelectItem>
            <SelectItem value="fr">Francés</SelectItem>
            <SelectItem value="pt">Portugués</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}
