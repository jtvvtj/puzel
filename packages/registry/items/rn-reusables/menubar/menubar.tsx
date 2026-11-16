/**
 * Menubar — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 * Barra horizontal de menús (Archivo, Editar, Ver…): solo uno abierto a la vez; con un menú
 * abierto, pasar el cursor sobre otro disparador lo abre. El original usa @rn-primitives/menubar;
 * aquí cada menú usa las primitivas flotantes del Popover y los ítems de DropdownMenu.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FloatingContent, FloatingRoot, useFloating, type Align } from '@reg/rn-reusables/popover/popover'
import {
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuItemText,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
} from '@reg/rn-reusables/dropdown-menu/dropdown-menu'
import { Text } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

type BarCtx = { value?: string; setValue: (v: string | undefined) => void }
const BarContext = createContext<BarCtx>({ setValue: () => {} })
const MenuValue = createContext<string>('')

export type MenubarProps = {
  value?: string
  defaultValue?: string
  onValueChange?: (v: string | undefined) => void
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

export function Menubar({ value, defaultValue, onValueChange, children, style }: MenubarProps) {
  const c = useRnTheme()
  const [inner, setInner] = useState<string | undefined>(defaultValue)
  const current = value ?? inner
  return (
    <BarContext.Provider
      value={{
        value: current,
        setValue: (v) => {
          setInner(v)
          onValueChange?.(v)
        },
      }}
    >
      <View
        role="menubar"
        style={[
          { flexDirection: 'row', alignItems: 'center', gap: 2, height: 40, paddingHorizontal: 4, borderWidth: 1, borderColor: c.border, borderRadius: RADIUS.md, backgroundColor: c.background, alignSelf: 'flex-start', zIndex: current ? 40 : 1 },
          style,
        ]}
      >
        {children}
      </View>
    </BarContext.Provider>
  )
}

export function MenubarMenu({ value, children }: { value: string; children?: ReactNode }) {
  const bar = useContext(BarContext)
  return (
    <MenuValue.Provider value={value}>
      <FloatingRoot open={bar.value === value} onOpenChange={(o) => bar.setValue(o ? value : undefined)}>
        {children}
      </FloatingRoot>
    </MenuValue.Provider>
  )
}

export function MenubarTrigger({ children }: { children?: ReactNode }) {
  const c = useRnTheme()
  const bar = useContext(BarContext)
  const value = useContext(MenuValue)
  const { open, setOpen } = useFloating()
  const [hover, setHover] = useState(false)
  return (
    <Pressable
      role="menuitem"
      aria-haspopup="menu"
      aria-expanded={open}
      onHoverIn={() => {
        setHover(true)
        if (bar.value && bar.value !== value) bar.setValue(value)
      }}
      onHoverOut={() => setHover(false)}
      onPress={() => setOpen(!open)}
      style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.sm, backgroundColor: open || hover ? c.accent : 'transparent' }}
    >
      {typeof children === 'string' ? <Text style={{ fontSize: 14, fontWeight: '500' }}>{children}</Text> : children}
    </Pressable>
  )
}

export function MenubarContent({
  align = 'start',
  sideOffset = 8,
  width = 224,
  children,
  style,
}: {
  align?: Align
  sideOffset?: number
  width?: number
  children?: ReactNode
  style?: StyleProp<TextStyle>
}) {
  return (
    <FloatingContent role="menu" side="bottom" align={align} sideOffset={sideOffset} width={width} style={[{ padding: 4 }, style]}>
      {children}
    </FloatingContent>
  )
}

export const MenubarItem = DropdownMenuItem
export const MenubarItemText = DropdownMenuItemText
export const MenubarLabel = DropdownMenuLabel
export const MenubarSeparator = DropdownMenuSeparator
export const MenubarShortcut = DropdownMenuShortcut
export const MenubarGroup = DropdownMenuGroup
export const MenubarCheckboxItem = DropdownMenuCheckboxItem
export const MenubarRadioGroup = DropdownMenuRadioGroup
export const MenubarRadioItem = DropdownMenuRadioItem
export const MenubarSub = DropdownMenuSub
