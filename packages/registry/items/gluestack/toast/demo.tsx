import { useState } from 'react'
import { View } from 'react-native-web'
import { Toast } from '@reg/gluestack/toast/toast'

export default function ToastDemo() {
  const [hidden, setHidden] = useState<string[]>([])
  const close = (k: string) => () => setHidden((h) => [...h, k])
  return (
    <View style={{ width: 360, gap: 12 }}>
      {!hidden.includes('a') && <Toast onClose={close('a')} />}
      {!hidden.includes('b') && <Toast action="error" variant="solid" title="Pago rechazado" description="Tu banco no autorizó la transacción. Prueba con otra tarjeta." onClose={close('b')} />}
      {!hidden.includes('c') && <Toast action="warning" title="Batería baja" description="Conecta el dispositivo para no perder el seguimiento." onClose={close('c')} />}
      {!hidden.includes('d') && <Toast action="info" variant="solid" title="Nueva versión disponible" description="Actualiza para ver las mejoras de rendimiento." onClose={close('d')} />}
    </View>
  )
}
