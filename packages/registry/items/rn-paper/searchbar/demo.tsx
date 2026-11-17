import { useState } from 'react'
import { List, Searchbar, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

const LUGARES = ['Café Altura', 'Sushi Kento', 'Pizzería Napoli', 'Empanadas Doña Rosa', 'Sanguchería La Esquina']

export default function PaperSearchbarDemo() {
  const [q, setQ] = useState('pi')
  const res = LUGARES.filter((l) => l.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <PaperRoot style={{ gap: 8 }}>
      <Searchbar placeholder="Buscar restaurantes" value={q} onChangeText={setQ} />
      {res.length ? (
        res.map((r) => <List.Item key={r} title={r} description="A 1,2 km · Abierto" left={(p) => <List.Icon {...p} icon="food" />} />)
      ) : (
        <Text variant="bodyMedium" style={{ padding: 16, opacity: 0.7 }}>
          Sin resultados para “{q}”.
        </Text>
      )}
    </PaperRoot>
  )
}
