import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Progress } from '@reg/gluestack/progress/progress'
import { Card, Header, PhoneScreen, Segmented, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type FinanceStatsProps = {
  title?: string
  totalSpent?: string
  budget?: string
  accent?: string
  dark?: boolean
}

const DATA = [
  [42, 58, 35, 71, 49, 88, 63],
  [61, 74, 52, 80, 69, 77, 90, 55, 66, 72, 84, 70],
]
const LABELS = [['L', 'M', 'M', 'J', 'V', 'S', 'D'], ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']]
const CATS = [
  { n: 'Comida y supermercado', v: 312400, pct: 78, c: '#22c55e', e: '🛒' },
  { n: 'Transporte', v: 84200, pct: 42, c: '#3b82f6', e: '🚇' },
  { n: 'Entretención', v: 61900, pct: 62, c: '#f59e0b', e: '🎬' },
  { n: 'Servicios básicos', v: 98700, pct: 91, c: '#ef4444', e: '💡' },
]

/** Análisis de gastos: gráfico de barras semanal/anual, presupuesto y categorías con barras de progreso (gluestack). */
export function FinanceStats({ title = 'Mis gastos', totalSpent = '$557.200', budget = '$700.000', accent = '#0ea5e9', dark = false }: FinanceStatsProps) {
  const p = pal(dark)
  const [range, setRange] = useState(0)
  const [sel, setSel] = useState(5)
  const data = DATA[range]!
  const max = Math.max(...data)
  return (
    <PhoneScreen bg={p.surface} dark={dark} header={<Header left="‹" title={title} right="⋯" color={p.text} />}>
      <View style={{ paddingHorizontal: 16, gap: 16 }}>
        <Segmented options={['Semana', 'Año']} value={range} onChange={(i) => { setRange(i); setSel(i ? 10 : 5) }} accent={p.text} fg={p.bg} bg={p.card} muted={p.muted} />
        <Card bg={p.card} border={p.border}>
          <Txt size={13} color={p.muted}>
            Total gastado
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <Txt size={30} weight="800" color={p.text}>
              {totalSpent}
            </Txt>
            <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: alpha('#22c55e', 0.14), marginBottom: 8 }}>
              <Txt size={11} weight="800" color="#16a34a">
                ↓ 8,2%
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 150, gap: range ? 6 : 12, marginTop: 14 }}>
            {data.map((v, i) => (
              <Pressable key={i} onPress={() => setSel(i)} style={{ flex: 1, alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                {i === sel ? (
                  <View style={{ position: 'absolute', top: 0, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 6, backgroundColor: p.text }}>
                    <Txt size={10} weight="700" color={p.bg}>
                      {`$${v}k`}
                    </Txt>
                  </View>
                ) : null}
                <View style={{ width: '100%', height: `${(v / max) * 72}%`, borderRadius: 8, backgroundColor: i === sel ? accent : alpha(accent, 0.22) }} />
                <Txt size={11} weight={i === sel ? '700' : '400'} color={i === sel ? p.text : p.muted}>
                  {LABELS[range]![i]}
                </Txt>
              </Pressable>
            ))}
          </View>
        </Card>
        <Card bg={p.card} border={p.border}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
            <Txt size={15} weight="700" color={p.text}>
              Presupuesto mensual
            </Txt>
            <Txt size={13} color={p.muted}>
              {totalSpent} / {budget}
            </Txt>
          </View>
          <Progress value={80} color={accent} size="lg" />
          <Txt size={12} color={p.muted} style={{ marginTop: 8 }}>
            Te quedan 16 días y $142.800 disponibles.
          </Txt>
        </Card>
        <Txt size={16} weight="700" color={p.text}>
          Por categoría
        </Txt>
        {CATS.map((c) => (
          <Card key={c.n} bg={p.card} border={p.border} pad={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: alpha(c.c, 0.14), alignItems: 'center', justifyContent: 'center' }}>
                <Sym c={c.e} size={17} />
              </View>
              <Txt size={14} weight="600" color={p.text} style={{ flex: 1 }}>
                {c.n}
              </Txt>
              <Txt size={14} weight="700" color={p.text}>
                ${c.v.toLocaleString('es-CL')}
              </Txt>
            </View>
            <Progress value={c.pct} color={c.c} size="sm" />
          </Card>
        ))}
      </View>
    </PhoneScreen>
  )
}
