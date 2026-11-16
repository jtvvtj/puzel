import { useEffect, useState } from 'react'
import { Checkbox } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperCheckboxProps = {
  label?: string
  checked?: boolean
  disabled?: boolean
  position?: 'leading' | 'trailing'
}

/** Checkbox.Item de React Native Paper (casilla + etiqueta). */
export function PaperCheckbox({ label = 'Acepto los términos y condiciones', checked = true, disabled = false, position = 'leading' }: PaperCheckboxProps) {
  const [on, setOn] = useState(checked)
  useEffect(() => setOn(checked), [checked])
  return (
    <PaperRoot>
      <Checkbox.Item
        label={label}
        status={on ? 'checked' : 'unchecked'}
        onPress={() => setOn((v) => !v)}
        disabled={disabled}
        position={position}
        mode="android"
      />
    </PaperRoot>
  )
}
