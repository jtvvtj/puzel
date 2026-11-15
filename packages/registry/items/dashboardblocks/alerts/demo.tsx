import {
  SeverityLabel,
  severityOrder,
  type AlertSeverity,
} from '@reg/dashboardblocks/alerts/alerts'

const alertas: { id: string; severity: AlertSeverity; title: string; time: string }[] = [
  { id: 'a1', severity: 'critical', title: 'API de pagos: tasa de error > 5 %', time: 'hace 3 min' },
  { id: 'a2', severity: 'warning', title: 'Latencia p95 de búsqueda por encima de 800 ms', time: 'hace 18 min' },
  { id: 'a3', severity: 'info', title: 'Despliegue programado de la base de datos', time: 'hace 1 h' },
  { id: 'a4', severity: 'resolved', title: 'Cola de correos saturada', time: 'hace 2 h' },
]

const etiquetas: Record<AlertSeverity, string> = {
  critical: 'Crítica',
  warning: 'Aviso',
  info: 'Info',
  resolved: 'Resuelta',
}

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-4 p-6'>
      <div className='flex flex-wrap gap-2'>
        {severityOrder.map((severity) => (
          <SeverityLabel key={severity} severity={severity}>
            {etiquetas[severity]}
          </SeverityLabel>
        ))}
      </div>
      <ul className='bg-card divide-y rounded-xl border'>
        {alertas.map((alerta) => (
          <li key={alerta.id} className='flex items-center gap-3 px-4 py-3 text-sm'>
            <SeverityLabel severity={alerta.severity} className='w-24 justify-center'>
              {etiquetas[alerta.severity]}
            </SeverityLabel>
            <span className='min-w-0 flex-1 truncate font-medium'>{alerta.title}</span>
            <span className='text-muted-foreground shrink-0 text-xs'>{alerta.time}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
