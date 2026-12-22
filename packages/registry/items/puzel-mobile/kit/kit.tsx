/**
 * Kit de pantallas móviles de Puzel (original, MIT).
 * Primitivas compartidas por todas las pantallas de `puzel-mobile/*`, escritas con
 * componentes de React Native (renderizados en web con react-native-web):
 * marco de teléfono, barra de estado, encabezado, tab bar, botones, campos, chips, etc.
 * Los gradientes usan `backgroundImage` (solo web) con `backgroundColor` de respaldo.
 */
import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native-web'

export const FONT = 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

/** Paleta base clara/oscura de las pantallas. */
export const PALETTE = {
  light: { bg: '#ffffff', surface: '#f4f4f5', card: '#ffffff', text: '#0f172a', muted: '#64748b', border: '#e2e8f0' },
  dark: { bg: '#0b0b10', surface: '#17171f', card: '#1c1c26', text: '#f8fafc', muted: '#94a3b8', border: '#2a2a36' },
} as const
export type Palette = { bg: string; surface: string; card: string; text: string; muted: string; border: string }
export const pal = (dark?: boolean): Palette => (dark ? PALETTE.dark : PALETTE.light)

/** Mezcla un color hex con transparencia (ej. alpha('#4f46e5', 0.12)). */
export function alpha(hex: string, a: number): string {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6)
  const n = parseInt(full, 16)
  if (Number.isNaN(n)) return hex
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
}

// ───────────────────────── marco ─────────────────────────

export type PhoneScreenProps = {
  children?: ReactNode
  /** color de fondo de la pantalla */
  bg?: string
  /** estilo oscuro (barra de estado clara) */
  dark?: boolean
  /** encabezado fijo arriba (debajo de la barra de estado) */
  header?: ReactNode
  /** barra fija abajo (tab bar, botón de compra, input de chat…) */
  footer?: ReactNode
  /** si es false, el contenido no hace scroll (útil para mapas o reproductores) */
  scroll?: boolean
  /** ocultar el marco (bordes redondeados + sombra), p. ej. al exportar a Expo */
  frame?: boolean
  width?: number
  height?: number
  /** fondo especial (gradiente CSS, solo web) */
  backgroundImage?: string
}

/** Marco de teléfono 390×800 con isla dinámica, barra de estado e indicador de inicio. */
export function PhoneScreen({
  children,
  bg = '#ffffff',
  dark = false,
  header,
  footer,
  scroll = true,
  frame = true,
  width = 390,
  height = 800,
  backgroundImage,
}: PhoneScreenProps) {
  const fg = dark ? '#ffffff' : '#0f172a'
  return (
    <View
      style={{
        width,
        height,
        maxWidth: '100%',
        backgroundColor: bg,
        ...(backgroundImage ? { backgroundImage } : null),
        borderRadius: frame ? 44 : 0,
        overflow: 'hidden',
        ...(frame ? { borderWidth: 8, borderColor: '#0a0a0a', boxShadow: '0 30px 60px -20px rgba(15,23,42,0.45)' } : null),
        // fontFamily en un View solo aplica en react-native-web (herencia CSS); fuera del tipo ViewStyle
        ...({ fontFamily: FONT } as object),
      }}
    >
      <StatusBar color={fg} />
      {header}
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
      {footer}
      <View style={{ height: 20, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 120, height: 4, borderRadius: 4, backgroundColor: fg, opacity: 0.85 }} />
      </View>
    </View>
  )
}

export function StatusBar({ color = '#0f172a', time = '9:41' }: { color?: string; time?: string }) {
  return (
    <View style={{ height: 46, paddingHorizontal: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={{ color, fontSize: 15, fontWeight: '600', fontFamily: FONT, width: 60 }}>{time}</Text>
      <View style={{ width: 110, height: 30, borderRadius: 20, backgroundColor: '#000000' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, width: 60, justifyContent: 'flex-end' }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 1.5 }}>
          {[4, 6, 8, 10].map((h) => (
            <View key={h} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: color }} />
          ))}
        </View>
        <Text style={{ color, fontSize: 11, fontWeight: '700', fontFamily: FONT }}>5G</Text>
        <View style={{ width: 22, height: 11, borderRadius: 3, borderWidth: 1, borderColor: color, padding: 1 }}>
          <View style={{ width: '75%', height: '100%', borderRadius: 1.5, backgroundColor: color }} />
        </View>
      </View>
    </View>
  )
}

