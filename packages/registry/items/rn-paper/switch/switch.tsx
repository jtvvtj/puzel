import { useEffect, useState } from 'react'
import { View } from 'react-native-web'
import { Switch, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperSwitchProps = {
  label?: string
  value?: boolean
  disabled?: boolean
  color?: string
}

/** Switch de React Native Paper con etiqueta. */
export function PaperSwitch({ label = 'Modo avión', value = true, disabled = false, color }: PaperSwitchProps) {
  const [on, setOn] = useState(value)
  useEffect(() => setOn(value), [value])
  return (
    <PaperRoot>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingVertical: 8 }}>
        <Text variant="bodyLarge">{label}</Text>
        <Switch value={on} onValueChange={setOn} disabled={disabled} color={color || undefined} />
      </View>
    </PaperRoot>
  )
}
