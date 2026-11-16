/**
 * Grid — port de gluestack-ui (MIT) a StyleSheet. Rejilla de N columnas con espaciado; cada hijo
 * puede ocupar varias columnas con <GridItem span={n}>.
 */
import { Children, createContext, isValidElement, useContext, type ReactNode } from 'react'
import { View, type StyleProp, type TextStyle } from 'react-native-web'

const Ctx = createContext({ columns: 2, gap: 12 })

export function Grid({ children, columns = 2, gap = 12, style }: { children?: ReactNode; columns?: number; gap?: number; style?: StyleProp<TextStyle> }) {
  return (
    <Ctx.Provider value={{ columns, gap }}>
      <View style={[{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -gap / 2, marginVertical: -gap / 2, alignSelf: 'stretch' }, style]}>
        {Children.map(children, (ch) => (isValidElement(ch) && (ch.type as unknown) === GridItem ? ch : <GridItem>{ch}</GridItem>))}
      </View>
    </Ctx.Provider>
  )
}

export function GridItem({ children, span = 1, style }: { children?: ReactNode; span?: number; style?: StyleProp<TextStyle> }) {
  const { columns, gap } = useContext(Ctx)
  const pct = (Math.min(span, columns) / columns) * 100
  return <View style={[{ width: `${pct}%`, padding: gap / 2 }, style]}>{children}</View>
}
