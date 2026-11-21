import { AppWindow, BadgeCheck, Box, ChartColumn, CircleUser, Command, CreditCard, Footprints, GalleryHorizontal, Grid3x3, HelpCircle, Image, Keyboard, LayoutDashboard, LayoutPanelTop, List, Loader, Lock, Megaphone, Menu, MessageSquareQuote, MousePointer2, MousePointerClick, Navigation, PanelsTopLeft, Rows3, ScrollText, Smartphone, Sparkles, SquareStack, Table, TextCursorInput, ToggleRight, Type, Wallpaper, Bell, Shapes } from '@/components/icons'
import type { LucideIcon } from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  button: MousePointerClick, card: SquareStack, 'text-animation': Type, background: Wallpaper, effect: Sparkles, loader: Loader,
  input: TextCursorInput, form: Keyboard, toggle: ToggleRight, navigation: Navigation, hero: LayoutPanelTop, feature: Grid3x3,
  pricing: CreditCard, testimonial: MessageSquareQuote, footer: Footprints, cta: Megaphone, faq: HelpCircle, dialog: AppWindow,
  menu: Menu, tabs: PanelsTopLeft, table: Table, chart: ChartColumn, dashboard: LayoutDashboard, auth: Lock, layout: Rows3,
  list: List, media: Image, carousel: GalleryHorizontal, badge: BadgeCheck, avatar: CircleUser, feedback: Bell,
  cursor: MousePointer2, scroll: ScrollText, '3d': Box, icon: Shapes, 'mobile-screen': Smartphone, misc: Command,
}

export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const Icon = ICONS[category] ?? Command
  return <Icon className={className} aria-hidden />
}
