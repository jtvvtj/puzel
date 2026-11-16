import { useState } from 'react'

import {
  OptionSelect,
  type SelectOption,
} from '@reg/dashboardblocks/option-select/option-select'

type Rango = '7d' | '30d' | '90d' | '12m'

const rangos: SelectOption<Rango>[] = [
  { value: '7d', label: 'Últimos 7 días' },
  { value: '30d', label: 'Últimos 30 días' },
  { value: '90d', label: 'Últimos 90 días' },
  { value: '12m', label: 'Últimos 12 meses', disabled: true },
]

const paises: SelectOption[] = [
  { value: 'es', label: 'España', icon: <span aria-hidden>🇪🇸</span> },
  { value: 'mx', label: 'México', icon: <span aria-hidden>🇲🇽</span> },
  { value: 'ar', label: 'Argentina', icon: <span aria-hidden>🇦🇷</span> },
  { value: 'co', label: 'Colombia', icon: <span aria-hidden>🇨🇴</span> },
]

export default function Demo() {
  const [rango, setRango] = useState<Rango | null>('30d')
  const [pais, setPais] = useState<string | null>(null)
  return (
    <div className='flex w-full max-w-sm flex-col gap-4 p-6'>
      <label className='flex flex-col gap-1.5 text-sm font-medium'>
        Periodo
        <OptionSelect
          aria-label='Periodo'
          className='w-full'
          options={rangos}
          value={rango}
          onValueChange={setRango}
        />
      </label>
      <label className='flex flex-col gap-1.5 text-sm font-medium'>
        País de facturación
        <OptionSelect
          aria-label='País de facturación'
          className='w-full'
          options={paises}
          placeholder='Elige un país'
          value={pais}
          onValueChange={setPais}
        />
      </label>
      <OptionSelect
        aria-label='Periodo (compacto)'
        size='sm'
        options={rangos}
        value={rango}
        onValueChange={setRango}
      />
    </div>
  )
}
