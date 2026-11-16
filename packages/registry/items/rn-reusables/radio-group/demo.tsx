import { View } from 'react-native-web'
import { RadioGroup, RadioGroupItem } from '@reg/rn-reusables/radio-group/radio-group'
import { Text } from '@reg/rn-reusables/text/text'

export default function RadioGroupDemo() {
  return (
    <View style={{ gap: 12, padding: 8 }}>
      <Text variant="large">Método de envío</Text>
      <RadioGroup defaultValue="express">
        <RadioGroupItem value="standard" label="Estándar · 3 a 5 días" />
        <RadioGroupItem value="express" label="Express · mañana" />
        <RadioGroupItem value="pickup" label="Retiro en tienda" />
      </RadioGroup>
    </View>
  )
}
