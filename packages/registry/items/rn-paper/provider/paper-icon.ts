/**
 * Renderer de íconos para react-native-paper en web (Studio): traduce los nombres de
 * Material Community Icons que usa Paper (y los de los demos) a componentes de lucide-react.
 * Se pasa como `settings.icon` del PaperProvider y además el Studio lo usa como sustituto de
 * `@react-native-vector-icons/material-design-icons` (alias en apps/studio/vite.config.ts) para
 * los íconos internos de Paper (checkbox, chip, searchbar, paginación…).
 * En nativo (Expo) no se usa: Paper carga @expo/vector-icons por su cuenta.
 * Sin JSX a propósito: el optimizador de dependencias de Vite lo empaqueta junto con Paper.
 */
import { createElement, type ComponentType } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Bike,
  Bookmark,
  Bus,
  Calendar,
  Camera,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronUp,
  Circle,
  CircleCheck,
  CircleExclamationPoint,
  CircleQuestionMark,
  CircleUser,
  CircleX,
  Clock,
  CloudOff,
  Copy,
  CreditCard,
  Download,
  Ellipsis,
  EllipsisVertical,
  Eye,
  EyeOff,
  Folder,
  Funnel,
  Gift,
  Globe,
  Heart,
  House,
  Image,
  Info,
  LayoutGrid,
  List,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Moon,
  Package,
  Paperclip,
  Pencil,
  Phone,
  Plane,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  ShoppingCart,
  Star,
  Sun,
  Tag,
  Trash,
  TrainFront,
  TriangleExclamationPoint,
  Truck,
  Upload,
  User,
  Utensils,
  Wallet,
  Wifi,
  X,
} from 'lucide-react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- íconos de lucide (props de SVG)
type Lucide = ComponentType<any>

/** Nombre MDI → [ícono lucide, relleno] */
const MAP: Record<string, [Lucide, boolean?]> = {
  check: [Check],
  close: [X],
  'close-circle': [CircleX],
  magnify: [Search],
  'arrow-left': [ArrowLeft],
  'arrow-right': [ArrowRight],
  'arrow-up': [ArrowUp],
  'arrow-down': [ArrowDown],
  'chevron-left': [ChevronLeft],
  'chevron-right': [ChevronRight],
  'chevron-up': [ChevronUp],
  'chevron-down': [ChevronDown],
  'page-first': [ChevronsLeft],
  'page-last': [ChevronsRight],
  'menu-down': [ChevronDown],
  'menu-up': [ChevronUp],
  menu: [Menu],
  plus: [Plus],
  minus: [Minus],
  heart: [Heart, true],
  'heart-outline': [Heart],
  'share-variant': [Share2],
  'dots-vertical': [EllipsisVertical],
  'dots-horizontal': [Ellipsis],
  calendar: [Calendar],
  email: [Mail],
  'email-outline': [Mail],
  phone: [Phone],
  folder: [Folder],
  'folder-outline': [Folder],
  account: [User],
  'account-circle': [CircleUser],
  bell: [Bell],
  'bell-outline': [Bell],
  wifi: [Wifi],
  cog: [Settings],
  delete: [Trash],
  pencil: [Pencil],
  camera: [Camera],
  star: [Star, true],
  'star-outline': [Star],
  information: [Info],
  'information-outline': [Info],
  alert: [TriangleExclamationPoint],
  'alert-circle': [CircleExclamationPoint],
  download: [Download],
  upload: [Upload],
  home: [House],
  'map-marker': [MapPin],
  cart: [ShoppingCart],
  lock: [Lock],
  image: [Image],
  send: [Send],
  bookmark: [Bookmark],
  'bookmark-outline': [Bookmark],
  clock: [Clock],
  'clock-outline': [Clock],
  filter: [Funnel],
  refresh: [RefreshCw],
  eye: [Eye],
  'eye-off': [EyeOff],
  'check-circle': [CircleCheck],
  'help-circle': [CircleQuestionMark],
  'weather-sunny': [Sun],
  'weather-night': [Moon],
  'credit-card': [CreditCard],
  wallet: [Wallet],
  package: [Package],
  'package-variant': [Package],
  truck: [Truck],
  message: [MessageCircle],
  'message-outline': [MessageCircle],
  'cloud-off-outline': [CloudOff],
  'content-copy': [Copy],
  paperclip: [Paperclip],
  logout: [LogOut],
  gift: [Gift],
  tag: [Tag],
  earth: [Globe],
  shield: [Shield],
  food: [Utensils],
  car: [Car],
  bike: [Bike],
  bus: [Bus],
  train: [TrainFront],
  airplane: [Plane],
  'view-list': [List],
  'view-grid': [LayoutGrid],
}

export type PaperIconProps = {
  name?: unknown
  color?: string
  size?: number
  direction?: 'rtl' | 'ltr'
  testID?: string
  style?: unknown
  [k: string]: unknown
}

const svg = (size: number, color: string, children: ReturnType<typeof createElement>[]) =>
  createElement('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, style: { display: 'block' } }, ...children)

/** Casillas de Checkbox (Android/MD) dibujadas como en MDI: cuadro con borde o relleno. */
function checkbox(kind: 'marked' | 'blank' | 'minus', size: number, color: string) {
  if (kind === 'blank') return svg(size, color, [createElement('rect', { key: 'r', x: 4, y: 4, width: 16, height: 16, rx: 2, fill: 'none', stroke: color, strokeWidth: 2 })])
  return svg(size, color, [
    createElement('rect', { key: 'r', x: 3, y: 3, width: 18, height: 18, rx: 2.5, fill: color }),
    kind === 'marked'
      ? createElement('path', { key: 'p', d: 'M7 12.5l3.2 3.2L17 9', fill: 'none', stroke: '#fff', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' })
      : createElement('path', { key: 'p', d: 'M7.5 12h9', stroke: '#fff', strokeWidth: 2.4, strokeLinecap: 'round' }),
  ])
}

export function PaperIcon({ name, color = 'currentColor', size = 24, direction }: PaperIconProps) {
  const n = typeof name === 'string' ? name : ''
  if (n === 'checkbox-marked') return checkbox('marked', size, color)
  if (n === 'checkbox-blank-outline') return checkbox('blank', size, color)
  if (n === 'minus-box') return checkbox('minus', size, color)
  const [Icon, filled] = MAP[n] ?? [Circle]
  return createElement(Icon, {
    color,
    size,
    strokeWidth: 2,
    fill: filled ? color : 'none',
    'aria-hidden': true,
    style: { display: 'block', transform: direction === 'rtl' ? 'scaleX(-1)' : undefined },
  })
}

export default PaperIcon
