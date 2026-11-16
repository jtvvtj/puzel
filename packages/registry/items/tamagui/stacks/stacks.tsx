import type { ReactNode } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Text, XStack, YStack } from 'tamagui'

export type TamaguiStackProps = {
  children?: ReactNode
  direction?: 'vertical' | 'horizontal'
  gap?: number
  padding?: number
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch'
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between'
  bordered?: boolean
  wrap?: boolean
}

function Placeholder() {
  return (
    <>
      {['Uno', 'Dos', 'Tres'].map((t) => (
        <YStack key={t} padding={12} borderRadius={8} backgroundColor="color-3" alignItems="center">
          <Text fontSize={14} color="color">
            {t}
          </Text>
        </YStack>
      ))}
    </>
  )
}

/** XStack / YStack de Tamagui: contenedor flex horizontal o vertical con gap, alineación y borde. */
export function TamaguiStack({ children, direction = 'vertical', gap = 12, padding = 16, align = 'stretch', justify = 'flex-start', bordered = true, wrap = false }: TamaguiStackProps) {
  const Stack = direction === 'horizontal' ? XStack : YStack
  return (
    <TamaguiRoot>
      <Stack
        gap={gap}
        padding={padding}
        alignItems={align}
        justifyContent={justify}
        flexWrap={wrap ? 'wrap' : 'nowrap'}
        borderRadius={12}
        {...(bordered ? { borderWidth: 1, borderColor: 'border-color' } : null)}
      >
        {children ?? <Placeholder />}
      </Stack>
    </TamaguiRoot>
  )
}
