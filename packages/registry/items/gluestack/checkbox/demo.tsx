import { View } from 'react-native-web'
import { Checkbox, CheckboxGroup } from '@reg/gluestack/checkbox/checkbox'
import { Text } from '@reg/gluestack/text/text'

export default function CheckboxDemo() {
  return (
    <View style={{ gap: 12, width: 280 }}>
      <Text bold>Notificaciones</Text>
      <CheckboxGroup defaultValue={['pedidos', 'ofertas']}>
        <Checkbox value="pedidos" label="Estado de mis pedidos" />
        <Checkbox value="ofertas" label="Ofertas y descuentos" />
        <Checkbox value="news" label="Boletín semanal" />
      </CheckboxGroup>
      <Checkbox label="Acepto los términos" isInvalid />
      <Checkbox label="Opción deshabilitada" isDisabled defaultIsChecked />
    </View>
  )
}
