import { useState } from 'react'
import { View } from 'react-native-web'
import { Avatar, Badge, Bar, Btn, Card, Chip, Field, Header, ListRow, PhoneScreen, SectionTitle, Stepper, TabBar, Toggle, Txt } from '@reg/puzel-mobile/kit/kit'

/** Muestrario de las primitivas del kit dentro del marco de teléfono. */
export default function KitDemo() {
  const [on, setOn] = useState(true)
  const [qty, setQty] = useState(2)
  const [chip, setChip] = useState(0)
  const [email, setEmail] = useState('')
  return (
    <PhoneScreen header={<Header title="Kit Puzel Mobile" left="‹" right="⋯" />} footer={<TabBar items={[{ icon: '⌂', label: 'Inicio' }, { icon: '⌕', label: 'Buscar' }, { icon: '♡', label: 'Favoritos', badge: 2 }, { icon: '◉', label: 'Perfil' }]} />}>
      <View style={{ paddingHorizontal: 18, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name="Camila Rojas" online />
          <View style={{ flex: 1 }}>
            <Txt size={16} weight="700">
              Camila Rojas
            </Txt>
            <Txt size={13} color="#64748b">
              Diseñadora de producto
            </Txt>
          </View>
          <Badge label="Pro" />
        </View>
        <Field label="Correo" icon="✉" placeholder="tu@correo.cl" value={email} onChangeText={setEmail} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {['Todo', 'Nuevos', 'Ofertas'].map((l, i) => (
            <Chip key={l} label={l} active={chip === i} onPress={() => setChip(i)} />
          ))}
        </View>
        <Card>
          <SectionTitle title="Progreso semanal" action="Ver más" />
          <Bar value={68} />
          <Txt size={12} color="#64748b" style={{ marginTop: 8 }}>
            68% de tu meta completada
          </Txt>
        </Card>
        <Card pad={0} style={{ paddingHorizontal: 14 }}>
          <ListRow icon="🔔" title="Notificaciones" chevron={false} right={<Toggle value={on} onChange={setOn} />} />
          <ListRow icon="🛒" title="Cantidad" chevron={false} right={<Stepper value={qty} onChange={setQty} />} last />
        </Card>
        <View style={{ gap: 10 }}>
          <Btn label="Continuar" iconRight="→" />
          <Btn label="Más tarde" variant="soft" />
        </View>
      </View>
    </PhoneScreen>
  )
}
