/**
 * Popover — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 * El original usa @rn-primitives/popover + portal; aquí el contenido se ancla con posición
 * absoluta al disparador (funciona igual en react-native-web y en nativo).
 *
 * También exporta las primitivas `FloatingRoot` / `FloatingContent` que reutilizan
 * Tooltip, HoverCard, DropdownMenu, Select, ContextMenu y Menubar.
 */
import { createContext, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

/** Rol ARIA solo-web: react-native-web lo emite tal cual, pero los tipos de RN no lo incluyen. */
const webRole = (r?: string) => r as never

export type Side = 'top' | 'bottom'
export type Align = 'start' | 'center' | 'end'

type FloatingCtx = { open: boolean; setOpen: (o: boolean) => void; rootRef: { current: unknown } }

export const FloatingContext = createContext<FloatingCtx>({ open: false, setOpen: () => {}, rootRef: { current: null } })

export function useFloating() {
  return useContext(FloatingContext)
}

/** Raíz con estado abierto/cerrado (controlado o no) y ancla para el contenido flotante. */
export function FloatingRoot({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
  style,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (o: boolean) => void
  children?: ReactNode
  style?: StyleProp<TextStyle>
}) {
  const [inner, setInner] = useState(defaultOpen)
  const open = openProp ?? inner
  const rootRef = useRef<ComponentRef<typeof View>>(null)
  const setOpen = (o: boolean) => {
    setInner(o)
    onOpenChange?.(o)
  }
  return (
    <FloatingContext.Provider value={{ open, setOpen, rootRef }}>
      <View ref={rootRef} style={[{ position: 'relative', alignSelf: 'flex-start', zIndex: open ? 40 : 1 }, style]}>
        {children}
      </View>
    </FloatingContext.Provider>
  )
}

/** En web: cierra con Escape o al hacer clic fuera de la raíz. */
export function useDismiss(enabled: boolean) {
  const { open, setOpen, rootRef } = useFloating()
  useEffect(() => {
    if (!enabled || !open || Platform.OS !== 'web' || typeof document === 'undefined') return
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
  }, [enabled, open])
}

/** Contenido anclado al disparador (arriba/abajo, alineado al inicio, centro o fin). */
export function FloatingContent({
  side = 'bottom',
  align = 'center',
  sideOffset = 6,
  width,
  dismissible = true,
  role,
  children,
  style,
  pointerEvents,
}: {
  side?: Side
  align?: Align
  sideOffset?: number
  width?: number
  dismissible?: boolean
  role?: string
  children?: ReactNode
  style?: StyleProp<TextStyle>
  pointerEvents?: 'auto' | 'none' | 'box-none'
}) {
  const c = useRnTheme()
  const { open } = useFloating()
  useDismiss(dismissible)
  if (!open) return null
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.anchor,
        side === 'bottom' ? { top: '100%', paddingTop: sideOffset } : { bottom: '100%', paddingBottom: sideOffset },
        { alignItems: align === 'start' ? 'flex-start' : align === 'end' ? 'flex-end' : 'center' },
      ]}
    >
      <View
        role={webRole(role)}
        pointerEvents={pointerEvents}
        style={[styles.panel, { backgroundColor: c.background, borderColor: c.border }, width ? { width } : null, style]}
      >
        {children}
      </View>
    </View>
  )
}

/* ---------- API pública de Popover ---------- */

export type PopoverProps = { open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; children?: ReactNode; style?: StyleProp<TextStyle> }

export function Popover(props: PopoverProps) {
  return <FloatingRoot {...props} />
}

export function PopoverTrigger({ children }: { children?: ReactNode }) {
  const { open, setOpen } = useFloating()
  return (
    <Pressable aria-expanded={open} aria-haspopup="dialog" onPress={() => setOpen(!open)}>
      {children}
    </Pressable>
  )
}

export function PopoverContent({
  side = 'bottom',
  align = 'center',
  sideOffset = 6,
  width = 288,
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
    <FloatingContent role="dialog" side={side} align={align} sideOffset={sideOffset} width={width} style={[{ padding: 16, gap: 12 }, style]}>
      {children}
    </FloatingContent>
  )
}

export function PopoverClose({ children }: { children?: ReactNode }) {
  const { setOpen } = useFloating()
  return <Pressable onPress={() => setOpen(false)}>{children}</Pressable>
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', left: 0, right: 0, zIndex: 50 },
  panel: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
})
