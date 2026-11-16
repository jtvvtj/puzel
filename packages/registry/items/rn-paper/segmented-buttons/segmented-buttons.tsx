import { useEffect, useState } from 'react'
import { SegmentedButtons } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperSegmentedButtonsProps = {
  /** opciones separadas por coma */
  options?: string
  value?: string
  density?: 'regular' | 'small' | 'medium' | 'high'
}

/** SegmentedButtons MD3 (selector de una opción). */
export function PaperSegmentedButtons({ options = 'Día, Semana, Mes', value = 'Semana', density = 'regular' }: PaperSegmentedButtonsProps) {
  const list = options.split(',').map((o) => o.trim()).filter(Boolean)
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  return (
    <PaperRoot>
      <SegmentedButtons value={v} onValueChange={setV} density={density} buttons={list.map((o) => ({ value: o, label: o }))} />
    </PaperRoot>
  )
}
