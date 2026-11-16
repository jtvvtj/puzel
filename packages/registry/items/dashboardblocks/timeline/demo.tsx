import {
  Timeline,
  type TimelineItem,
  TimelineStatusLabel,
} from '@reg/dashboardblocks/timeline/timeline'

const d = (iso: string) => new Date(`${iso}T00:00:00Z`)

const items: TimelineItem[] = [
  {
    end: d('2026-02-20'),
    group: 'Producto',
    id: 'investigacion',
    label: 'Investigación de usuarios',
    progress: 1,
    start: d('2026-01-12'),
    status: 'done',
  },
  {
    end: d('2026-04-10'),
    group: 'Producto',
    id: 'diseno',
    label: 'Nuevo panel de control',
    progress: 0.65,
    start: d('2026-02-16'),
    status: 'in-progress',
  },
  {
    end: d('2026-03-27'),
    group: 'Ingeniería',
    id: 'api',
    label: 'API de facturación',
    progress: 0.4,
    start: d('2026-02-02'),
    status: 'at-risk',
  },
  {
    end: d('2026-05-29'),
    group: 'Ingeniería',
    id: 'migracion',
    label: 'Migración a la nueva base de datos',
    progress: 0.15,
    start: d('2026-03-09'),
    status: 'in-progress',
  },
  {
    end: d('2026-06-26'),
    group: 'Lanzamiento',
    id: 'beta',
    label: 'Beta privada',
    start: d('2026-05-04'),
    status: 'planned',
  },
]

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-4 p-6'>
      <div>
        <h3 className='text-sm font-medium'>Hoja de ruta del primer semestre</h3>
        <p className='text-muted-foreground text-xs'>Enero – junio de 2026</p>
      </div>
      <Timeline
        end={d('2026-06-30')}
        items={items}
        label='Hoja de ruta del primer semestre'
        minWidth='36rem'
        now={new Date('2026-03-12T10:00:00Z')}
        start={d('2026-01-01')}
        unit='month'
      >
        <div className='flex flex-wrap gap-4 text-xs'>
          <TimelineStatusLabel showLabel status='done' />
          <TimelineStatusLabel showLabel status='in-progress' />
          <TimelineStatusLabel showLabel status='at-risk' />
          <TimelineStatusLabel showLabel status='planned' />
        </div>
      </Timeline>
    </div>
  )
}
