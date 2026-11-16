import { View } from 'react-native-web'
import { Radio, RadioGroup } from '@reg/gluestack/radio/radio'
import { Text } from '@reg/gluestack/text/text'

export default function RadioDemo() {
  return (
    <View style={{ gap: 12, width: 280 }}>
      <Text bold>Método de envío</Text>
      <RadioGroup defaultValue="express" color="#4f46e5">
        <Radio value="standard" label="Estándar · 3 a 5 días" />
        <Radio value="express" label="Express · mañana" />
        <Radio value="retiro" label="Retiro en tienda" />
        <Radio value="drone" label="Dron (próximamente)" isDisabled />
      </RadioGroup>
    </View>
  )
}
