import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Toast, toast } from 'tamagui'

export type TamaguiToastProps = {
  title?: string
  description?: string
  buttonLabel?: string
  position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'
}

/** Toasts de Tamagui (API imperativa `toast()` + `<Toast>` con Viewport y List). */
export function TamaguiToast({
  title = 'Cambios guardados',
  description = 'Tu perfil se actualizó correctamente.',
  buttonLabel = 'Mostrar toast',
  position = 'bottom-center',
}: TamaguiToastProps) {
  return (
    <TamaguiRoot fullHeight surface alignItems="center" justifyContent="center">
      <Toast position={position} duration={4000}>
        <Button theme="accent" onPress={() => toast(title, { description })}>
          {buttonLabel}
        </Button>
        <Toast.Viewport>
          <Toast.List />
        </Toast.Viewport>
      </Toast>
    </TamaguiRoot>
  )
}
