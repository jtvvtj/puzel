import { View } from 'react-native-web'
import { ToggleGroup, ToggleGroupItem } from '@reg/rn-reusables/toggle-group/toggle-group'
import { Text } from '@reg/rn-reusables/text/text'

export default function ToggleGroupDemo() {
  return (
    <View style={{ gap: 14, padding: 8 }}>
      <Text variant="small">Periodo</Text>
      <ToggleGroup defaultValue={['semana']}>
        <ToggleGroupItem value="dia">Día</ToggleGroupItem>
        <ToggleGroupItem value="semana">Semana</ToggleGroupItem>
        <ToggleGroupItem value="mes">Mes</ToggleGroupItem>
        <ToggleGroupItem value="anio">Año</ToggleGroupItem>
      </ToggleGroup>
      <Text variant="small">Filtros (múltiple)</Text>
      <ToggleGroup type="multiple" variant="default" defaultValue={['wifi', 'mascotas']}>
        <ToggleGroupItem value="wifi">Wi‑Fi</ToggleGroupItem>
        <ToggleGroupItem value="mascotas">Mascotas</ToggleGroupItem>
        <ToggleGroupItem value="piscina">Piscina</ToggleGroupItem>
      </ToggleGroup>
    </View>
  )
}
