import {
  BREAKDOWN_OTHER_COLOR,
  BreakdownBar,
  BreakdownLegend,
  BreakdownTable,
  formatShare,
  getTotal,
  type BreakdownSegment,
} from '@reg/dashboardblocks/breakdown/breakdown'
import { formatCurrency } from '@reg/dashboardblocks/breakdown/format'

const segments: BreakdownSegment[] = [
  { label: 'Tienda online', value: 48_250, color: 'var(--color-chart-1)' },
  { label: 'Marketplaces', value: 27_900, color: 'var(--color-chart-2)' },
  { label: 'Tiendas físicas', value: 19_400, color: 'var(--color-chart-3)' },
  { label: 'Distribuidores', value: 8_750, color: 'var(--color-chart-4)' },
  { label: 'Otros', value: 3_100, color: BREAKDOWN_OTHER_COLOR },
]

const devices: BreakdownSegment[] = [
  { label: 'Móvil', value: 6_120, color: 'var(--color-chart-1)' },
  { label: 'Escritorio', value: 3_480, color: 'var(--color-chart-2)' },
  { label: 'Tablet', value: 640, color: 'var(--color-chart-3)' },
]

const eur = (value: number) => formatCurrency(value, { currency: 'EUR' })

export default function Demo() {
  const total = getTotal(segments)
  const deviceTotal = getTotal(devices)
  return (
    <div className='flex w-full max-w-3xl flex-col gap-8 p-6'>
      <section className='flex flex-col gap-3'>
        <div className='flex items-baseline justify-between'>
          <h3 className='text-sm font-medium'>Ingresos por canal</h3>
          <span className='text-lg font-semibold tabular-nums'>{eur(total)}</span>
        </div>
        <BreakdownBar segments={segments} />
        <BreakdownTable
          caption='Ingresos por canal en el primer trimestre'
          format={eur}
          labels={['Canal', 'Ingresos', 'Cuota']}
          segments={segments}
        />
      </section>
      <section className='flex flex-col gap-3'>
        <div className='flex items-baseline justify-between'>
          <h3 className='text-sm font-medium'>Sesiones por dispositivo</h3>
          <span className='text-muted-foreground text-sm'>
            Móvil {formatShare(devices[0]?.value ?? 0, deviceTotal)}
          </span>
        </div>
        <BreakdownBar className='h-2' segments={devices} />
        <BreakdownLegend items={devices} />
      </section>
    </div>
  )
}
