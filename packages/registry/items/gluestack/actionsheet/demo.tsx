import { useState } from 'react'
import { View } from 'react-native-web'
import { Actionsheet } from '@reg/gluestack/actionsheet/actionsheet'
import { Button } from '@reg/gluestack/button/button'

export default function ActionsheetDemo() {
  const [open, setOpen] = useState(true)
  return (
    <View style={{ position: 'relative', width: 360, height: 440, alignItems: 'center', justifyContent: 'center', borderRadius: 20, overflow: 'hidden' }}>
      <Button variant="outline" onPress={() => setOpen(true)}>Más opciones</Button>
      <Actionsheet isOpen={open} onClose={() => setOpen(false)} title="Foto de perfil" items={[
        { label: 'Tomar foto', icon: '◉' },
        { label: 'Elegir de la galería', icon: '▦' },
        { label: 'Ver foto actual', icon: '⤢' },
        { label: 'Eliminar foto', icon: '✕', destructive: true },
      ]} />
    </View>
  )
}
