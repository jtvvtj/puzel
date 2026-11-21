import { useState } from 'react'
import { Availability, type TimeSpan } from './availability'

const INICIAL: TimeSpan[] = [
  { id: 'lun-am', week_day: 1, start_time: '09:00', end_time: '12:30' },
  { id: 'lun-pm', week_day: 1, start_time: '15:00', end_time: '18:00' },
  { id: 'mie', week_day: 3, start_time: '10:00', end_time: '14:00' },
  { id: 'vie', week_day: 5, start_time: '08:30', end_time: '11:00' },
]

const ALMUERZO: TimeSpan[] = [1, 2, 3, 4, 5].map((d) => ({ id: `alm-${d}`, week_day: d, start_time: '13:00', end_time: '14:00' }))

export default function AvailabilityDemo() {
  const [horario, setHorario] = useState<TimeSpan[]>(INICIAL)
  return (
    <div className="h-[560px] w-full p-4">
      <Availability value={horario} onValueChange={setHorario} disabled={ALMUERZO} days={[1, 2, 3, 4, 5]} startTime={8} endTime={20} />
    </div>
  )
}
