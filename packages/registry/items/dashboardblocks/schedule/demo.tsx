import { useState } from 'react'

import {
  EventRow,
  MonthCalendar,
  type ScheduleEvent,
  UrgencyLabel,
  getDay,
} from '@reg/dashboardblocks/schedule/schedule'

const TIME_ZONE = 'Europe/Madrid'
const now = new Date('2026-03-12T10:00:00Z')

const events: ScheduleEvent[] = [
  {
    calendar: 'Equipo',
    color: 'var(--color-chart-2)',
    end: new Date('2026-03-12T08:30:00Z'),
    id: 'daily',
    location: 'Sala Retiro',
    start: new Date('2026-03-12T08:00:00Z'),
    title: 'Reunión diaria',
  },
  {
    calendar: 'Clientes',
    color: 'var(--color-chart-3)',
    end: new Date('2026-03-12T10:45:00Z'),
    id: 'demo',
    location: 'Google Meet',
    start: new Date('2026-03-12T09:45:00Z'),
    title: 'Demo con Construcciones Ibéricas',
  },
  {
    calendar: 'Producto',
    color: 'var(--color-chart-4)',
    end: new Date('2026-03-12T13:00:00Z'),
    id: 'revision',
    location: 'Sala Prado',
    start: new Date('2026-03-12T12:00:00Z'),
    title: 'Revisión del roadmap',
  },
  {
    calendar: 'Personal',
    color: 'var(--color-chart-5)',
    end: new Date('2026-03-12T16:00:00Z'),
    id: 'dentista',
    start: new Date('2026-03-12T15:00:00Z'),
    title: 'Dentista',
  },
  {
    allDay: true,
    calendar: 'Empresa',
    color: 'var(--color-chart-1)',
    id: 'offsite',
    start: new Date('2026-03-19T00:00:00Z'),
    title: 'Jornada fuera de la oficina',
  },
  {
    calendar: 'Finanzas',
    color: 'var(--color-chart-3)',
    end: new Date('2026-03-25T10:00:00Z'),
    id: 'cierre',
    start: new Date('2026-03-25T09:00:00Z'),
    title: 'Cierre trimestral',
  },
]

export default function Demo() {
  const today = getDay(now, TIME_ZONE)
  const [month, setMonth] = useState(new Date(Date.UTC(2026, 2, 1)))
  const [selected, setSelected] = useState<Date>(today)

  const todays = events.filter((event) => !event.allDay && event.start.toISOString().startsWith('2026-03-12'))

  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 p-6 md:flex-row'>
      <div className='md:w-72'>
        <MonthCalendar
          events={events}
          label='Calendario de marzo'
          month={month}
          now={now}
          onMonthChange={setMonth}
          onSelect={setSelected}
          selected={selected}
          timeZone={TIME_ZONE}
          weekStartsOn={1}
        />
      </div>
      <div className='flex min-w-0 flex-1 flex-col gap-3'>
        <div className='flex items-center justify-between gap-2'>
          <h3 className='text-sm font-medium'>Hoy, 12 de marzo</h3>
          <UrgencyLabel label='Hoy' urgency='today' />
        </div>
        <ul className='flex flex-col gap-3'>
          {todays.map((event, index) => (
            <EventRow
              key={event.id}
              event={event}
              now={now}
              selected={index === 1}
              timeZone={TIME_ZONE}
            />
          ))}
        </ul>
        <div className='flex flex-col gap-1 border-t pt-3 text-sm'>
          <div className='flex items-center justify-between'>
            <span>Cierre trimestral</span>
            <UrgencyLabel label='En 13 días' urgency='soon' />
          </div>
          <div className='flex items-center justify-between'>
            <span>Factura de proveedor</span>
            <UrgencyLabel label='Vencida' urgency='overdue' />
          </div>
        </div>
      </div>
    </div>
  )
}
