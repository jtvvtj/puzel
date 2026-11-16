/**
 * Tabs — pestañas estilo gluestack-ui (MIT) en StyleSheet. Variantes underlined / pill y
 * contenido por pestaña.
 */
import { useState, type ReactNode } from 'react'
import { Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

export type TabEntry = { value: string; label: string; content?: ReactNode }

export type TabsProps = { tabs?: TabEntry[]; defaultValue?: string; variant?: 'underlined' | 'pill'; style?: StyleProp<TextStyle> }

const DEFAULT: TabEntry[] = [
  { value: 'todo', label: 'Todo', content: 'Toda tu actividad reciente aparece aquí.' },
  { value: 'menciones', label: 'Menciones', content: 'Nadie te ha mencionado esta semana.' },
  { value: 'seguidores', label: 'Seguidores', content: '12 personas nuevas te siguen.' },
]

export function Tabs({ tabs = DEFAULT, defaultValue, variant = 'pill', style }: TabsProps) {
  const c = useGsTheme()
  const [value, setValue] = useState(defaultValue ?? tabs[0]?.value)
  const active = tabs.find((t) => t.value === value)
  return (
    <View style={[{ alignSelf: 'stretch', gap: 14 }, style]}>
      <View
        role="tablist"
        style={variant === 'pill' ? { flexDirection: 'row', backgroundColor: c.muted, borderRadius: RADIUS.lg, padding: 4 } : { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: c.border }}
      >
        {tabs.map((t) => {
          const on = t.value === value
          return (
            <Pressable
              key={t.value}
              role="tab"
              aria-selected={on}
              onPress={() => setValue(t.value)}
              style={[
                { flex: 1, alignItems: 'center', paddingVertical: 8 },
                variant === 'pill'
                  ? { borderRadius: RADIUS.md, backgroundColor: on ? c.background : 'transparent', shadowColor: '#000', shadowOpacity: on ? 0.08 : 0, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } }
                  : { borderBottomWidth: 2, borderBottomColor: on ? c.foreground : 'transparent', marginBottom: -1 },
              ]}
            >
              <RNText style={{ fontFamily: FONT, fontSize: 14, fontWeight: on ? '600' : '500', color: on ? c.foreground : c.mutedForeground }}>{t.label}</RNText>
            </Pressable>
          )
        })}
      </View>
      {active?.content != null ? (
        typeof active.content === 'string' ? (
          <RNText style={{ fontFamily: FONT, fontSize: 14, lineHeight: 21, color: c.mutedForeground }}>{active.content}</RNText>
        ) : (
          active.content
        )
      ) : null}
    </View>
  )
}
