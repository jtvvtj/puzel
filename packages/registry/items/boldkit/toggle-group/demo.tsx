import { Bold, Italic, Underline } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@reg/boldkit/toggle-group/toggle-group'

export default function Demo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <ToggleGroup type="multiple" defaultValue={['bold']} aria-label="Formato de texto">
        <ToggleGroupItem value="bold" aria-label="Negrita">
          <Bold className="h-4 w-4" />
        </ToggleGroupItem>
        <ToggleGroupItem value="italic" aria-label="Cursiva">
          <Italic className="h-4 w-4" />
        </ToggleGroupItem>
        <ToggleGroupItem value="underline" aria-label="Subrayado">
          <Underline className="h-4 w-4" />
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup type="single" defaultValue="mes" aria-label="Periodo">
        <ToggleGroupItem value="dia">Día</ToggleGroupItem>
        <ToggleGroupItem value="semana">Semana</ToggleGroupItem>
        <ToggleGroupItem value="mes">Mes</ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}
