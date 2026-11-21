import { useState } from 'react'
import {
  Timeline,
  TimelineCurrentTime,
  TimelineGrid,
  TimelineHeader,
  TimelineProvider,
  TimelineRow,
  TimelineSlot,
  TimelineSlotContent,
  TimelineSlotLabel,
  type TimelineRowData,
  type TimelineSlotData,
} from './timeline'

const SALAS: TimelineRowData[] = [
  { id: 'andes', label: 'Sala Andes' },
  { id: 'pacifico', label: 'Sala Pacífico' },
  { id: 'atacama', label: 'Sala Atacama' },
]

const RESERVAS: TimelineSlotData[] = [
  { id: 'r1', rowId: 'andes', startTime: '09:00', duration: 60, titulo: 'Daily del equipo' },
  { id: 'r2', rowId: 'andes', startTime: '11:30', duration: 90, titulo: 'Revisión de diseño' },
  { id: 'r3', rowId: 'pacifico', startTime: '10:00', duration: 120, titulo: 'Entrevista' },
  { id: 'r4', rowId: 'atacama', startTime: '14:00', duration: 60, titulo: 'Demo con cliente' },
  { id: 'r5', rowId: 'pacifico', startTime: '15:30', duration: 45, titulo: 'Planificación' },
]

export default function TimelineDemo() {
  const [reservas, setReservas] = useState(RESERVAS)
  return (
    <div className="w-full p-4">
      <TimelineProvider
        config={{ startHour: 8, endHour: 18, snapIntervalMinutes: 15, columnWidth: 128 }}
        onSlotPositionChange={async (id, startTime, rowId) => {
          setReservas((rs) => rs.map((r) => (r.id === id ? { ...r, startTime, rowId } : r)))
          return true
        }}
      >
        <Timeline slots={reservas} rows={SALAS}>
          <TimelineGrid>
            <TimelineHeader columnLabel="Sala" />
            {SALAS.map((sala) => (
              <TimelineRow key={sala.id} row={sala} slots={reservas}>
                {(slot: TimelineSlotData) => (
                  <TimelineSlot slot={slot} className="rounded-md bg-primary/15 px-2 py-1 text-xs">
                    <TimelineSlotLabel className="font-medium">{slot.titulo}</TimelineSlotLabel>
                    <TimelineSlotContent className="text-muted-foreground">{slot.startTime}</TimelineSlotContent>
                  </TimelineSlot>
                )}
              </TimelineRow>
            ))}
            <TimelineCurrentTime nowLabel="Ahora" />
          </TimelineGrid>
        </Timeline>
      </TimelineProvider>
    </div>
  )
}