// ───────────────────────── tipografía ─────────────────────────

type TxtProps = {
  children?: ReactNode
  size?: number
  weight?: '400' | '500' | '600' | '700' | '800'
  color?: string
  align?: 'left' | 'center' | 'right'
  lines?: number
  style?: object
}
export function Txt({ children, size = 15, weight = '400', color = '#0f172a', align, lines, style }: TxtProps) {
  return (
    <Text numberOfLines={lines} style={{ fontFamily: FONT, fontSize: size, fontWeight: weight, color, textAlign: align, lineHeight: Math.round(size * 1.4), ...style }}>
      {children}
    </Text>
  )
}

/** Glifo/emoji usado como icono (portátil a Expo sin librerías de iconos). */
export function Sym({ c, size = 18, color, style }: { c: string; size?: number; color?: string; style?: object }) {
  return <Text style={{ fontSize: size, lineHeight: size * 1.2, color, textAlign: 'center', fontFamily: FONT, ...style }}>{c}</Text>
}

// ───────────────────────── navegación ─────────────────────────

export type HeaderProps = {
  title?: string
  subtitle?: string
  left?: string
  right?: string | ReactNode
  color?: string
  bg?: string
  large?: boolean
  onLeft?: () => void
  onRight?: () => void
  border?: string
}
export function Header({ title, subtitle, left, right, color = '#0f172a', bg = 'transparent', large, onLeft, onRight, border }: HeaderProps) {
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 18, paddingTop: 4, paddingBottom: large ? 14 : 10, borderBottomWidth: border ? 1 : 0, borderBottomColor: border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <View style={{ width: 44 }}>{left ? <IconButton icon={left} color={color} onPress={onLeft} /> : null}</View>
        <View style={{ flex: 1, alignItems: 'center' }}>
          {!large && title ? (
            <Txt size={17} weight="700" color={color} lines={1}>
              {title}
            </Txt>
          ) : null}
          {!large && subtitle ? (
            <Txt size={12} color={alpha(color.startsWith('#') ? color : '#0f172a', 0.6)}>
              {subtitle}
            </Txt>
          ) : null}
        </View>
        <View style={{ width: 44, alignItems: 'flex-end' }}>
          {typeof right === 'string' ? <IconButton icon={right} color={color} onPress={onRight} /> : right}
        </View>
      </View>
      {large && title ? (
        <View style={{ marginTop: 6 }}>
          <Txt size={30} weight="800" color={color}>
            {title}
          </Txt>
          {subtitle ? (
            <Txt size={14} color={alpha(color.startsWith('#') ? color : '#0f172a', 0.6)}>
              {subtitle}
            </Txt>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

export function IconButton({ icon, color = '#0f172a', bg, size = 40, onPress, badge }: { icon: string; color?: string; bg?: string; size?: number; onPress?: () => void; badge?: number }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }: { pressed: boolean }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: bg ?? (pressed ? 'rgba(127,127,127,0.15)' : 'transparent'),
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Sym c={icon} size={size * 0.48} color={color} />
      {badge ? (
        <View style={{ position: 'absolute', top: 4, right: 4, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
          <Txt size={10} weight="700" color="#ffffff" style={{ lineHeight: 14 }}>
            {badge > 9 ? '9+' : String(badge)}
          </Txt>
        </View>
      ) : null}
    </Pressable>
  )
}

export type TabItem = { icon: string; label: string; badge?: number }
export function TabBar({
  items,
  active: activeProp,
  accent = '#4f46e5',
  bg = '#ffffff',
  muted = '#94a3b8',
  border = '#e2e8f0',
  onChange,
}: {
  items: TabItem[]
  active?: number
  accent?: string
  bg?: string
  muted?: string
  border?: string
  onChange?: (i: number) => void
}) {
  const [inner, setInner] = useState(activeProp ?? 0)
  const active = activeProp ?? inner
  return (
    <View style={{ flexDirection: 'row', backgroundColor: bg, borderTopWidth: 1, borderTopColor: border, paddingTop: 8, paddingBottom: 2 }}>
      {items.map((it, i) => {
        const on = i === active
        return (
          <Pressable
            key={it.label}
            onPress={() => {
              setInner(i)
              onChange?.(i)
            }}
            style={{ flex: 1, alignItems: 'center', gap: 2 }}
          >
            <View>
              <Sym c={it.icon} size={21} color={on ? accent : muted} style={{ opacity: on ? 1 : 0.75 }} />
              {it.badge ? <View style={{ position: 'absolute', top: -2, right: -6, width: 9, height: 9, borderRadius: 5, backgroundColor: '#ef4444', borderWidth: 1.5, borderColor: bg }} /> : null}
            </View>
            <Txt size={11} weight={on ? '700' : '500'} color={on ? accent : muted}>
              {it.label}
            </Txt>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Pestañas segmentadas (control tipo iOS). */
export function Segmented({
  options,
  value,
  onChange,
  accent = '#0f172a',
  bg = '#f1f5f9',
  fg = '#ffffff',
  muted = '#64748b',
}: {
  options: string[]
  value: number
  onChange: (i: number) => void
  accent?: string
  bg?: string
  fg?: string
  muted?: string
}) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: bg, borderRadius: 14, padding: 4 }}>
      {options.map((o, i) => (
        <Pressable key={o} onPress={() => onChange(i)} style={{ flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center', backgroundColor: i === value ? accent : 'transparent' }}>
          <Txt size={13} weight="600" color={i === value ? fg : muted}>
            {o}
          </Txt>
        </Pressable>
      ))}
    </View>
  )
}

// ───────────────────────── controles ─────────────────────────

export type BtnProps = {
  label: string
  onPress?: () => void
  color?: string
  textColor?: string
  variant?: 'solid' | 'outline' | 'soft' | 'ghost'
  icon?: string
  iconRight?: string
  full?: boolean
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  style?: object
}
export function Btn({ label, onPress, color = '#4f46e5', textColor, variant = 'solid', icon, iconRight, full = true, size = 'lg', disabled, style }: BtnProps) {
  const h = size === 'lg' ? 54 : size === 'md' ? 44 : 34
  const fs = size === 'lg' ? 16 : size === 'md' ? 15 : 13
  const bg = variant === 'solid' ? color : variant === 'soft' ? alpha(color, 0.12) : 'transparent'
  const fg = textColor ?? (variant === 'solid' ? '#ffffff' : color)
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button"
      style={({ pressed }: { pressed: boolean }) => ({
        height: h,
        paddingHorizontal: size === 'sm' ? 14 : 20,
        borderRadius: size === 'sm' ? 10 : 16,
        backgroundColor: bg,
        borderWidth: variant === 'outline' ? 1.5 : 0,
        borderColor: color,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        alignSelf: full ? 'stretch' : 'flex-start',
        opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
        ...style,
      })}
    >
      {icon ? <Sym c={icon} size={fs + 2} color={fg} /> : null}
      <Txt size={fs} weight="700" color={fg}>
        {label}
      </Txt>
      {iconRight ? <Sym c={iconRight} size={fs + 2} color={fg} /> : null}
    </Pressable>
  )
}

export type FieldProps = {
  label?: string
  placeholder?: string
  value?: string
  onChangeText?: (v: string) => void
  secure?: boolean
  icon?: string
  right?: ReactNode
  dark?: boolean
  multiline?: boolean
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad'
  accent?: string
}
export function Field({ label, placeholder, value, onChangeText, secure, icon, right, dark, multiline, keyboardType, accent = '#4f46e5' }: FieldProps) {
  const [focus, setFocus] = useState(false)
  const p = pal(dark)
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Txt size={13} weight="600" color={p.muted}>
          {label}
        </Txt>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          gap: 10,
          minHeight: 52,
          paddingHorizontal: 14,
          paddingVertical: multiline ? 12 : 0,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor: focus ? accent : p.border,
          backgroundColor: dark ? p.surface : '#f8fafc',
        }}
      >
        {icon ? <Sym c={icon} size={17} color={p.muted} /> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={p.muted}
          secureTextEntry={secure}
          multiline={multiline}
          keyboardType={keyboardType}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={{ flex: 1, fontSize: 15, color: p.text, fontFamily: FONT, ...({ outlineStyle: 'none' } as object), minHeight: multiline ? 72 : undefined, paddingVertical: multiline ? 0 : 14 }}
        />
        {right}
      </View>
    </View>
  )
}

export function Toggle({ value, onChange, accent = '#22c55e', off = '#cbd5e1' }: { value: boolean; onChange: (v: boolean) => void; accent?: string; off?: string }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: value ? accent : off, padding: 3, justifyContent: 'center' }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#ffffff', transform: [{ translateX: value ? 20 : 0 }], boxShadow: '0 1px 3px rgba(0,0,0,0.25)' }} />
    </Pressable>
  )
}

export function Stepper({ value, onChange, min = 0, max = 99, color = '#0f172a', bg = '#f1f5f9' }: { value: number; onChange: (v: number) => void; min?: number; max?: number; color?: string; bg?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: bg, borderRadius: 12, padding: 3, gap: 4 }}>
      <IconButton icon="−" size={28} color={color} onPress={() => onChange(Math.max(min, value - 1))} />
      <Txt size={14} weight="700" color={color} style={{ minWidth: 18, textAlign: 'center' }}>
        {String(value)}
      </Txt>
      <IconButton icon="+" size={28} color={color} onPress={() => onChange(Math.min(max, value + 1))} />
    </View>
  )
}

// ───────────────────────── bloques ─────────────────────────

export function Avatar({ name, color = '#6366f1', size = 44, online, ring }: { name: string; color?: string; size?: number; online?: boolean; ring?: string }) {
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          backgroundImage: `linear-gradient(135deg, ${alpha(color, 0.75)}, ${color})`,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: ring ? 2.5 : 0,
          borderColor: ring,
        }}
      >
        <Txt size={size * 0.36} weight="700" color="#ffffff" style={{ lineHeight: size * 0.5 }}>
          {initials(name)}
        </Txt>
      </View>
      {online ? <View style={{ position: 'absolute', right: 0, bottom: 0, width: size * 0.28, height: size * 0.28, borderRadius: size, backgroundColor: '#22c55e', borderWidth: 2, borderColor: '#ffffff' }} /> : null}
    </View>
  )
}

