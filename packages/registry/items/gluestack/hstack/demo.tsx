import { View } from 'react-native-web'
import { HStack } from '@reg/gluestack/hstack/hstack'
import { Text } from '@reg/gluestack/text/text'

const colors = ['#0ea5e9', '#6366f1', '#a855f7', '#ec4899']

export default function HStackDemo() {
  return (
    <View style={{ gap: 16 }}>
      <HStack space="md">
        {colors.map((c, i) => (
          <View key={c} style={{ width: 56, height: 56, borderRadius: 12, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
            <Text bold color="#fff">{i + 1}</Text>
          </View>
        ))}
      </HStack>
      <HStack space="xs" reversed>
        {colors.map((c, i) => (
          <View key={c} style={{ width: 40, height: 40, borderRadius: 999, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
            <Text size="sm" bold color="#fff">{i + 1}</Text>
          </View>
        ))}
      </HStack>
    </View>
  )
}
