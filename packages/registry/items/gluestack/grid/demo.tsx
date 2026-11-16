import { Text as RNText, View } from 'react-native-web'
import { Grid, GridItem } from '@reg/gluestack/grid/grid'

const tiles = [
  { t: 'Ventas', v: '$4,2 M', c: '#4f46e5' },
  { t: 'Pedidos', v: '1.284', c: '#0891b2' },
  { t: 'Clientes', v: '892', c: '#16a34a' },
  { t: 'Reembolsos', v: '12', c: '#e11d48' },
]

export default function GridDemo() {
  return (
    <View style={{ width: 360 }}>
      <Grid columns={2} gap={12}>
        <GridItem span={2}>
          <View style={{ backgroundColor: '#111827', borderRadius: 16, padding: 18 }}>
            <RNText style={{ color: '#9ca3af', fontSize: 13, fontFamily: 'Inter, system-ui' }}>Resumen de hoy</RNText>
            <RNText style={{ color: '#fff', fontSize: 26, fontWeight: '700', fontFamily: 'Inter, system-ui' }}>+18% vs. ayer</RNText>
          </View>
        </GridItem>
        {tiles.map((x) => (
          <GridItem key={x.t}>
            <View style={{ backgroundColor: x.c, borderRadius: 16, padding: 16, height: 96, justifyContent: 'space-between' }}>
              <RNText style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, fontFamily: 'Inter, system-ui' }}>{x.t}</RNText>
              <RNText style={{ color: '#fff', fontSize: 22, fontWeight: '700', fontFamily: 'Inter, system-ui' }}>{x.v}</RNText>
            </View>
          </GridItem>
        ))}
      </Grid>
    </View>
  )
}