export function Chip({ label, active, onPress, accent = '#4f46e5', icon, dark }: { label: string; active?: boolean; onPress?: () => void; accent?: string; icon?: string; dark?: boolean }) {
  const p = pal(dark)
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        height: 36,
        borderRadius: 18,
        backgroundColor: active ? accent : p.surface,
        borderWidth: 1,
        borderColor: active ? accent : p.border,
      }}
    >
      {icon ? <Sym c={icon} size={14} color={active ? '#ffffff' : p.text} /> : null}
      <Txt size={13} weight="600" color={active ? '#ffffff' : p.text}>
        {label}
      </Txt>
    </Pressable>
  )
}

export function Badge({ label, color = '#4f46e5', solid }: { label: string; color?: string; solid?: boolean }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: solid ? color : alpha(color, 0.14) }}>
      <Txt size={11} weight="700" color={solid ? '#ffffff' : color} style={{ lineHeight: 14 }}>
        {label}
      </Txt>
    </View>
  )
}

export function Card({ children, bg = '#ffffff', border = '#e2e8f0', pad = 16, radius = 20, style, onPress }: { children?: ReactNode; bg?: string; border?: string; pad?: number; radius?: number; style?: object; onPress?: () => void }) {
  const s = { backgroundColor: bg, borderRadius: radius, padding: pad, borderWidth: 1, borderColor: border, ...style }
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }: { pressed: boolean }) => ({ ...s, opacity: pressed ? 0.9 : 1 })}>
        {children}
      </Pressable>
    )
  return <View style={s}>{children}</View>
}

