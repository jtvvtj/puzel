import { useState } from 'react'
import { Searchbar } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperSearchbarProps = {
  placeholder?: string
  mode?: 'bar' | 'view'
  loading?: boolean
}

/** Barra de búsqueda MD3 de React Native Paper. */
export function PaperSearchbar({ placeholder = 'Buscar restaurantes', mode = 'bar', loading = false }: PaperSearchbarProps) {
  const [q, setQ] = useState('')
  return (
    <PaperRoot>
      <Searchbar placeholder={placeholder} value={q} onChangeText={setQ} mode={mode} loading={loading} />
    </PaperRoot>
  )
}
