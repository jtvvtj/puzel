import { AlignCenter, AlignLeft, AlignRight } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from './toggle-group'

export default function Demo() {
  return (
    <div className="p-6">
      <ToggleGroup type="single" defaultValue="left" variant="outline">
        <ToggleGroupItem value="left" aria-label="Alinear a la izquierda"><AlignLeft /></ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Centrar"><AlignCenter /></ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Alinear a la derecha"><AlignRight /></ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}
