import { useEffect, useState } from 'react'
import { RadioButton } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperRadioGroupProps = {
  /** opciones separadas por coma */
  options?: string
  value?: string
}

/** Grupo de RadioButton.Item de React Native Paper. */
export function PaperRadioGroup({ options = 'Retiro en tienda, Despacho a domicilio, Punto de retiro', value = 'Despacho a domicilio' }: PaperRadioGroupProps) {
  const list = options.split(',').map((o) => o.trim()).filter(Boolean)
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  return (
    <PaperRoot>
      <RadioButton.Group value={v} onValueChange={setV}>
        {list.map((o) => (
          <RadioButton.Item key={o} label={o} value={o} mode="android" />
        ))}
      </RadioButton.Group>
    </PaperRoot>
  )
}
