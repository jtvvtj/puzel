/**
 * Tooltip — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 * Se abre al pasar el cursor (web) o al mantener presionado (nativo). El original usa
 * @rn-primitives/tooltip; aquí reutiliza las primitivas flotantes del Popover.
 */
import { useRef, type ReactNode } from 'react'
import { Pressable, type StyleProp, type TextStyle } from 'react-native-web'
import { FloatingContent, FloatingRoot, useFloating, type Side } from '@reg/rn-reusables/popover/popover'
import { Text } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

export type TooltipProps = { open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; children?: ReactNode; style?: StyleProp<TextStyle> }

export function Tooltip(props: TooltipProps) {
  return <FloatingRoot {...props} />
}

export function TooltipTrigger({ children, delayDuration = 150 }: { children?: ReactNode; delayDuration?: number }) {
  const { setOpen } = useFloating()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clear = () => {
    if (timer.current) clearTimeout(timer.current)
  }
  return (
    <Pressable
      onHoverIn={() => {
        clear()
        timer.current = setTimeout(() => setOpen(true), delayDuration)
      }}
      onHoverOut={() => {
        clear()
        setOpen(false)
      }}
      onLongPress={() => setOpen(true)}
      onPressOut={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
    </Pressable>
  )
}

export function TooltipContent({ side = 'top', sideOffset = 6, children, style }: { side?: Side; sideOffset?: number; children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const c = useRnTheme()
  return (
    <FloatingContent
      role="tooltip"
      side={side}
      align="center"
      sideOffset={sideOffset}
      dismissible={false}
      pointerEvents="none"
      style={[{ backgroundColor: c.primary, borderColor: c.primary, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 6, shadowOpacity: 0 }, style]}
    >
      {typeof children === 'string' ? <Text style={{ fontSize: 12, color: c.primaryForeground, ...({ whiteSpace: 'nowrap' } as object) }}>{children}</Text> : children}
    </FloatingContent>
  )
}
