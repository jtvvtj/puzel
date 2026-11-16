/**
 * DropdownMenu — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 * El original usa @rn-primitives/dropdown-menu + portal; aquí el menú se ancla al disparador
 * con las primitivas flotantes del Popover. Incluye ítems, etiquetas, separadores, atajos,
 * ítems con casilla y grupos de radio. ContextMenu y Menubar reutilizan estos ítems.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FloatingContent, FloatingRoot, useFloating, type Align, type Side } from '@reg/rn-reusables/popover/popover'
import { Text } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

/** Rol ARIA solo-web: react-native-web lo emite tal cual, pero los tipos de RN no lo incluyen. */
const webRole = (r?: string) => r as never

export type DropdownMenuProps = { open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; children?: ReactNode; style?: StyleProp<TextStyle> }

export function DropdownMenu(props: DropdownMenuProps) {
  return <FloatingRoot {...props} />
}

export function DropdownMenuTrigger({ children }: { children?: ReactNode }) {
  const { open, setOpen } = useFloating()
  return (
    <Pressable aria-haspopup="menu" aria-expanded={open} onPress={() => setOpen(!open)}>
      {children}
    </Pressable>
  )
}

export function DropdownMenuContent({
  side = 'bottom',
  align = 'start',
  sideOffset = 4,
  width = 224,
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
    <FloatingContent role="menu" side={side} align={align} sideOffset={sideOffset} width={width} style={[{ padding: 4 }, style]}>
      {children}
    </FloatingContent>
  )
}

/* ---------- Ítems (compartidos con ContextMenu y Menubar) ---------- */

function useRowStyle(active: boolean, disabled?: boolean) {
  const c = useRnTheme()
  return [
    { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, borderRadius: RADIUS.sm, paddingHorizontal: 8, paddingVertical: 7, minHeight: 32 },
    active && !disabled ? { backgroundColor: c.accent } : null,
    disabled ? { opacity: 0.5 } : null,
  ]
}

export function DropdownMenuItem({
  children,
  onPress,
  disabled,
  inset,
  variant = 'default',
  closeOnPress = true,
}: {
  children?: ReactNode
  onPress?: () => void
  disabled?: boolean
  inset?: boolean
  variant?: 'default' | 'destructive'
  closeOnPress?: boolean
}) {
  const c = useRnTheme()
  const { setOpen } = useFloating()
  const [hover, setHover] = useState(false)
  const row = useRowStyle(hover, disabled)
  const color = variant === 'destructive' ? c.destructive : c.foreground
  return (
    <Pressable
      role="menuitem"
      disabled={disabled}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      onPress={() => {
        onPress?.()
        if (closeOnPress) setOpen(false)
      }}
      style={[row, inset ? { paddingLeft: 32 } : null]}
    >
      {typeof children === 'string' ? <Text style={{ fontSize: 14, color, flex: 1 }}>{children}</Text> : children}
    </Pressable>
  )
}

export function DropdownMenuItemText({ children, destructive }: { children?: ReactNode; destructive?: boolean }) {
  const c = useRnTheme()
  return <Text style={{ fontSize: 14, flex: 1, color: destructive ? c.destructive : c.foreground }}>{children}</Text>
}

export function DropdownMenuLabel({ children, inset }: { children?: ReactNode; inset?: boolean }) {
  return <Text style={{ fontSize: 14, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 6, paddingLeft: inset ? 32 : 8 }}>{children}</Text>
}

export function DropdownMenuSeparator() {
  const c = useRnTheme()
  return <View role="separator" style={{ height: 1, backgroundColor: c.border, marginVertical: 4, marginHorizontal: -4 }} />
}

export function DropdownMenuShortcut({ children }: { children?: ReactNode }) {
  const c = useRnTheme()
  return <Text style={{ marginLeft: 'auto', fontSize: 12, letterSpacing: 1.5, color: c.mutedForeground }}>{children}</Text>
}

export function DropdownMenuGroup({ children }: { children?: ReactNode }) {
  return <View role="group">{children}</View>
}

export function DropdownMenuCheckboxItem({
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled,
  children,
}: {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (v: boolean) => void
  disabled?: boolean
  children?: ReactNode
}) {
  const c = useRnTheme()
  const [inner, setInner] = useState(defaultChecked)
  const [hover, setHover] = useState(false)
  const on = checked ?? inner
  const row = useRowStyle(hover, disabled)
  return (
    <Pressable
      role={webRole('menuitemcheckbox')}
      aria-checked={on}
      disabled={disabled}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      onPress={() => {
        setInner(!on)
        onCheckedChange?.(!on)
      }}
      style={[row, { paddingLeft: 32 }]}
    >
      <View style={{ position: 'absolute', left: 8, width: 16, alignItems: 'center' }}>{on ? <Text style={{ fontSize: 13, color: c.foreground }}>✓</Text> : null}</View>
      {typeof children === 'string' ? <Text style={{ fontSize: 14, flex: 1 }}>{children}</Text> : children}
    </Pressable>
  )
}

const RadioCtx = createContext<{ value?: string; setValue: (v: string) => void }>({ setValue: () => {} })

export function DropdownMenuRadioGroup({ value, defaultValue, onValueChange, children }: { value?: string; defaultValue?: string; onValueChange?: (v: string) => void; children?: ReactNode }) {
  const [inner, setInner] = useState(defaultValue)
  return (
    <RadioCtx.Provider
      value={{
        value: value ?? inner,
        setValue: (v) => {
          setInner(v)
          onValueChange?.(v)
        },
      }}
    >
      <View role="group">{children}</View>
    </RadioCtx.Provider>
  )
}

export function DropdownMenuRadioItem({ value, disabled, children }: { value: string; disabled?: boolean; children?: ReactNode }) {
  const c = useRnTheme()
  const ctx = useContext(RadioCtx)
  const [hover, setHover] = useState(false)
  const on = ctx.value === value
  const row = useRowStyle(hover, disabled)
  return (
    <Pressable
      role={webRole('menuitemradio')}
      aria-checked={on}
      disabled={disabled}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      onPress={() => ctx.setValue(value)}
      style={[row, { paddingLeft: 32 }]}
    >
      <View style={{ position: 'absolute', left: 8, width: 16, alignItems: 'center' }}>
        {on ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.foreground }} /> : null}
      </View>
      {typeof children === 'string' ? <Text style={{ fontSize: 14, flex: 1 }}>{children}</Text> : children}
    </Pressable>
  )
}

/** Submenú simple: se despliega en línea bajo el ítem (en móvil no hay espacio lateral). */
export function DropdownMenuSub({ label, children, defaultOpen = false }: { label: ReactNode; children?: ReactNode; defaultOpen?: boolean }) {
  const c = useRnTheme()
  const [open, setOpen] = useState(defaultOpen)
  const [hover, setHover] = useState(false)
  const row = useRowStyle(hover || open)
  return (
    <View>
      <Pressable aria-expanded={open} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} onPress={() => setOpen(!open)} style={row}>
        {typeof label === 'string' ? <Text style={{ fontSize: 14, flex: 1 }}>{label}</Text> : label}
        <Text style={{ fontSize: 12, color: c.mutedForeground, transform: [{ rotate: open ? '90deg' : '0deg' }] }}>›</Text>
      </Pressable>
      {open ? <View style={{ paddingLeft: 12 }}>{children}</View> : null}
    </View>
  )
}
