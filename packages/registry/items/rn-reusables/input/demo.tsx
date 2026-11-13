import { View } from 'react-native-web'
import { Input } from '@reg/rn-reusables/input/input'
import { Label } from '@reg/rn-reusables/label/label'

export default function InputDemo() {
  return (
    <View style={{ gap: 14, padding: 8, width: '100%' }}>
      <View style={{ gap: 6 }}>
        <Label>Correo electrónico</Label>
        <Input placeholder="tu@correo.cl" keyboardType="email-address" />
      </View>
      <View style={{ gap: 6 }}>
        <Label>Contraseña</Label>
        <Input placeholder="••••••••" secureTextEntry />
      </View>
      <Input placeholder="Campo deshabilitado" editable={false} />
    </View>
  )
}
