import { useState } from 'react'
import { View } from 'react-native-web'
import { BottomSheet, BottomSheetItem, BottomSheetItemText, BottomSheetTitle } from '@reg/gluestack/bottomsheet/bottomsheet'
import { Button } from '@reg/gluestack/button/button'
import { Text } from '@reg/gluestack/text/text'

const CIUDADES = [
  ['Santiago', '12 restaurantes'],
  ['Valparaíso', '8 restaurantes'],
  ['Concepción', '5 restaurantes'],
  ['La Serena', '4 restaurantes'],
]

export default function BottomSheetDemo() {
  const [open, setOpen] = useState(true)
  const [ciudad, setCiudad] = useState('Santiago')
  return (
    <View style={{ position: 'relative', width: 360, height: 480, alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 20, overflow: 'hidden' }}>
      <Text size="sm" muted>Entregando en {ciudad}</Text>
      <Button variant="outline" onPress={() => setOpen(true)}>Cambiar ciudad</Button>
      <BottomSheet isOpen={open} onClose={() => setOpen(false)} snapPoints={[55, 90]}>
        <BottomSheetTitle>Elige tu ciudad</BottomSheetTitle>
        {CIUDADES.map(([nombre, detalle]) => (
          <BottomSheetItem key={nombre} onPress={() => setCiudad(nombre!)}>
            <BottomSheetItemText>{nombre}</BottomSheetItemText>
            <Text size="xs" muted>{detalle}</Text>
          </BottomSheetItem>
        ))}
      </BottomSheet>
    </View>
  )
}
