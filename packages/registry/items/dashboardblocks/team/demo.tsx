import {
  AvatarStack,
  type Person,
  PersonAvatar,
  PresenceLabel,
  WorkloadBar,
  WorkloadLegend,
  workloadFill,
  workloadOpenFill,
} from '@reg/dashboardblocks/team/team'

const people: Person[] = [
  { id: 'lucia', name: 'Lucía Fernández', presence: 'online' },
  { id: 'javier', name: 'Javier Morales', presence: 'away' },
  { id: 'carmen', name: 'Carmen Ruiz', presence: 'online' },
  { id: 'diego', name: 'Diego Navarro', presence: 'offline' },
  { id: 'marta', name: 'Marta Gil', presence: 'online' },
  { id: 'pablo', name: 'Pablo Ortega', presence: 'offline' },
  { id: 'elena', name: 'Elena Castro', presence: 'away' },
]

const workload = [
  { assigned: 18, capacity: 20, done: 11, id: 'lucia' },
  { assigned: 26, capacity: 20, done: 9, id: 'javier' },
  { assigned: 12, capacity: 20, done: 10, id: 'carmen' },
]

const presenceLabels = { away: 'Ausente', offline: 'Desconectado', online: 'En línea' } as const

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 p-6'>
      <div className='flex items-center justify-between gap-4'>
        <div>
          <h3 className='text-sm font-medium'>Equipo de producto</h3>
          <p className='text-muted-foreground text-xs'>7 personas</p>
        </div>
        <AvatarStack label='Equipo de producto' max={4} people={people} />
      </div>
      <ul className='flex flex-col gap-4'>
        {workload.map((row) => {
          const person = people.find((p) => p.id === row.id)!
          return (
            <li key={row.id} className='flex flex-col gap-2'>
              <div className='flex items-center gap-3'>
                <PersonAvatar person={person} showPresence />
                <div className='flex min-w-0 flex-1 flex-col'>
                  <span className='truncate text-sm font-medium'>{person.name}</span>
                  {person.presence && (
                    <PresenceLabel className='text-xs' presence={person.presence} variant='text'>
                      {presenceLabels[person.presence]}
                    </PresenceLabel>
                  )}
                </div>
                <span className='text-muted-foreground text-xs tabular-nums'>
                  {row.assigned} / {row.capacity} pts
                </span>
              </div>
              <WorkloadBar
                assigned={row.assigned}
                capacity={row.capacity}
                done={row.done}
                max={30}
                revealed
              />
            </li>
          )
        })}
      </ul>
      <WorkloadLegend
        items={[
          { fill: workloadFill, key: 'done', label: 'pts completados', value: 30 },
          { fill: workloadOpenFill, key: 'open', label: 'pts pendientes', value: 26 },
        ]}
      />
    </div>
  )
}
