import {
  StatusIndicator,
  StatusLegend,
  UptimeBar,
  formatUptime,
  getUptime,
  type StatusLevel,
  type UptimeDay,
} from '@reg/dashboardblocks/status/status'

const start = new Date('2026-03-12T10:00:00Z')

const incidents: Record<number, Omit<UptimeDay, 'label'>> = {
  12: { status: 'degraded', uptime: 99.4, note: 'Latencia alta en la API de pagos' },
  37: { status: 'maintenance', uptime: 100, note: 'Migración programada de la base de datos' },
  58: { status: 'partial', uptime: 96.8, note: 'Fallos intermitentes en webhooks' },
  74: { status: 'major', uptime: 81.2, note: 'Caída del balanceador en eu-west-1' },
  83: { status: 'degraded', uptime: 99.7 },
}

const days: UptimeDay[] = Array.from({ length: 90 }, (_, index): UptimeDay => {
  const date = new Date(start.getTime() + index * 86_400_000)
  const label = date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
  if (index < 3) return { label, status: 'unknown' }
  return { label, ...(incidents[index] ?? { status: 'operational', uptime: 100 }) }
})

const services: { name: string; status: StatusLevel }[] = [
  { name: 'API', status: 'operational' },
  { name: 'Panel web', status: 'degraded' },
  { name: 'Webhooks', status: 'partial' },
  { name: 'Base de datos', status: 'maintenance' },
]

const legend: StatusLevel[] = ['operational', 'degraded', 'partial', 'major', 'maintenance']

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 p-6'>
      <ul className='flex flex-col gap-2'>
        {services.map((service) => (
          <li key={service.name} className='flex items-center justify-between text-sm'>
            <span className='font-medium'>{service.name}</span>
            <StatusIndicator status={service.status} />
          </li>
        ))}
      </ul>
      <div className='flex flex-col gap-2'>
        <div className='flex items-center justify-between text-sm'>
          <span className='flex items-center gap-2 font-medium'>
            <StatusIndicator status='operational' hideLabel />
            API pública
          </span>
          <span className='text-muted-foreground'>
            {formatUptime(getUptime(days))} de disponibilidad
          </span>
        </div>
        <UptimeBar days={days} label='API pública' />
        <StatusLegend statuses={legend} />
      </div>
    </div>
  )
}
