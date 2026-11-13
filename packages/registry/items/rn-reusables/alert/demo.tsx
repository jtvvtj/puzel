import { View } from 'react-native-web'
import { Alert } from '@reg/rn-reusables/alert/alert'

export default function AlertDemo() {
  return (
    <View style={{ gap: 12, padding: 8, width: '100%' }}>
      <Alert title="¡Pedido confirmado!" description="Te avisaremos cuando tu pedido salga a reparto." icon="✓" />
      <Alert variant="destructive" title="Pago rechazado" description="Revisa los datos de tu tarjeta e inténtalo nuevamente." icon="⚠" />
    </View>
  )
}
