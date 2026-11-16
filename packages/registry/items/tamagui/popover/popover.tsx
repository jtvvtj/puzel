import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Popover, Text, YStack } from 'tamagui'

export type TamaguiPopoverProps = {
  trigger?: string
  title?: string
  body?: string
  placement?: 'top' | 'bottom' | 'left' | 'right'
  open?: boolean
}

/** Popover de Tamagui con flecha, anclado a un botón. */
export function TamaguiPopover({
  trigger = 'Ver detalles',
  title = 'Despacho programado',
  body = 'Tu pedido llegará el jueves entre 10:00 y 14:00.',
  placement = 'bottom',
  open = true,
}: TamaguiPopoverProps) {
  return (
    <TamaguiRoot alignItems="center" minHeight={220} justifyContent={placement === 'top' ? 'flex-end' : 'flex-start'}>
      <Popover key={String(open)} defaultOpen={open} placement={placement} allowFlip>
        <Popover.Trigger asChild>
          <Button>{trigger}</Button>
        </Popover.Trigger>
        <Popover.Content borderWidth={1} borderColor="border-color" boxShadow="lg" maxWidth={260}>
          <Popover.Arrow borderWidth={1} borderColor="border-color" />
          <YStack gap={6} alignItems="flex-start">
            <Text fontSize={15} fontWeight="700" color="color">
              {title}
            </Text>
            <Text fontSize={13} lineHeight={18} color="color-11">
              {body}
            </Text>
          </YStack>
        </Popover.Content>
      </Popover>
    </TamaguiRoot>
  )
}
