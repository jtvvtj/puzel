import { useState } from 'react'

import {
  CalendarEventDetails,
  CalendarEventList,
  CalendarLegend,
  type CalendarEvent,
} from '@reg/dashboardblocks/calendar/calendar'
import { Button } from '@reg/shadcn/button/button'

const timeZone = 'Europe/Madrid'

const calendars = [
  { name: 'Producto', color: 'var(--color-chart-2)' },
  { name: 'Ventas', color: 'var(--color-chart-4)' },
  { name: 'Personal', color: 'var(--color-chart-5)' },
]

const colorOf = (name: string) => calendars.find((c) => c.name === name)?.color

const events: CalendarEvent[] = [
  {
    id: 'ev-1',
    title: 'Daily del equipo',
    calendar: 'Producto',
    color: colorOf('Producto'),
    start: new Date('2026-03-12T08:30:00Z'),
    end: new Date('2026-03-12T08:45:00Z'),
    location: 'Google Meet',
  },
  {
    id: 'ev-2',
    title: 'Revisión del roadmap T2',
    calendar: 'Producto',
    color: colorOf('Producto'),
    start: new Date('2026-03-12T10:00:00Z'),
    end: new Date('2026-03-12T11:30:00Z'),
    location: 'Sala Retiro, 3.ª planta',
    description:
      'Priorizamos las iniciativas del segundo trimestre y cerramos el alcance de la nueva facturación.',
    attendees: [
      { name: 'Lucía Romero' },
      { name: 'Javier Ortega' },
      { name: 'Marta Gil' },
    ],
  },
  {
    id: 'ev-3',
    title: 'Demo con Grupo Andalusí',
    calendar: 'Ventas',
    color: colorOf('Ventas'),
    start: new Date('2026-03-12T13:00:00Z'),
    end: new Date('2026-03-12T14:00:00Z'),
    location: 'Zoom',
    attendees: [{ name: 'Carlos Vega' }, { name: 'Lucía Romero' }],
  },
  {
    id: 'ev-4',
    title: 'Clase de pádel',
    calendar: 'Personal',
    color: colorOf('Personal'),
    start: new Date('2026-03-12T17:30:00Z'),
    end: new Date('2026-03-12T18:30:00Z'),
    location: 'Club Chamartín',
  },
]

export default function Demo() {
  const [selected, setSelected] = useState<CalendarEvent>(events[1]!)
  return (
    <div className='flex w-full max-w-3xl flex-col gap-4 p-6'>
      <CalendarLegend calendars={calendars} label='Calendarios' />
      <div className='grid gap-4 md:grid-cols-[1fr_1.2fr]'>
        <div className='bg-card rounded-xl border p-2'>
          <CalendarEventList
            events={events}
            timeZone={timeZone}
            now={new Date('2026-03-12T09:15:00Z')}
            selectedEventId={selected.id}
            onSelectEvent={setSelected}
          />
        </div>
        <div className='bg-card rounded-xl border p-4'>
          <CalendarEventDetails
            event={selected}
            timeZone={timeZone}
            actions={
              <>
                <Button size='sm'>Unirse</Button>
                <Button size='sm' variant='outline'>
                  Editar
                </Button>
              </>
            }
          />
        </div>
      </div>
    </div>
  )
}
