import { View } from 'react-native-web'
import { FAB } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperFabDemo() {
  return (
    <PaperRoot style={{ gap: 16, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <FAB icon="plus" size="small" onPress={() => {}} accessibilityLabel="Agregar" />
        <FAB icon="pencil" variant="secondary" onPress={() => {}} accessibilityLabel="Editar" />
        <FAB icon="camera" size="large" variant="tertiary" onPress={() => {}} accessibilityLabel="Foto" />
      </View>
      <FAB icon="send" label="Enviar mensaje" onPress={() => {}} />
      <FAB icon="download" label="Descargando…" variant="surface" loading onPress={() => {}} />
    </PaperRoot>
  )
}
