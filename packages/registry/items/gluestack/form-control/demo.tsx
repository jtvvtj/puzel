import { View } from 'react-native-web'
import { FormControl } from '@reg/gluestack/form-control/form-control'

export default function FormControlDemo() {
  return (
    <View style={{ width: 320, gap: 18 }}>
      <FormControl label="Nombre completo" placeholder="Ana María Gómez" helperText="Como aparece en tu documento." />
      <FormControl label="Correo electrónico" placeholder="ana@correo" isInvalid errorText="Falta el dominio (ej. @gmail.com)." />
      <FormControl label="Contraseña" type="password" placeholder="••••••••" helperText="Mínimo 8 caracteres, una mayúscula y un número." />
    </View>
  )
}