export function SectionTitle({ title, action, color = '#0f172a', accent = '#4f46e5', onAction }: { title: string; action?: string; color?: string; accent?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <Txt size={18} weight="700" color={color}>
        {title}
      </Txt>
      {action ? (
        <Pressable onPress={onAction}>
          <Txt size={13} weight="600" color={accent}>
            {action}
          </Txt>
        </Pressable>
      ) : null}
    </View>
  )
}

export function ListRow({
  icon,
  iconBg = '#eef2ff',
  iconColor = '#4f46e5',
  title,
  subtitle,
  right,
  chevron = true,
  onPress,
  dark,
  last,
}: {
  icon?: string
  iconBg?: string
  iconColor?: string
  title: string
  subtitle?: string
  right?: ReactNode
  chevron?: boolean
  onPress?: () => void
  dark?: boolean
  last?: boolean
}) {
  const p = pal(dark)
  return (
    <Pressable onPress={onPress} style={({ pressed }: { pressed: boolean }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: p.border, opacity: pressed ? 0.7 : 1 })}>
      {icon ? (
        <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: iconBg, alignItems: 'center', justifyContent: 'center' }}>
          <Sym c={icon} size={17} color={iconColor} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Txt size={15} weight="600" color={p.text}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt size={12} color={p.muted}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
      {chevron ? <Sym c="›" size={22} color={p.muted} /> : null}
    </Pressable>
  )
}

