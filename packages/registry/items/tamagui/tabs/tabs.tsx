import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Separator, Tabs, Text } from 'tamagui'

export type TamaguiTabsProps = {
  /** pestañas separadas por coma */
  tabs?: string
  defaultTab?: string
  size?: 'sm' | 'md' | 'lg'
}

/** Tabs de Tamagui (List + Tab + Content) con pestaña activa resaltada. */
export function TamaguiTabs({ tabs = 'Resumen, Actividad, Ajustes', defaultTab = 'Resumen', size = 'md' }: TamaguiTabsProps) {
  const list = tabs.split(',').map((t) => t.trim()).filter(Boolean)
  const first = list.includes(defaultTab) ? defaultTab : list[0] ?? ''
  return (
    <TamaguiRoot>
      <Tabs
        key={list.join('|')}
        defaultValue={first}
        orientation="horizontal"
        flexDirection="column"
        size={size}
        borderRadius={12}
        borderWidth={1}
        borderColor="border-color"
        overflow="hidden"
      >
        <Tabs.List>
          {list.map((t) => (
            <Tabs.Tab key={t} value={t} flex={1} activeTheme="accent">
              {t}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Separator />
        {list.map((t) => (
          <Tabs.Content key={t} value={t} padding={16} backgroundColor="background">
            <Text fontSize={14} color="color">
              {`Contenido de «${t}».`}
            </Text>
          </Tabs.Content>
        ))}
      </Tabs>
    </TamaguiRoot>
  )
}
