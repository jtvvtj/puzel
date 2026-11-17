import { useEffect, useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Label, RadioGroup, XStack } from 'tamagui'

export type TamaguiRadioGroupProps = {
  /** opciones separadas por coma */
  options?: string
  value?: string
  size?: 'sm' | 'md' | 'lg'
  horizontal?: boolean
}

/** RadioGroup de Tamagui (Item + Indicator) con etiquetas. */
export function TamaguiRadioGroup({ options = 'Tarjeta de crédito, Transferencia, Efectivo', value = 'Transferencia', size = 'md', horizontal = false }: TamaguiRadioGroupProps) {
  const list = options.split(',').map((o) => o.trim()).filter(Boolean)
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  return (
    <TamaguiRoot alignItems="center">
      <RadioGroup value={v} onValueChange={setV} orientation={horizontal ? 'horizontal' : 'vertical'} aria-label="Medio de pago" gap={10} flexDirection={horizontal ? 'row' : 'column'}>
        {list.map((o, i) => (
          <XStack key={o} alignItems="center" gap={10}>
            <RadioGroup.Item id={`tg-radio-${i}`} value={o} size={size}>
              <RadioGroup.Indicator />
            </RadioGroup.Item>
            <Label htmlFor={`tg-radio-${i}`} color="color">
              {o}
            </Label>
          </XStack>
        ))}
      </RadioGroup>
    </TamaguiRoot>
  )
}
