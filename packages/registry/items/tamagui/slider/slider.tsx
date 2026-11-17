import { useEffect, useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Slider, Text, XStack } from 'tamagui'

export type TamaguiSliderProps = {
  label?: string
  value?: number
  max?: number
  step?: number
  size?: 'sm' | 'md' | 'lg'
}

/** Slider de Tamagui (Track + TrackActive + Thumb) con valor visible. */
export function TamaguiSlider({ label = 'Volumen', value = 60, max = 100, step = 1, size = 'md' }: TamaguiSliderProps) {
  const [v, setV] = useState([value])
  useEffect(() => setV([value]), [value])
  return (
    <TamaguiRoot gap={12}>
      <XStack justifyContent="space-between">
        <Text fontSize={14} color="color">
          {label}
        </Text>
        <Text fontSize={14} color="color-11">
          {v[0]}
        </Text>
      </XStack>
      <Slider size={size} value={v} onValueChange={setV} max={max} step={step}>
        <Slider.Track>
          <Slider.TrackActive />
        </Slider.Track>
        <Slider.Thumb index={0} circular aria-label={label} />
      </Slider>
    </TamaguiRoot>
  )
}
