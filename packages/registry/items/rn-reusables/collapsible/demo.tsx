import { View } from 'react-native-web'
import { Collapsible, CollapsibleContent, CollapsibleTrigger, useCollapsible } from '@reg/rn-reusables/collapsible/collapsible'
import { Text } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

function Row({ children }: { children: string }) {
  const c = useRnTheme()
  return (
    <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 10 }}>
      <Text variant="code" style={{ backgroundColor: 'transparent' }}>{children}</Text>
    </View>
  )
}

function Header() {
  const { open } = useCollapsible()
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text variant="small">@camila tiene 3 repositorios destacados</Text>
      <Text variant="muted">{open ? 'Ocultar ▲' : 'Ver todo ▼'}</Text>
    </View>
  )
}

export default function CollapsibleDemo() {
  return (
    <Collapsible style={{ maxWidth: 380 }}>
      <CollapsibleTrigger>
        <Header />
      </CollapsibleTrigger>
      <Row>expo-router-starter</Row>
      <CollapsibleContent>
        <Row>rn-reusables-kit</Row>
        <Row>mapas-offline</Row>
      </CollapsibleContent>
    </Collapsible>
  )
}
