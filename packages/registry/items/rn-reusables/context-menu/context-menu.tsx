/**
 * ContextMenu — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 * Se abre con clic derecho (web) o al mantener presionado (nativo) sobre el área disparadora.
 * El original usa @rn-primitives/context-menu + portal; aquí el menú se ancla al área con las
 * primitivas flotantes del Popover y reutiliza los ítems de DropdownMenu.
 */
import { type ReactNode } from 'react'
import { Platform, Pressable, type StyleProp, type TextStyle } from 'react-native-web'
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

export type ContextMenuProps = { open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; children?: ReactNode; style?: StyleProp<TextStyle> }

export function ContextMenu(props: ContextMenuProps) {
  return <FloatingRoot {...props} />
}

export function ContextMenuTrigger({ children, style }: { children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const { setOpen } = useFloating()
  const webProps =
    Platform.OS === 'web'
      ? {
          onContextMenu: (e: { preventDefault?: () => void }) => {
            e.preventDefault?.()
            setOpen(true)
          },
        }
      : {}
  return (
    <Pressable aria-haspopup="menu" delayLongPress={350} onLongPress={() => setOpen(true)} style={style} {...webProps}>
      {children}
    </Pressable>
  )
}

export function ContextMenuContent({
  align = 'start',
  sideOffset = 4,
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

export const ContextMenuItem = DropdownMenuItem
export const ContextMenuItemText = DropdownMenuItemText
export const ContextMenuLabel = DropdownMenuLabel
export const ContextMenuSeparator = DropdownMenuSeparator
export const ContextMenuShortcut = DropdownMenuShortcut
export const ContextMenuGroup = DropdownMenuGroup
export const ContextMenuCheckboxItem = DropdownMenuCheckboxItem
export const ContextMenuRadioGroup = DropdownMenuRadioGroup
export const ContextMenuRadioItem = DropdownMenuRadioItem
export const ContextMenuSub = DropdownMenuSub
