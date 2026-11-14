import { useState } from 'react'
import { View } from 'react-native-web'
import { Calendar, type DateRange } from '@reg/gluestack/calendar/calendar'
import { Text } from '@reg/gluestack/text/text'

const fmt = (d?: Date) => (d ? d.toLocaleDateString('es', { day: 'numeric', month: 'short' }) : '—')

export default function CalendarDemo() {
  const hoy = new Date()
  const [rango, setRango] = useState<DateRange>({
    start: new Date(hoy.getFullYear(), hoy.getMonth(), 12),
    end: new Date(hoy.getFullYear(), hoy.getMonth(), 16),
  })
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <Calendar
        mode="range"
        value={rango}
        onValueChange={(v) => setRango(v as DateRange)}
        isDateDisabled={(d) => d.getDay() === 0}
      />
      <Text size="sm" muted>
        Reserva: {fmt(rango.start)} → {fmt(rango.end)} · domingos cerrado
      </Text>
    </View>
  )
}
