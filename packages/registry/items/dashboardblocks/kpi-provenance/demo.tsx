import {
  KPIProvenance,
  type Provenance,
} from '@reg/dashboardblocks/kpi-provenance/kpi-provenance'

const ingresos: Provenance = {
  description:
    'Suma de los importes cobrados (sin IVA) de las facturas pagadas, menos reembolsos.',
  window: {
    from: new Date('2026-03-01T00:00:00Z'),
    to: new Date('2026-03-31T00:00:00Z'),
  },
  filters: { Moneda: 'EUR', Estado: 'Pagada', País: 'España' },
  query:
    "SELECT SUM(amount - refunded) FROM invoices WHERE status = 'paid' AND currency = 'EUR' AND paid_at BETWEEN '2026-03-01' AND '2026-03-31'",
  href: '#facturas',
}

const clientes: Provenance = {
  description: 'Cuentas con al menos una suscripción activa, contadas una sola vez.',
  window: null,
  filters: {},
  query: "SELECT COUNT(DISTINCT account_id) FROM subscriptions WHERE status = 'active'",
  href: '#suscripciones',
}

export default function Demo() {
  return (
    <div className='grid w-full max-w-3xl gap-4 p-6 sm:grid-cols-2'>
      <div className='bg-card flex flex-col gap-1 rounded-xl border p-4'>
        <span className='text-muted-foreground flex items-center gap-1 text-sm'>
          Ingresos de marzo
          <KPIProvenance label='¿Cómo se calcula?' provenance={ingresos} />
        </span>
        <span className='text-2xl font-semibold tabular-nums'>184.250 €</span>
      </div>
      <div className='bg-card flex flex-col gap-1 rounded-xl border p-4'>
        <span className='text-muted-foreground flex items-center gap-1 text-sm'>
          Clientes activos
          <KPIProvenance label='¿Cómo se calcula?' provenance={clientes} />
        </span>
        <span className='text-2xl font-semibold tabular-nums'>2.916</span>
      </div>
    </div>
  )
}
