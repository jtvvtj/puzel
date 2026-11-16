/**
 * Icon — port de gluestack-ui (MIT) a StyleSheet. El original dibuja sus íconos con
 * react-native-svg (`<Icon as={MailIcon} size="md" />`) o envuelve íconos de lucide.
 * Aquí:
 *  - `as`: cualquier componente de ícono que acepte `size` y `color` (lucide-react-native, etc.).
 *  - `name`: uno de los íconos incluidos de gluestack (AddIcon, MailIcon…) dibujado como glifo
 *    Unicode, sin dependencias extra (funciona en react-native-web y en nativo).
 * Exporta también los alias de gluestack: `AddIcon`, `CheckIcon`, `CloseIcon`, etc.
 */
import { type ComponentType } from 'react'
import { Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { useGsTheme } from '@reg/gluestack/box/tokens'

export const GS_ICONS = {
  add: '+',
  remove: '−',
  check: '✓',
  close: '✕',
  'check-circle': '✔',
  'alert-circle': '⚠',
  info: 'ℹ',
  'help-circle': '?',
  'arrow-up': '↑',
  'arrow-down': '↓',
  'arrow-left': '←',
  'arrow-right': '→',
  'chevron-up': '⌃',
  'chevron-down': '⌄',
  'chevron-left': '‹',
  'chevron-right': '›',
  search: '⌕',
  settings: '⚙',
  mail: '✉',
  phone: '✆',
  calendar: '📅',
  clock: '⏱',
  star: '★',
  favourite: '♥',
  eye: '👁',
  'eye-off': '◌',
  lock: '🔒',
  unlock: '🔓',
  edit: '✎',
  trash: '🗑',
  share: '↗',
  copy: '⧉',
  download: '⤓',
  link: '🔗',
  globe: '🌐',
  menu: '☰',
  'three-dots': '⋯',
  bell: '🔔',
  sun: '☀',
  moon: '☾',
  play: '▶',
  'external-link': '⇱',
} as const

export type GsIconName = keyof typeof GS_ICONS

const SIZE = { '2xs': 12, xs: 14, sm: 16, md: 18, lg: 20, xl: 24 } as const
export type GsIconSize = keyof typeof SIZE

export type IconProps = {
  name?: GsIconName
  as?: ComponentType<{ size?: number; color?: string }>
  size?: GsIconSize | number
  color?: string
  accessibilityLabel?: string
  style?: StyleProp<TextStyle>
}

export function Icon({ name = 'favourite', as: As, size = 'md', color, accessibilityLabel, style }: IconProps) {
  const c = useGsTheme()
  const px = typeof size === 'number' ? size : SIZE[size]
  const tint = color || c.foreground
  if (As) return <As size={px} color={tint} />
  return (
    <View
      role={accessibilityLabel ? 'img' : undefined}
      aria-label={accessibilityLabel}
      aria-hidden={accessibilityLabel ? undefined : true}
      style={[{ width: px, height: px, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <RNText style={{ fontSize: px * 0.9, lineHeight: px, color: tint, textAlign: 'center' }}>{GS_ICONS[name] ?? '•'}</RNText>
    </View>
  )
}

/** Fábrica para los alias estilo gluestack (`<AddIcon size="sm" />`). */
function make(name: GsIconName) {
  const C = (p: Omit<IconProps, 'name' | 'as'>) => <Icon {...p} name={name} />
  C.displayName = `GsIcon(${name})`
  return C
}

export const AddIcon = make('add')
export const RemoveIcon = make('remove')
export const CheckIcon = make('check')
export const CloseIcon = make('close')
export const CheckCircleIcon = make('check-circle')
export const AlertCircleIcon = make('alert-circle')
export const InfoIcon = make('info')
export const ChevronDownIcon = make('chevron-down')
export const ChevronRightIcon = make('chevron-right')
export const ArrowRightIcon = make('arrow-right')
export const SearchIcon = make('search')
export const SettingsIcon = make('settings')
export const MailIcon = make('mail')
export const StarIcon = make('star')
export const FavouriteIcon = make('favourite')
export const EditIcon = make('edit')
export const TrashIcon = make('trash')
export const ShareIcon = make('share')
export const MenuIcon = make('menu')
export const BellIcon = make('bell')
