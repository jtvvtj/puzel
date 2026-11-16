import { useState } from 'react'
import { View } from 'react-native-web'
import { Divider, Switch, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

function Fila({ titulo, detalle, value, onChange, disabled }: { titulo: string; detalle: string; value: boolean; onChange?: (v: boolean) => void; disabled?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12 }}>
      <View style={{ flex: 1 }}>
        <Text variant="bodyLarge">{titulo}</Text>
        <Text variant="bodySmall" style={{ opacity: 0.7 }}>
          {detalle}
        </Text>
      </View>
      <Switch value={value} onValueChange={onChange} disabled={disabled} />
    </View>
  )
}

export default function PaperSwitchDemo() {
  const [wifi, setWifi] = useState(true)
  const [ubicacion, setUbicacion] = useState(false)
  return (
    <PaperRoot surface style={{ paddingHorizontal: 16, borderRadius: 16 }}>
      <Fila titulo="Wi-Fi" detalle="Conectado a Casa_5G" value={wifi} onChange={setWifi} />
      <Divider />
      <Fila titulo="Ubicación" detalle="Mejora las sugerencias cercanas" value={ubicacion} onChange={setUbicacion} />
      <Divider />
      <Fila titulo="Copia en la nube" detalle="Requiere plan Pro" value={false} disabled />
    </PaperRoot>
  )
}
