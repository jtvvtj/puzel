import {
  InvoiceStatusLabel,
  MrrWaterfall,
  formatDaysUntil,
  getDaysUntil,
  getMrrMovement,
  getNetRevenueRetention,
  type InvoiceStatus,
  type MrrMovementInput,
} from '@reg/dashboardblocks/billing/billing'
import { formatCurrency, formatPercent } from '@reg/dashboardblocks/billing/format'

const movement: MrrMovementInput = {
  starting: 48_200,
  newBusiness: 6_400,
  expansion: 3_150,
  contraction: 1_280,
  churn: 2_340,
}

const { steps, ending } = getMrrMovement(movement)
const nrr = getNetRevenueRetention(movement)

const now = new Date('2026-03-12T10:00:00Z')
const renewal = new Date('2026-03-19T10:00:00Z')

const invoices: { id: string; cliente: string; importe: number; status: InvoiceStatus }[] = [
  { id: 'FAC-2026-0142', cliente: 'Lumen Estudio S.L.', importe: 1_290, status: 'paid' },
  { id: 'FAC-2026-0143', cliente: 'Ferretería Ortega', importe: 480, status: 'due' },
  { id: 'FAC-2026-0144', cliente: 'Clínica Dental Sol', importe: 2_150, status: 'overdue' },
  { id: 'FAC-2026-0145', cliente: 'Viveros del Norte', importe: 760, status: 'failed' },
  { id: 'FAC-2026-0146', cliente: 'Bodegas Arnau', importe: 0, status: 'granted' },
]

const eur = (value: number) => formatCurrency(value, { currency: 'EUR' })

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 p-6'>
      <div className='flex flex-wrap items-baseline justify-between gap-2'>
        <div>
          <p className='text-muted-foreground text-sm'>MRR al cierre de marzo</p>
          <p className='text-2xl font-semibold tabular-nums'>{eur(ending)}</p>
        </div>
        <p className='text-muted-foreground text-sm'>
          Retención neta {formatPercent(nrr)} · renovación{' '}
          {formatDaysUntil(getDaysUntil(renewal, now))}
        </p>
      </div>
      <MrrWaterfall
        animated={false}
        className='h-64'
        formatter={(value) => formatCurrency(value, { compact: true, currency: 'EUR' })}
        label='Movimiento de MRR en marzo'
        steps={steps}
        tooltipFormatter={eur}
      />
      <ul className='divide-border flex flex-col divide-y text-sm'>
        {invoices.map((invoice) => (
          <li key={invoice.id} className='flex items-center justify-between gap-4 py-2'>
            <span className='flex flex-col'>
              <span className='font-medium'>{invoice.cliente}</span>
              <span className='text-muted-foreground text-xs'>{invoice.id}</span>
            </span>
            <span className='flex items-center gap-3'>
              <span className='tabular-nums'>{eur(invoice.importe)}</span>
              <InvoiceStatusLabel status={invoice.status} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
