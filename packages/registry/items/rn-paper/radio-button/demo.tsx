import { useState } from 'react'
import { View } from 'react-native-web'
import { RadioButton, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

const PLANES = [
  { value: 'mensual', label: 'Mensual', detalle: '$4.990 / mes' },
  { value: 'anual', label: 'Anual', detalle: '$49.900 / año · ahorra 2 meses' },
  { value: 'familiar', label: 'Familiar', detalle: '$7.990 / mes · hasta 5 personas' },
]

export default function PaperRadioDemo() {
  const [plan, setPlan] = useState('anual')
  return (
    <PaperRoot surface style={{ borderRadius: 16, paddingVertical: 8 }}>
      <Text variant="titleMedium" style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        Elige tu plan
      </Text>
      <RadioButton.Group value={plan} onValueChange={setPlan}>
        {PLANES.map((p) => (
          <View key={p.value} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
            <RadioButton value={p.value} />
            <View style={{ flex: 1, paddingVertical: 8 }}>
              <Text variant="bodyLarge" onPress={() => setPlan(p.value)}>
                {p.label}
              </Text>
              <Text variant="bodySmall" style={{ opacity: 0.7 }}>
                {p.detalle}
              </Text>
            </View>
          </View>
        ))}
      </RadioButton.Group>
    </PaperRoot>
  )
}
