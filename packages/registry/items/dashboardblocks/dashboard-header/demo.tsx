import { PlusIcon } from 'lucide-react'
import { useState } from 'react'

import {
  AddFilterMenu,
  CompareToggle,
  DashboardHeaderTitle,
  DateRangePicker,
  type DateRangePreset,
  ExportMenu,
  type Filter,
  type FilterField,
  FilterChip,
  FilterMenu,
  isSameFilter,
} from '@reg/dashboardblocks/dashboard-header/dashboard-header'

const today = new Date('2026-03-12T10:00:00Z')

const fields: FilterField[] = [
  { field: 'País', values: ['España', 'México', 'Argentina', 'Colombia'] },
  { field: 'Canal', values: ['Orgánico', 'Pago', 'Email', 'Referidos'] },
  { field: 'Dispositivo', values: ['Escritorio', 'Móvil', 'Tableta'] },
]

const plans = ['Gratis', 'Pro', 'Empresa']

export default function Demo() {
  const [range, setRange] = useState<DateRangePreset>('30d')
  const [compare, setCompare] = useState(true)
  const [plan, setPlan] = useState<string | null>(null)
  const [filters, setFilters] = useState<Filter[]>([
    { field: 'País', value: 'España' },
    { field: 'Canal', value: 'Orgánico' },
  ])

  const toggleFilter = (filter: Filter, active: boolean) =>
    setFilters((current) =>
      active
        ? [...current, filter]
        : current.filter((item) => !isSameFilter(item, filter)),
    )

  return (
    <div className='flex w-full max-w-3xl flex-col gap-4 p-6'>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <DashboardHeaderTitle
          description='Visitas, registros e ingresos de tu tienda online'
          title='Resumen'
        />
        <ExportMenu
          formats={[
            { label: 'Exportar como CSV', value: 'csv' },
            { label: 'Exportar como PNG', value: 'png' },
          ]}
          onExport={() => {}}
        />
      </div>
      <div className='flex flex-wrap items-center gap-2'>
        <DateRangePicker
          onValueChange={setRange}
          size='sm'
          today={today}
          value={range}
        />
        <CompareToggle checked={compare} label='Comparar' onCheckedChange={setCompare} />
        <FilterMenu
          allLabel='Todos los planes'
          label='Plan'
          onValueChange={setPlan}
          options={plans}
          value={plan}
        >
          {plan ? `Plan: ${plan}` : 'Todos los planes'}
        </FilterMenu>
        <AddFilterMenu fields={fields} onFilterChange={toggleFilter} value={filters}>
          <PlusIcon />
          Añadir filtro
        </AddFilterMenu>
      </div>
      {filters.length > 0 && (
        <div className='flex flex-wrap gap-2'>
          {filters.map((filter) => (
            <FilterChip
              key={`${filter.field}-${filter.value}`}
              field={filter.field}
              onRemove={() => toggleFilter(filter, false)}
              value={filter.value}
            />
          ))}
        </div>
      )}
    </div>
  )
}
