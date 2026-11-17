import { useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Slider, Text, XStack, YStack } from 'tamagui'

const clp = (n: number) => `$${n.toLocaleString('es-CL')}`

export default function TamaguiSliderDemo() {
  const [rango, setRango] = useState([15000, 60000])
  const [brillo, setBrillo] = useState([70])
  return (
    <TamaguiRoot gap={28} padding={8}>
      <YStack gap={14}>
        <XStack justifyContent="space-between">
          <Text fontSize={14} fontWeight="600" color="color">
            Precio
          </Text>
          <Text fontSize={14} color="color-11">
            {`${clp(rango[0] ?? 0)} a ${clp(rango[1] ?? 0)}`}
          </Text>
        </XStack>
        <Slider value={rango} onValueChange={setRango} min={0} max={100000} step={5000} minStepsBetweenThumbs={1}>
          <Slider.Track>
            <Slider.TrackActive />
          </Slider.Track>
          <Slider.Thumb index={0} circular aria-label="Precio mínimo" />
          <Slider.Thumb index={1} circular aria-label="Precio máximo" />
        </Slider>
      </YStack>
      <YStack gap={14}>
        <XStack justifyContent="space-between">
          <Text fontSize={14} fontWeight="600" color="color">
            Brillo
          </Text>
          <Text fontSize={14} color="color-11">
            {`${brillo[0] ?? 0}%`}
          </Text>
        </XStack>
        <Slider size="lg" value={brillo} onValueChange={setBrillo} max={100} step={1}>
          <Slider.Track>
            <Slider.TrackActive />
          </Slider.Track>
          <Slider.Thumb index={0} circular aria-label="Brillo" />
        </Slider>
      </YStack>
    </TamaguiRoot>
  )
}
