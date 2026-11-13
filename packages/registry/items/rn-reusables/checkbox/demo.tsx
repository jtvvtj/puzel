import { View } from 'react-native-web'
import { Checkbox } from '@reg/rn-reusables/checkbox/checkbox'
import { Text } from '@reg/rn-reusables/text/text'

export default function CheckboxDemo() {
  const tasks = [
    ['Comprar pan', true],
    ['Llamar al dentista', false],
    ['Pagar la cuenta de luz', false],
  ] as const
  return (
    <View style={{ gap: 12, padding: 8 }}>
      <Text variant="large">Tareas de hoy</Text>
      {tasks.map(([t, on]) => (
        <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Checkbox defaultChecked={on} />
          <Text variant="small">{t}</Text>
        </View>
      ))}
    </View>
  )
}
