import { useState } from 'react'
import { SegmentedButtons, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperSegmentedDemo() {
  const [viaje, setViaje] = useState('auto')
  const [dias, setDias] = useState<string[]>(['lun', 'mie'])
  return (
    <PaperRoot style={{ gap: 16 }}>
      <Text variant="titleSmall">Medio de transporte</Text>
      <SegmentedButtons
        value={viaje}
        onValueChange={setViaje}
        buttons={[
          { value: 'pie', label: 'A pie', icon: 'map-marker' },
          { value: 'bici', label: 'Bici', icon: 'bike' },
          { value: 'auto', label: 'Auto', icon: 'car' },
        ]}
      />
      <Text variant="titleSmall">Días de entrenamiento</Text>
      <SegmentedButtons
        multiSelect
        value={dias}
        onValueChange={setDias}
        density="small"
        buttons={['lun', 'mar', 'mie', 'jue', 'vie'].map((d) => ({ value: d, label: d[0]!.toUpperCase() + d.slice(1), showSelectedCheck: true }))}
      />
    </PaperRoot>
  )
}
