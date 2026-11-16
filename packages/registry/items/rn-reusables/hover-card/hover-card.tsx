/**
 * HoverCard — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 * Tarjeta de vista previa que aparece al pasar el cursor (web) o al mantener presionado
 * (nativo). Reutiliza las primitivas flotantes del Popover.
 */
import { useRef, type ReactNode } from 'react'
import { Pressable, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FloatingContent, FloatingRoot, useFloating, type Align, type Side } from '@reg/rn-reusables/popover/popover'

export type HoverCardProps = { open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; children?: ReactNode; style?: StyleProp<TextStyle> }

export function HoverCard(props: HoverCardProps) {
  return <FloatingRoot {...props} />
}

export function HoverCardTrigger({ children, openDelay = 300, closeDelay = 200 }: { children?: ReactNode; openDelay?: number; closeDelay?: number }) {
  const { setOpen } = useFloating()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const schedule = (o: boolean, ms: number) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(o), ms)
  }
  return (
    <Pressable onHoverIn={() => schedule(true, openDelay)} onHoverOut={() => schedule(false, closeDelay)} onLongPress={() => setOpen(true)}>
      {children}
    </Pressable>
  )
}

export function HoverCardContent({
  side = 'bottom',
  align = 'center',
  sideOffset = 6,
  width = 256,
  children,
  style,
}: {
  side?: Side
  align?: Align
  sideOffset?: number
  width?: number
  children?: ReactNode
  style?: StyleProp<TextStyle>
}) {
  return (
    <FloatingContent side={side} align={align} sideOffset={sideOffset} width={width} style={[{ padding: 16 }, style]}>
      <View style={{ gap: 12 }}>{children}</View>
    </FloatingContent>
  )
}
