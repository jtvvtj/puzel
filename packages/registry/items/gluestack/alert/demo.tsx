import { View } from 'react-native-web'
import { Alert } from '@reg/gluestack/alert/alert'

export default function AlertDemo() {
  return (
    <View style={{ gap: 10, width: 340 }}>
      <Alert action="success" title="Pago recibido" description="Tu suscripción se renovó correctamente." />
      <Alert action="warning" variant="accent" title="Batería baja" description="Conecta el cargador pronto." />
      <Alert action="error" variant="outline" title="Sin conexión" description="Revisa tu red e inténtalo de nuevo." />
      <Alert action="info" title="Nueva versión disponible" />
    </View>
  )
}
