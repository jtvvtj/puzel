import { View } from 'react-native-web'
import { Popover, PopoverContent, PopoverTrigger } from '@reg/rn-reusables/popover/popover'
import { Button } from '@reg/rn-reusables/button/button'
import { Input } from '@reg/rn-reusables/input/input'
import { Label } from '@reg/rn-reusables/label/label'
import { Text } from '@reg/rn-reusables/text/text'

export default function PopoverDemo() {
  return (
    <View style={{ height: 340, width: 320, alignItems: 'center', paddingTop: 8 }}>
      <Popover defaultOpen style={{ alignSelf: 'center' }}>
        <PopoverTrigger>
          <Button variant="outline">Dimensiones</Button>
        </PopoverTrigger>
        <PopoverContent width={300}>
          <View style={{ gap: 4 }}>
            <Text style={{ fontWeight: '600' }}>Dimensiones</Text>
            <Text variant="muted">Ajusta el tamaño de la capa seleccionada.</Text>
          </View>
          {[
            ['Ancho', '100%'],
            ['Ancho máx.', '300px'],
            ['Alto', '25px'],
          ].map(([l, v]) => (
            <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Label style={{ width: 84 }}>{l}</Label>
              <Input defaultValue={v} style={{ flex: 1, height: 34 }} />
            </View>
          ))}
        </PopoverContent>
      </Popover>
    </View>
  )
}
