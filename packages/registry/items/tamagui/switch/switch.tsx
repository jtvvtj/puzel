import { useEffect, useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Label, Switch, XStack } from 'tamagui'

export type TamaguiSwitchProps = {
  label?: string
  checked?: boolean
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
}

/** Switch de Tamagui con Label. */
export function TamaguiSwitch({ label = 'Notificaciones', checked = true, size = 'md', disabled = false }: TamaguiSwitchProps) {
  const [on, setOn] = useState(checked)
  useEffect(() => setOn(checked), [checked])
  return (
    <TamaguiRoot alignItems="center">
      <XStack alignItems="center" gap={12}>
        <Label htmlFor="tg-switch" color="color">
          {label}
        </Label>
        <Switch id="tg-switch" size={size} checked={on} onCheckedChange={setOn} disabled={disabled}>
          <Switch.Thumb />
        </Switch>
      </XStack>
    </TamaguiRoot>
  )
}
