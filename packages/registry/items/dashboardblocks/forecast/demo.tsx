import {
  ForecastLegend,
  ForecastStatusLabel,
  ProjectionBar,
  getProjectionStatus,
} from '@reg/dashboardblocks/forecast/forecast'

const eur = (value: number) =>
  new Intl.NumberFormat('es-ES', {
    currency: 'EUR',
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(value)

const goals = [
  { current: 182_000, label: 'Ingresos del trimestre', projected: 268_000, target: 250_000 },
  { current: 41_500, label: 'Nuevas suscripciones', projected: 58_900, target: 60_000 },
  { current: 12_300, label: 'Ventas en tienda física', projected: 19_800, target: 26_000 },
]

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 p-6'>
      <div className='flex flex-wrap items-center gap-2'>
        <ForecastStatusLabel status='reached' label='Objetivo alcanzado' />
        <ForecastStatusLabel status='on-track' label='En camino' />
        <ForecastStatusLabel status='at-risk' label='En riesgo' />
        <ForecastStatusLabel status='off-track' label='Desviado' />
      </div>
      <div className='flex flex-col gap-5'>
        {goals.map((goal) => {
          const status = getProjectionStatus(goal.projected, goal.target)
          const labels = {
            'at-risk': 'En riesgo',
            'off-track': 'Desviado',
            'on-track': 'En camino',
            reached: 'Objetivo alcanzado',
          } as const
          return (
            <div key={goal.label} className='flex flex-col gap-2'>
              <div className='flex items-center justify-between gap-2 text-sm'>
                <span className='font-medium'>{goal.label}</span>
                <ForecastStatusLabel label={labels[status]} status={status} variant='text' />
              </div>
              <ProjectionBar
                current={goal.current}
                projected={goal.projected}
                target={goal.target}
              />
              <div className='text-muted-foreground flex justify-between text-xs tabular-nums'>
                <span>Actual: {eur(goal.current)}</span>
                <span>Previsión: {eur(goal.projected)}</span>
                <span>Objetivo: {eur(goal.target)}</span>
              </div>
            </div>
          )
        })}
      </div>
      <ForecastLegend
        items={[
          { label: 'Acumulado', shape: 'bar' },
          { label: 'Proyección', shape: 'striped' },
          { label: 'Objetivo', shape: 'marker' },
        ]}
      />
    </div>
  )
}
