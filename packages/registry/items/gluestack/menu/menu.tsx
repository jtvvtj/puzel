/**
 * Menu — port de gluestack-ui (MIT) a StyleSheet. Igual que el original:
 * `<Menu trigger={(triggerProps) => <Button {...} />}><MenuItem><MenuItemLabel/></MenuItem></Menu>`.
 * Soporta ítems deshabilitados, separadores, selección simple o múltiple (`selectionMode`) y
 * cierre al elegir. Reutiliza el anclaje del Popover.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Popover, PopoverContent, usePopover, type Placement, type TriggerProps } from '@reg/gluestack/popover/popover'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

/** Rol ARIA solo-web: react-native-web lo emite tal cual, pero los tipos de RN no lo incluyen. */
const webRole = (r?: string) => r as never

type SelCtx = { mode: 'none' | 'single' | 'multiple'; selected: string[]; toggle: (k: string) => void; closeOnSelect: boolean }
const Sel = createContext<SelCtx>({ mode: 'none', selected: [], toggle: () => {}, closeOnSelect: true })

export type MenuProps = {
  trigger?: (props: TriggerProps) => ReactNode
  placement?: Placement
  offset?: number
  isOpen?: boolean
  defaultIsOpen?: boolean
  onOpen?: () => void
  onClose?: () => void
  selectionMode?: 'none' | 'single' | 'multiple'
  selectedKeys?: string[]
  defaultSelectedKeys?: string[]
  onSelectionChange?: (keys: string[]) => void
  closeOnSelect?: boolean
  width?: number
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

export function Menu({
  trigger,
  placement = 'bottom left',
  offset = 6,
  isOpen,
  defaultIsOpen,
  onOpen,
  onClose,
  selectionMode = 'none',
  selectedKeys,
  defaultSelectedKeys = [],
  onSelectionChange,
  closeOnSelect = true,
  width = 220,
  children,
  style,
}: MenuProps) {
  const [inner, setInner] = useState<string[]>(defaultSelectedKeys)
  const selected = selectedKeys ?? inner
  const toggle = (k: string) => {
    const next = selectionMode === 'multiple' ? (selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k]) : [k]
    setInner(next)
    onSelectionChange?.(next)
  }
  return (
    <Sel.Provider value={{ mode: selectionMode, selected, toggle, closeOnSelect }}>
      <Popover kind="menu" trigger={trigger} placement={placement} offset={offset} isOpen={isOpen} defaultIsOpen={defaultIsOpen} onOpen={onOpen} onClose={onClose} style={style}>
        <PopoverContent role="menu" width={width} style={{ padding: 4, gap: 0 }}>
          {children}
        </PopoverContent>
      </Popover>
    </Sel.Provider>
  )
}

export function MenuItem({
  itemKey,
  textValue,
  isDisabled,
  onPress,
  children,
}: {
  /** identificador del ítem (en gluestack es la `key`) */
  itemKey?: string
  textValue?: string
  isDisabled?: boolean
  onPress?: () => void
  children?: ReactNode
}) {
  const c = useGsTheme()
  const sel = useContext(Sel)
  const { setOpen } = usePopover()
  const [hover, setHover] = useState(false)
  const k = itemKey ?? textValue ?? ''
  const checked = sel.mode !== 'none' && sel.selected.includes(k)
  return (
    <Pressable
      role={webRole(sel.mode === 'none' ? 'menuitem' : sel.mode === 'single' ? 'menuitemradio' : 'menuitemcheckbox')}
      aria-checked={sel.mode === 'none' ? undefined : checked}
      aria-label={textValue}
      disabled={isDisabled}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      onPress={() => {
        onPress?.()
        if (sel.mode !== 'none') sel.toggle(k)
        if (sel.closeOnSelect && sel.mode !== 'multiple') setOpen(false)
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 10,
        paddingVertical: 9,
        borderRadius: RADIUS.md,
        backgroundColor: hover && !isDisabled ? c.accent : 'transparent',
        opacity: isDisabled ? 0.4 : 1,
      }}
    >
      {typeof children === 'string' ? <MenuItemLabel>{children}</MenuItemLabel> : children}
      {checked ? <RNText style={{ fontFamily: FONT, fontSize: 13, color: c.foreground, marginLeft: 'auto' }}>✓</RNText> : null}
    </Pressable>
  )
}

export function MenuItemLabel({ children, size = 'sm', destructive }: { children?: ReactNode; size?: 'xs' | 'sm' | 'md'; destructive?: boolean }) {
  const c = useGsTheme()
  return (
    <RNText style={{ fontFamily: FONT, fontSize: size === 'xs' ? 12 : size === 'md' ? 16 : 14, color: destructive ? c.error : c.foreground, flex: 1 }}>
      {children}
    </RNText>
  )
}

export function MenuSeparator() {
  const c = useGsTheme()
  return <View role="separator" style={{ height: 1, backgroundColor: c.border, marginVertical: 4 }} />
}
