import { View } from 'react-native-web'
import { Link } from '@reg/gluestack/link/link'
import { Text } from '@reg/gluestack/text/text'

export default function LinkDemo() {
  return (
    <View style={{ gap: 12, width: 300 }}>
      <Text size="sm" muted>Al continuar aceptas nuestras políticas.</Text>
      <Link>Ver términos y condiciones</Link>
      <Link href="https://gluestack.io" isExternal>Documentación de gluestack</Link>
      <Link color="#16a34a">¿Olvidaste tu contraseña?</Link>
    </View>
  )
}
