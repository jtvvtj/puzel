/**
 * Popover — port de gluestack-ui (MIT) a StyleSheet. Igual que el original, recibe el
 * disparador como función `trigger={(triggerProps) => <Button {...triggerProps} />}` y el
 * contenido como hijos (PopoverContent, PopoverHeader, PopoverBody, PopoverFooter,
 * PopoverCloseButton, PopoverArrow). El contenido se ancla con posición absoluta al disparador
 * (sin portal), así funciona igual en react-native-web y en nativo. Menu reutiliza estas piezas.
 */
import { createContext, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Platform, Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

/** Rol ARIA solo-web: react-native-web lo emite tal cual, pero los tipos de RN no lo incluyen. */
const webRole = (r?: string) => r as never

export type Placement = 'top' | 'bottom' | 'top left' | 'top right' | 'bottom left' | 'bottom right'

export type TriggerProps = { onPress: () => void; 'aria-expanded': boolean; 'aria-haspopup': 'dialog' | 'menu' }

type Ctx = { open: boolean; setOpen: (o: boolean) => void; placement: Placement; offset: number }
export const PopoverContext = createContext<Ctx>({ open: false, setOpen: () => {}, placement: 'bottom', offset: 8 })
export const usePopover = () => useContext(PopoverContext)

export type PopoverProps = {
  isOpen?: boolean
  defaultIsOpen?: boolean
  onOpen?: () => void
  onClose?: () => void
  placement?: Placement
  offset?: number
  trigger?: (props: TriggerProps) => ReactNode
  /** rol ARIA del disparador */
  kind?: 'dialog' | 'menu'
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

export function Popover({ isOpen, defaultIsOpen = false, onOpen, onClose, placement = 'bottom', offset = 8, trigger, kind = 'dialog', children, style }: PopoverProps) {
  const [inner, setInner] = useState(defaultIsOpen)
  const open = isOpen ?? inner
  const rootRef = useRef<ComponentRef<typeof View>>(null)
  const setOpen = (o: boolean) => {
    setInner(o)
    if (o) onOpen?.()
    else onClose?.()
  }
  useEffect(() => {
    if (!open || Platform.OS !== 'web' || typeof document === 'undefined') return
    const onDown = (e: MouseEvent) => {
      const root = rootRef.current as { contains?: (n: unknown) => boolean } | null
      if (root?.contains && !root.contains(e.target)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <PopoverContext.Provider value={{ open, setOpen, placement, offset }}>
      <View ref={rootRef} style={[{ position: 'relative', alignSelf: 'flex-start', zIndex: open ? 40 : 1 }, style]}>
        {trigger?.({ onPress: () => setOpen(!open), 'aria-expanded': open, 'aria-haspopup': kind })}
        {children}
      </View>
    </PopoverContext.Provider>
  )
}

export function PopoverContent({ children, width = 300, role = 'dialog', style }: { children?: ReactNode; width?: number; role?: string; style?: StyleProp<TextStyle> }) {
  const c = useGsTheme()
  const { open, placement, offset } = usePopover()
  if (!open) return null
  const [side, align] = placement.split(' ') as ['top' | 'bottom', 'left' | 'right' | undefined]
  return (
    <View
      pointerEvents="box-none"
      style={[
        { position: 'absolute', zIndex: 50, width },
        side === 'bottom' ? { top: '100%', marginTop: offset } : { bottom: '100%', marginBottom: offset },
        align === 'left' ? { left: 0 } : align === 'right' ? { right: 0 } : { left: '50%', marginLeft: -width / 2 },
      ]}
    >
      <View
        role={webRole(role)}
        style={[
          {
            backgroundColor: c.popover,
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: RADIUS.lg,
            padding: 16,
            gap: 12,
            shadowColor: '#000',
            shadowOpacity: 0.12,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
          },
          style,
        ]}
      >
        {children}
      </View>
    </View>
  )
}

export function PopoverArrow() {
  const c = useGsTheme()
  const { placement } = usePopover()
  const top = placement.startsWith('bottom')
  return (
    <View
      style={[
        { position: 'absolute', width: 12, height: 12, backgroundColor: c.popover, borderColor: c.border, transform: [{ rotate: '45deg' }], alignSelf: 'center' },
        top ? { top: -7, borderLeftWidth: 1, borderTopWidth: 1 } : { bottom: -7, borderRightWidth: 1, borderBottomWidth: 1 },
      ]}
    />
  )
}

export function PopoverHeader({ children }: { children?: ReactNode }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>{children}</View>
}

export function PopoverTitle({ children }: { children?: ReactNode }) {
  const c = useGsTheme()
  return <RNText style={{ fontFamily: FONT, fontSize: 16, fontWeight: '700', color: c.foreground, flex: 1 }}>{children}</RNText>
}

export function PopoverCloseButton() {
  const c = useGsTheme()
  const { setOpen } = usePopover()
  return (
    <Pressable aria-label="Cerrar" onPress={() => setOpen(false)} style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
      <RNText style={{ fontFamily: FONT, color: c.mutedForeground, fontSize: 13 }}>✕</RNText>
    </Pressable>
  )
}

export function PopoverBody({ children }: { children?: ReactNode }) {
  const c = useGsTheme()
  return (
    <View style={{ gap: 8 }}>
      {typeof children === 'string' ? <RNText style={{ fontFamily: FONT, fontSize: 14, lineHeight: 20, color: c.mutedForeground }}>{children}</RNText> : children}
    </View>
  )
}

export function PopoverFooter({ children }: { children?: ReactNode }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>{children}</View>
}
