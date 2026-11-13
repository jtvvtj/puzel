import { View } from 'react-native-web'
import { Select } from '@reg/gluestack/select/select'
import { Text } from '@reg/gluestack/text/text'

export default function SelectDemo() {
  return (
    <View style={{ width: 300, height: 300, gap: 8 }}>
      <Text bold size="sm">País de envío</Text>
      <Select defaultValue="co" defaultOpen />
    </View>
  )
}
