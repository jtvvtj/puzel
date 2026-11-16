import { View } from 'react-native-web'
import { Button, IconButton } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperButtonDemo() {
  return (
    <PaperRoot style={{ gap: 12, padding: 8 }}>
      <Button mode="contained" icon="send">Enviar mensaje</Button>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button mode="contained-tonal">Tonal</Button>
        <Button mode="outlined">Contorno</Button>
        <Button mode="elevated">Elevado</Button>
        <Button mode="text">Texto</Button>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button mode="contained" loading>Guardando</Button>
        <Button mode="outlined" disabled>Deshabilitado</Button>
        <IconButton icon="heart-outline" mode="outlined" accessibilityLabel="Me gusta" />
        <IconButton icon="share-variant" mode="contained-tonal" accessibilityLabel="Compartir" />
      </View>
    </PaperRoot>
  )
}
