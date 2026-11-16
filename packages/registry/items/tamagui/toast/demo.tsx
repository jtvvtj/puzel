import { useEffect } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Toast, toast, XStack } from 'tamagui'

function Botones() {
  // un toast al montar para que la vista previa lo muestre
  useEffect(() => {
    const t = setTimeout(() => toast('Pedido #4821 confirmado', { description: 'Llega mañana entre 10:00 y 14:00.' }), 300)
    return () => clearTimeout(t)
  }, [])
  return (
    <XStack gap={8} flexWrap="wrap" justifyContent="center">
      <Button theme="accent" onPress={() => toast('Cambios guardados', { description: 'Tu perfil se actualizó.' })}>
        Guardar
      </Button>
      <Button
        variant="outlined"
        onPress={() =>
          toast('Mensaje archivado', {
            action: { label: 'Deshacer', onClick: () => toast('Mensaje restaurado') },
          })
        }
      >
        Archivar
      </Button>
    </XStack>
  )
}

export default function TamaguiToastDemo() {
  return (
    <TamaguiRoot fullHeight surface alignItems="center" justifyContent="center">
      <Toast position="bottom-center" duration={6000}>
        <Botones />
        <Toast.Viewport>
          <Toast.List />
        </Toast.Viewport>
      </Toast>
    </TamaguiRoot>
  )
}
