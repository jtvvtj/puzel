/**
 * Calendar — port de gluestack-ui (MIT) a StyleSheet. El original usa
 * @gluestack-ui/core/calendar + date-fns; aquí es autocontenido (Date nativo), con los mismos
 * modos de selección: `single`, `multiple` y `range`. Navegación por mes, día de hoy marcado,
 * fechas mín./máx., días deshabilitados, números de semana opcionales y nombres en español.
 */
import { useMemo, useState } from 'react'
import { Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

/** Rol ARIA solo-web: react-native-web lo emite tal cual, pero los tipos de RN no lo incluyen. */
const webRole = (r?: string) => r as never

export type CalendarMode = 'single' | 'multiple' | 'range'
export type DateRange = { start?: Date; end?: Date }

export type CalendarProps = {
  mode?: CalendarMode
  /** single: Date · multiple: Date[] · range: { start, end } */
  value?: Date | Date[] | DateRange
  defaultValue?: Date | Date[] | DateRange
  onValueChange?: (v: Date | Date[] | DateRange) => void
  /** mes visible al inicio (por defecto, el del valor o el actual) */
  defaultMonth?: Date
  minDate?: Date
  maxDate?: Date
  isDateDisabled?: (d: Date) => boolean
  /** 0 = domingo, 1 = lunes */
  weekStartsOn?: 0 | 1
  showWeekNumbers?: boolean
  locale?: string
  color?: string
  style?: StyleProp<TextStyle>
}

const sameDay = (a?: Date, b?: Date) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

function weekNumber(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - day)
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  return Math.ceil(((t.getTime() - y0.getTime()) / 86400000 + 1) / 7)
}

function firstOf(v: CalendarProps['value']): Date | undefined {
  if (!v) return undefined
  if (v instanceof Date) return v
  if (Array.isArray(v)) return v[0]
  return v.start
}

