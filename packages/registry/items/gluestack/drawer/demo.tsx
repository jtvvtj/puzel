import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Drawer, DrawerBody, DrawerCloseButton, DrawerFooter, DrawerHeader, DrawerTitle } from '@reg/gluestack/drawer/drawer'
import { Avatar } from '@reg/gluestack/avatar/avatar'
import { Button } from '@reg/gluestack/button/button'
import { Text } from '@reg/gluestack/text/text'
import { useGsTheme } from '@reg/gluestack/box/tokens'

const SECCIONES = ['Inicio', 'Mis pedidos', 'Favoritos', 'Direcciones', 'Métodos de pago', 'Ayuda']

export default function DrawerDemo() {
  const c = useGsTheme()
  const [open, setOpen] = useState(true)
  const [activa, setActiva] = useState('Mis pedidos')
  return (
    <View style={{ position: 'relative', width: 360, height: 480, alignItems: 'center', justifyContent: 'center', borderRadius: 20, overflow: 'hidden' }}>
      <Button variant="outline" onPress={() => setOpen(true)}>Abrir menú</Button>
      <Drawer isOpen={open} onClose={() => setOpen(false)} anchor="left" size="lg">
        <DrawerHeader>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <Avatar name="Valentina Soto" size="sm" />
            <View style={{ flex: 1 }}>
              <DrawerTitle>Valentina Soto</DrawerTitle>
              <Text size="xs" muted>valentina@correo.cl</Text>
            </View>
          </View>
          <DrawerCloseButton />
        </DrawerHeader>
        <DrawerBody>
          {SECCIONES.map((s) => (
            <Pressable
              key={s}
              onPress={() => setActiva(s)}
              style={{ paddingHorizontal: 12, paddingVertical: 11, borderRadius: 10, backgroundColor: activa === s ? c.accent : 'transparent' }}
            >
              <Text size="sm" bold={activa === s}>{s}</Text>
            </Pressable>
          ))}
        </DrawerBody>
        <DrawerFooter>
          <Button variant="outline" fullWidth onPress={() => setOpen(false)}>Cerrar sesión</Button>
        </DrawerFooter>
      </Drawer>
    </View>
  )
}
