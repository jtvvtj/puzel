import { useEffect, useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Label, Select, YStack } from 'tamagui'

export type TamaguiSelectProps = {
  label?: string
  /** opciones separadas por coma */
  options?: string
  value?: string
  placeholder?: string
  size?: 'sm' | 'md' | 'lg'
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')

/** Select de Tamagui (Trigger + Content + Viewport + Items) con indicador del elegido. */
export function TamaguiSelect({
  label = 'Región',
  options = 'Metropolitana, Valparaíso, Biobío, Araucanía, Los Lagos',
  value = 'Valparaíso',
  placeholder = 'Elige una región',
  size = 'md',
}: TamaguiSelectProps) {
  const list = options.split(',').map((o) => o.trim()).filter(Boolean)
  const [v, setV] = useState(slug(value))
  useEffect(() => setV(slug(value)), [value])
  return (
    <TamaguiRoot alignItems="center">
      <YStack gap={6} width={260}>
        <Label htmlFor="tg-select" color="color">
          {label}
        </Label>
        <Select id="tg-select" size={size} value={v} onValueChange={setV}>
          <Select.Trigger width="100%">
            <Select.Value placeholder={placeholder} />
            <Select.Icon />
          </Select.Trigger>
          <Select.Content>
            <Select.ScrollUpButton />
            <Select.Viewport minWidth={220}>
              <Select.Group>
                <Select.Label>{label}</Select.Label>
                {list.map((o) => (
                  <Select.Item key={o} value={slug(o)} textValue={o}>
                    <Select.ItemText>{o}</Select.ItemText>
                    <Select.ItemIndicator marginLeft="auto" />
                  </Select.Item>
                ))}
              </Select.Group>
            </Select.Viewport>
            <Select.ScrollDownButton />
          </Select.Content>
        </Select>
      </YStack>
    </TamaguiRoot>
  )
}
