import { useState } from 'react'
import { View } from 'react-native-web'
import { Chip, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

const FILTROS = ['Vegetariano', 'Sin gluten', 'Picante', 'Económico']

export default function PaperChipDemo() {
  const [activos, setActivos] = useState<string[]>(['Vegetariano'])
  const [etiquetas, setEtiquetas] = useState(['Santiago', 'Valparaíso', 'Concepción'])
  const toggle = (f: string) => setActivos((a) => (a.includes(f) ? a.filter((x) => x !== f) : [...a, f]))
  return (
    <PaperRoot style={{ gap: 12 }}>
      <Text variant="titleSmall">Filtros</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {FILTROS.map((f) => (
          <Chip key={f} mode="outlined" selected={activos.includes(f)} showSelectedOverlay onPress={() => toggle(f)}>
            {f}
          </Chip>
        ))}
      </View>
      <Text variant="titleSmall">Ciudades</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {etiquetas.map((e) => (
          <Chip key={e} icon="map-marker" onClose={() => setEtiquetas((xs) => xs.filter((x) => x !== e))}>
            {e}
          </Chip>
        ))}
      </View>
    </PaperRoot>
  )
}
