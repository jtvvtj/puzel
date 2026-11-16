import { useState } from 'react'
import { Checkbox, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

const INGREDIENTES = ['Tomate', 'Lechuga', 'Palta', 'Queso']

export default function PaperCheckboxDemo() {
  const [sel, setSel] = useState<string[]>(['Tomate', 'Palta'])
  const todos = sel.length === INGREDIENTES.length
  const toggle = (i: string) => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))
  return (
    <PaperRoot surface style={{ borderRadius: 16, paddingVertical: 8 }}>
      <Text variant="titleMedium" style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        Ingredientes
      </Text>
      <Checkbox.Item
        label="Seleccionar todos"
        mode="android"
        status={todos ? 'checked' : sel.length ? 'indeterminate' : 'unchecked'}
        onPress={() => setSel(todos ? [] : INGREDIENTES)}
      />
      {INGREDIENTES.map((i) => (
        <Checkbox.Item key={i} label={i} mode="android" status={sel.includes(i) ? 'checked' : 'unchecked'} onPress={() => toggle(i)} style={{ paddingLeft: 32 }} />
      ))}
      <Checkbox.Item label="Sin stock" mode="android" status="unchecked" disabled />
    </PaperRoot>
  )
}
