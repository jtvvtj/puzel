import {
  CohortTable,
  RetentionBar,
  RetentionChange,
  type RetentionCohort,
} from '@reg/dashboardblocks/retention/retention'

const cohorts: RetentionCohort[] = [
  { label: 'Oct 2025', size: 1240, retained: [1240, 682, 545, 484, 446, 422] },
  { label: 'Nov 2025', size: 1385, retained: [1385, 789, 623, 554, 512] },
  { label: 'Dic 2025', size: 1102, retained: [1102, 595, 474, 421] },
  { label: 'Ene 2026', size: 1530, retained: [1530, 903, 734] },
  { label: 'Feb 2026', size: 1468, retained: [1468, 866] },
  { label: 'Mar 2026', size: 1610, retained: [1610, 612], filling: true },
]

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 p-6'>
      <div>
        <h3 className='text-sm font-medium'>Retención mensual por cohorte</h3>
        <p className='text-muted-foreground text-xs'>Usuarios activos desde su alta</p>
      </div>
      <CohortTable
        average
        averageLabel='Media'
        caption='Retención mensual por cohorte'
        cohortHeader='Cohorte'
        cohorts={cohorts}
        label='Retención mensual por cohorte'
        minWidth='32rem'
        periodName='Mes'
        sizeHeader='Usuarios'
      >
        <p className='text-muted-foreground text-xs'>
          La retención se estabiliza en torno al 35 % a partir del cuarto mes.
        </p>
      </CohortTable>
      <div className='flex flex-col gap-2'>
        <div className='flex items-baseline justify-between text-sm'>
          <span>Retención al mes 1</span>
          <span className='font-medium tabular-nums'>59 %</span>
        </div>
        <RetentionBar value={0.59} />
        <RetentionChange difference={0.041} versus='respecto a diciembre' />
      </div>
    </div>
  )
}
