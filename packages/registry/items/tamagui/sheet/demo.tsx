import { useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Separator, Sheet, Text, XStack, YStack } from 'tamagui'

const OPCIONES = [
  { titulo: 'Estándar', detalle: 'Llega mañana', precio: 'Gratis' },
  { titulo: 'Express', detalle: 'Hoy antes de las 20:00', precio: '$3.990' },
  { titulo: 'Retiro en tienda', detalle: 'Mall Plaza Egaña', precio: 'Gratis' },
]

export default function TamaguiSheetDemo() {
  const [open, setOpen] = useState(true)
  const [sel, setSel] = useState('Express')
  return (
    <TamaguiRoot fullHeight surface alignItems="center" justifyContent="center" gap={8}>
      <Text fontSize={14} color="color-11">
        Envío: {sel}
      </Text>
      <Button theme="accent" onPress={() => setOpen(true)}>
        Elegir envío
      </Button>
      <Sheet modal open={open} onOpenChange={setOpen} snapPoints={[55]} dismissOnSnapToBottom zIndex={100_000}>
        <Sheet.Overlay />
        <Sheet.Handle />
        <Sheet.Container>
          <Sheet.Background />
          <YStack padding={20} gap={8}>
            <Text fontSize={18} fontWeight="700" color="color">
              Método de envío
            </Text>
            {OPCIONES.map((o, i) => (
              <YStack key={o.titulo}>
                {i > 0 ? <Separator /> : null}
                <XStack
                  paddingVertical={12}
                  alignItems="center"
                  justifyContent="space-between"
                  cursor="pointer"
                  onPress={() => {
                    setSel(o.titulo)
                    setOpen(false)
                  }}
                >
                  <YStack>
                    <Text fontSize={15} fontWeight={sel === o.titulo ? '700' : '500'} color="color">
                      {o.titulo}
                    </Text>
                    <Text fontSize={13} color="color-11">
                      {o.detalle}
                    </Text>
                  </YStack>
                  <Text fontSize={14} color="color">
                    {o.precio}
                  </Text>
                </XStack>
              </YStack>
            ))}
          </YStack>
        </Sheet.Container>
      </Sheet>
    </TamaguiRoot>
  )
}