export function Bar({ value, color = '#4f46e5', track = '#e2e8f0', height = 8 }: { value: number; color?: string; track?: string; height?: number }) {
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, value))}%`, height: '100%', borderRadius: height, backgroundColor: color }} />
    </View>
  )
}

/** Bloque de color/gradiente que reemplaza fotos (sin dependencias de imágenes remotas). */
export function Thumb({ color = '#6366f1', emoji, size = 64, w, h, radius = 16, label }: { color?: string; emoji?: string; size?: number; w?: number | string; h?: number; radius?: number; label?: string }) {
  return (
    <View
      style={{
        width: w ?? size,
        height: h ?? size,
        borderRadius: radius,
        backgroundColor: color,
        backgroundImage: `linear-gradient(140deg, ${alpha(color, 0.55)}, ${color})`,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {emoji ? <Sym c={emoji} size={Math.min(h ?? size, typeof w === 'number' ? w : size) * 0.42} /> : null}
      {label ? (
        <Txt size={12} weight="700" color="#ffffff" style={{ marginTop: 4 }}>
          {label}
        </Txt>
      ) : null}
    </View>
  )
}

export function Divider({ color = '#e2e8f0', my = 12 }: { color?: string; my?: number }) {
  return <View style={{ height: 1, backgroundColor: color, marginVertical: my }} />
}

/** Mapa ilustrado (calles y manzanas) para pantallas de delivery/viajes, sin SDK de mapas. */
export function MapCanvas({ height = 360, dark, children }: { height?: number | string; dark?: boolean; children?: ReactNode }) {
  const ground = dark ? '#1b1f2a' : '#eef1ec'
  const block = dark ? '#232838' : '#e2e7df'
  const road = dark ? '#2f3548' : '#ffffff'
  const park = dark ? '#1f3a2c' : '#cfe8cf'
  const water = dark ? '#1c2c47' : '#c8dcf5'
  return (
    <View style={{ height, backgroundColor: ground, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: -40, top: 20, width: 160, height: 120, borderRadius: 60, backgroundColor: water, transform: [{ rotate: '-12deg' }] }} />
      <View style={{ position: 'absolute', right: 20, top: 150, width: 120, height: 90, borderRadius: 18, backgroundColor: park }} />
      {[30, 110, 190, 270, 350, 430].map((t, i) => (
        <View key={`b${t}`} style={{ position: 'absolute', top: t, left: (i % 2) * 40 + 10, width: 90, height: 50, borderRadius: 8, backgroundColor: block }} />
      ))}
      {[80, 160, 240, 320, 400].map((t) => (
        <View key={`h${t}`} style={{ position: 'absolute', top: t, left: 0, right: 0, height: 12, backgroundColor: road }} />
      ))}
      {[70, 180, 290].map((l) => (
        <View key={`v${l}`} style={{ position: 'absolute', left: l, top: 0, bottom: 0, width: 12, backgroundColor: road }} />
      ))}
      <View style={{ position: 'absolute', left: -20, top: 0, bottom: 0, width: 18, backgroundColor: road, transform: [{ rotate: '25deg' }, { translateX: 210 }] }} />
      {children}
    </View>
  )
}

export function MapPin({ x, y, color = '#ef4444', icon = '●', label }: { x: number | string; y: number | string; color?: string; icon?: string; label?: string }) {
  return (
    <View style={{ position: 'absolute', left: x, top: y, alignItems: 'center', transform: [{ translateX: -18 }, { translateY: -40 }] }}>
      {label ? (
        <View style={{ backgroundColor: '#0f172a', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginBottom: 4 }}>
          <Txt size={11} weight="700" color="#ffffff" style={{ lineHeight: 14 }}>
            {label}
          </Txt>
        </View>
      ) : null}
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: color, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#ffffff', boxShadow: '0 6px 14px rgba(0,0,0,0.25)' }}>
        <Sym c={icon} size={15} color="#ffffff" />
      </View>
    </View>
  )
}
