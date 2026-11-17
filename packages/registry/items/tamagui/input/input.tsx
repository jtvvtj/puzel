import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Input, Label, Text, YStack } from 'tamagui'

export type TamaguiInputProps = {
  label?: string
  placeholder?: string
  helper?: string
  size?: 'sm' | 'md' | 'lg'
  secure?: boolean
  disabled?: boolean
}

/** Input de Tamagui con Label y texto de ayuda. */
export function TamaguiInput({
  label = 'Correo electrónico',
  placeholder = 'nombre@correo.com',
  helper = 'Nunca compartiremos tu correo.',
  size = 'md',
  secure = false,
  disabled = false,
}: TamaguiInputProps) {
  return (
    <TamaguiRoot>
      <YStack gap={6}>
        <Label htmlFor="tg-input" color="color">
          {label}
        </Label>
        <Input id="tg-input" size={size} placeholder={placeholder} secureTextEntry={secure} disabled={disabled} />
        {helper ? (
          <Text fontSize={12} color="color-11">
            {helper}
          </Text>
        ) : null}
      </YStack>
    </TamaguiRoot>
  )
}
