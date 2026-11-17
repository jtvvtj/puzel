import { useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Separator, Switch, Text, XStack, YStack } from 'tamagui'

type FilaProps = { id: string; titulo: string; detalle: string; checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean }

function Fila({ id, titulo, detalle, checked, onChange, disabled }: FilaProps) {
  return (
    <XStack alignItems="center" gap={16} paddingVertical={12}>
      <YStack flex={1}>
        <Text fontSize={15} fontWeight="600" color="color">
          {titulo}
        </Text>
        <Text fontSize={13} color="color-11">
          {detalle}
        </Text>
      </YStack>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={titulo}>
        <Switch.Thumb />
      </Switch>
    </XStack>
  )
}

export default function TamaguiSwitchDemo() {
  const [push, setPush] = useState(true)
  const [correo, setCorreo] = useState(false)
  return (
    <TamaguiRoot surface paddingHorizontal={16} borderRadius={16} borderWidth={1} borderColor="border-color">
      <Fila id="sw-push" titulo="Notificaciones push" detalle="Pedidos y mensajes" checked={push} onChange={setPush} />
      <Separator />
      <Fila id="sw-correo" titulo="Resumen semanal" detalle="Cada lunes en tu correo" checked={correo} onChange={setCorreo} />
      <Separator />
      <Fila id="sw-beta" titulo="Funciones beta" detalle="Disponible pronto" checked={false} disabled />
    </TamaguiRoot>
  )
}
