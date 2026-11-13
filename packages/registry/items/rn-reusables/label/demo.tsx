import { View } from 'react-native-web'
import { Label } from '@reg/rn-reusables/label/label'
import { Checkbox } from '@reg/rn-reusables/checkbox/checkbox'

export default function LabelDemo() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8 }}>
      <Checkbox defaultChecked />
      <Label>Acepto los términos y condiciones</Label>
    </View>
  )
}
