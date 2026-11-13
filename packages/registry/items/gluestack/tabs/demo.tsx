import { View } from 'react-native-web'
import { Tabs } from '@reg/gluestack/tabs/tabs'

export default function TabsDemo() {
  return (
    <View style={{ width: 340, gap: 28 }}>
      <Tabs />
      <Tabs
        variant="underlined"
        tabs={[
          { value: 'resumen', label: 'Resumen', content: 'Gastaste $1.240.000 este mes, 8% menos que en octubre.' },
          { value: 'gastos', label: 'Gastos' },
          { value: 'metas', label: 'Metas' },
        ]}
      />
    </View>
  )
}
