import { Text as RNText, View } from 'react-native-web'
import { Fab } from '@reg/gluestack/fab/fab'
import { useGsTheme } from '@reg/gluestack/box/tokens'

export default function FabDemo() {
  const c = useGsTheme()
  return (
    <View style={{ position: 'relative', width: 340, height: 300, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.muted, padding: 16, gap: 10, overflow: 'hidden' }}>
      {['Reunión de equipo · 10:00', 'Llamar a proveedor · 12:30', 'Revisar diseño · 16:00'].map((t) => (
        <View key={t} style={{ backgroundColor: c.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }}>
          <RNText style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: 14, color: c.foreground }}>{t}</RNText>
        </View>
      ))}
      <Fab placement="bottom right" label="Nueva tarea" color="#4f46e5" />
      <Fab placement="bottom left" label="" icon="✎" size="sm" />
    </View>
  )
}
