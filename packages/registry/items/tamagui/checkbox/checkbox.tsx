import { useEffect, useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Checkbox, Label, Text, XStack } from 'tamagui'

export type TamaguiCheckboxProps = {
  label?: string
  checked?: boolean
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
}

/** Checkbox de Tamagui con Label e indicador ✓. */
export function TamaguiCheckbox({ label = 'Recordarme en este dispositivo', checked = true, size = 'md', disabled = false }: TamaguiCheckboxProps) {
  const [on, setOn] = useState(checked)
  useEffect(() => setOn(checked), [checked])
  return (
    <TamaguiRoot alignItems="center">
      <XStack alignItems="center" gap={10}>
        <Checkbox id="tg-checkbox" size={size} checked={on} onCheckedChange={(c) => setOn(c === true)} disabled={disabled}>
          <Checkbox.Indicator>
            <Text fontSize={12} fontWeight="700" color="color">
              ✓
            </Text>
          </Checkbox.Indicator>
        </Checkbox>
        <Label htmlFor="tg-checkbox" color="color">
          {label}
        </Label>
      </XStack>
    </TamaguiRoot>
  )
}
