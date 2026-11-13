import { View } from 'react-native-web'
import { Toggle } from '@reg/rn-reusables/toggle/toggle'
import { Text } from '@reg/rn-reusables/text/text'

export default function ToggleDemo() {
  return (
    <View style={{ flexDirection: 'row', gap: 8, padding: 8 }}>
      <Toggle defaultPressed>
        <Text style={{ fontWeight: '800' }}>N</Text>
      </Toggle>
      <Toggle>
        <Text style={{ fontStyle: 'italic' }}>K</Text>
      </Toggle>
      <Toggle variant="outline">
        <Text style={{ textDecorationLine: 'underline' }}>S</Text>
      </Toggle>
    </View>
  )
}
