import { View } from 'react-native-web'
import { VStack } from '@reg/gluestack/vstack/vstack'
import { Text } from '@reg/gluestack/text/text'

const rows = [
  ['Pedido #1042', 'Entregado', '#16a34a'],
  ['Pedido #1043', 'En camino', '#0284c7'],
  ['Pedido #1044', 'Preparando', '#d97706'],
] as const

export default function VStackDemo() {
  return (
    <VStack space="sm" style={{ width: 300 }}>
      {rows.map(([t, s, col]) => (
        <View key={t} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(127,127,127,0.25)' }}>
          <Text bold size="sm">{t}</Text>
          <Text size="xs" bold color={col}>{s}</Text>
        </View>
      ))}
    </VStack>
  )
}
