/**
 * Table — port de gluestack-ui (MIT) a StyleSheet. Tabla con encabezado, filas alternadas,
 * columnas alineables y pie opcional.
 */
import { Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

export type TableColumn = { key: string; title: string; align?: 'left' | 'right' | 'center'; flex?: number }

export type TableProps = {
  columns?: TableColumn[]
  rows?: Record<string, string | number>[]
  footer?: Record<string, string | number>
  striped?: boolean
  style?: StyleProp<TextStyle>
}

const COLS: TableColumn[] = [
  { key: 'producto', title: 'Producto', flex: 2 },
  { key: 'cant', title: 'Cant.', align: 'center' },
  { key: 'total', title: 'Total', align: 'right' },
]
const ROWS = [
  { producto: 'Café de origen 500 g', cant: 2, total: '$58.000' },
  { producto: 'Prensa francesa', cant: 1, total: '$89.900' },
  { producto: 'Taza de cerámica', cant: 4, total: '$64.000' },
]

export function Table({ columns = COLS, rows = ROWS, footer = { producto: 'Total', cant: 7, total: '$211.900' }, striped = true, style }: TableProps) {
  const c = useGsTheme()
  const cell = (col: TableColumn, v: unknown, bold = false, muted = false) => (
    <RNText
      key={col.key}
      numberOfLines={1}
      style={{ flex: col.flex ?? 1, textAlign: col.align ?? 'left', fontFamily: FONT, fontSize: muted ? 12 : 14, fontWeight: bold ? '700' : muted ? '600' : '400', color: muted ? c.mutedForeground : c.foreground, textTransform: muted ? 'uppercase' : 'none', letterSpacing: muted ? 0.4 : 0 }}
    >
      {String(v ?? '')}
    </RNText>
  )
  return (
    <View style={[{ alignSelf: 'stretch', borderWidth: 1, borderColor: c.border, borderRadius: RADIUS.lg, overflow: 'hidden', backgroundColor: c.card }, style]}>
      <View role="row" style={{ flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: c.muted, gap: 8 }}>
        {columns.map((col) => cell(col, col.title, false, true))}
      </View>
      {rows.map((r, i) => (
        <View key={i} role="row" style={{ flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 12, gap: 8, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: striped && i % 2 === 1 ? c.accent : 'transparent' }}>
          {columns.map((col) => cell(col, r[col.key]))}
        </View>
      ))}
      {footer ? (
        <View role="row" style={{ flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 12, gap: 8, borderTopWidth: 1, borderTopColor: c.border }}>
          {columns.map((col) => cell(col, footer[col.key], true))}
        </View>
      ) : null}
    </View>
  )
}
