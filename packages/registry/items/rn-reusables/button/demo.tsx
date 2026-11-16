import { View } from 'react-native-web'
import { Button } from '@reg/rn-reusables/button/button'

export default function ButtonDemo() {
  return (
    <View style={{ gap: 12, padding: 8 }}>
      <Button>Continuar</Button>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button variant="secondary">Secundario</Button>
        <Button variant="outline">Contorno</Button>
        <Button variant="ghost">Fantasma</Button>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button variant="destructive" size="sm">Eliminar</Button>
        <Button variant="link">Ver términos</Button>
        <Button size="lg" disabled>Deshabilitado</Button>
      </View>
    </View>
  )
}
