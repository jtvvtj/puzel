import { View } from 'react-native-web'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@reg/rn-reusables/select/select'

export default function SelectDemo() {
  return (
    <View style={{ height: 380, width: 300, alignItems: 'center', paddingTop: 8 }}>
      <Select defaultOpen defaultValue={{ value: 'manzana', label: 'Manzana' }} style={{ alignSelf: 'center' }}>
        <SelectTrigger style={{ width: 240 }}>
          <SelectValue placeholder="Elige una fruta" />
        </SelectTrigger>
        <SelectContent width={240}>
          <SelectGroup>
            <SelectLabel>Frutas</SelectLabel>
            <SelectItem value="manzana" label="Manzana" />
            <SelectItem value="platano" label="Plátano" />
            <SelectItem value="arandano" label="Arándano" />
            <SelectItem value="uva" label="Uva" disabled />
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>Verduras</SelectLabel>
            <SelectItem value="zanahoria" label="Zanahoria" />
            <SelectItem value="brocoli" label="Brócoli" />
          </SelectGroup>
        </SelectContent>
      </Select>
    </View>
  )
}