export function Calendar({
  mode = 'single',
  value,
  defaultValue,
  onValueChange,
  defaultMonth,
  minDate,
  maxDate,
  isDateDisabled,
  weekStartsOn = 1,
  showWeekNumbers = false,
  locale = 'es',
  color,
  style,
}: CalendarProps) {
  const c = useGsTheme()
  const accent = color || c.primary
  const accentFg = color ? '#ffffff' : c.primaryForeground
  const [inner, setInner] = useState<CalendarProps['value']>(defaultValue)
  const current = value ?? inner
  const initial = defaultMonth ?? firstOf(current) ?? new Date()
  const [month, setMonth] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1))
  const today = new Date()

  const monthLabel = useMemo(() => {
    const s = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month)
    return s.charAt(0).toUpperCase() + s.slice(1)
  }, [month, locale])

  const weekDays = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' })
    // 2024-01-07 fue domingo
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 7 + ((i + weekStartsOn) % 7))).replace('.', '').slice(0, 2))
  }, [locale, weekStartsOn])

  const weeks = useMemo(() => {
    const first = new Date(month)
    const offset = (first.getDay() - weekStartsOn + 7) % 7
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset)
    const out: Date[][] = []
    for (let w = 0; w < 6; w++) {
      const row: Date[] = []
      for (let d = 0; d < 7; d++) row.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d))
      out.push(row)
    }
    // quitar la última semana si queda entera fuera del mes
    if (out[5]![0]!.getMonth() !== month.getMonth()) out.pop()
    return out
  }, [month, weekStartsOn])

  const disabled = (d: Date) =>
    (minDate && startOfDay(d) < startOfDay(minDate)) || (maxDate && startOfDay(d) > startOfDay(maxDate)) || (isDateDisabled?.(d) ?? false)

  const isSelected = (d: Date) => {
    if (!current) return false
    if (current instanceof Date) return sameDay(current, d)
    if (Array.isArray(current)) return current.some((x) => sameDay(x, d))
    return sameDay(current.start, d) || sameDay(current.end, d)
  }
  const inRange = (d: Date) => {
    if (mode !== 'range' || !current || current instanceof Date || Array.isArray(current) || !current.start || !current.end) return false
    const t = startOfDay(d).getTime()
    return t > startOfDay(current.start).getTime() && t < startOfDay(current.end).getTime()
  }

  const select = (d: Date) => {
    let next: CalendarProps['value']
    if (mode === 'single') next = d
    else if (mode === 'multiple') {
      const arr = Array.isArray(current) ? current : []
      next = arr.some((x) => sameDay(x, d)) ? arr.filter((x) => !sameDay(x, d)) : [...arr, d]
    } else {
      const r = current && !(current instanceof Date) && !Array.isArray(current) ? current : {}
      if (!r.start || r.end) next = { start: d, end: undefined }
      else next = d < r.start ? { start: d, end: r.start } : { start: r.start, end: d }
    }
    setInner(next)
    onValueChange?.(next!)
  }

  const canPrev = !minDate || new Date(month.getFullYear(), month.getMonth(), 0) >= startOfDay(new Date(minDate.getFullYear(), minDate.getMonth(), 1))
  const canNext = !maxDate || new Date(month.getFullYear(), month.getMonth() + 1, 1) <= maxDate
  const navBtn = (label: string, enabled: boolean, delta: number) => (
    <Pressable
      aria-label={delta < 0 ? 'Mes anterior' : 'Mes siguiente'}
      disabled={!enabled}
      onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1))}
      style={{ width: 32, height: 32, borderRadius: RADIUS.md, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', opacity: enabled ? 1 : 0.35 }}
    >
      <RNText style={{ fontFamily: FONT, fontSize: 16, color: c.foreground }}>{label}</RNText>
    </Pressable>
  )
  const cell = 38

  return (
    <View
      style={[
        { alignSelf: 'flex-start', padding: 14, gap: 10, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: c.border, backgroundColor: c.background },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        {navBtn('‹', canPrev, -1)}
        <RNText aria-live="polite" style={{ fontFamily: FONT, fontSize: 15, fontWeight: '600', color: c.foreground }}>{monthLabel}</RNText>
        {navBtn('›', canNext, 1)}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {showWeekNumbers ? <View style={{ width: 28 }} /> : null}
        {weekDays.map((w, i) => (
          <RNText key={i} style={{ width: cell, textAlign: 'center', fontFamily: FONT, fontSize: 12, color: c.mutedForeground }}>{w}</RNText>
        ))}
      </View>
      <View role="grid" style={{ gap: 2 }}>
        {weeks.map((row, wi) => (
          <View key={wi} role="row" style={{ flexDirection: 'row' }}>
            {showWeekNumbers ? (
              <RNText style={{ width: 28, lineHeight: cell, fontFamily: FONT, fontSize: 11, color: c.mutedForeground }}>{weekNumber(row[0]!)}</RNText>
            ) : null}
            {row.map((d) => {
              const outside = d.getMonth() !== month.getMonth()
              const sel = isSelected(d)
              const mid = inRange(d)
              const off = disabled(d)
              const isToday = sameDay(d, today)
              return (
                <Pressable
                  key={d.toISOString()}
                  role={webRole('gridcell')}
                  aria-selected={sel}
                  aria-disabled={off}
                  disabled={off}
                  onPress={() => select(d)}
                  style={{
                    width: cell,
                    height: cell,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: mid ? 0 : RADIUS.md,
                    backgroundColor: sel ? accent : mid ? c.accent : 'transparent',
                  }}
                >
                  <RNText
                    style={{
                      fontFamily: FONT,
                      fontSize: 14,
                      fontWeight: sel || isToday ? '600' : '400',
                      color: sel ? accentFg : off ? c.mutedForeground : outside ? c.mutedForeground : c.foreground,
                      opacity: off ? 0.4 : outside ? 0.55 : 1,
                      textDecorationLine: off ? 'line-through' : 'none',
                    }}
                  >
                    {d.getDate()}
                  </RNText>
                  {isToday && !sel ? <View style={{ position: 'absolute', bottom: 5, width: 4, height: 4, borderRadius: 2, backgroundColor: accent }} /> : null}
                </Pressable>
              )
            })}
          </View>
        ))}
      </View>
    </View>
  )
}
