import { useState } from 'react'
import { KanbanBoard, KanbanCard, KanbanCards, KanbanHeader, KanbanProvider } from './kanban'

const COLUMNAS = [
  { id: 'pendiente', name: 'Pendiente', color: '#6B7280' },
  { id: 'en-curso', name: 'En curso', color: '#F59E0B' },
  { id: 'listo', name: 'Listo', color: '#10B981' },
]

const TAREAS = [
  { id: 't1', name: 'Diseñar pantalla de pago', column: 'pendiente', responsable: 'Camila' },
  { id: 't2', name: 'Revisar textos legales', column: 'pendiente', responsable: 'Tomás' },
  { id: 't3', name: 'Integrar API de envíos', column: 'en-curso', responsable: 'Valentina' },
  { id: 't4', name: 'Pruebas en Android', column: 'en-curso', responsable: 'Matías' },
  { id: 't5', name: 'Configurar dominio', column: 'listo', responsable: 'Camila' },
]

export default function KanbanDemo() {
  const [tareas, setTareas] = useState(TAREAS)
  return (
    <div className="w-full p-4">
      <KanbanProvider columns={COLUMNAS} data={tareas} onDataChange={setTareas}>
        {(columna) => (
          <KanbanBoard id={columna.id} key={columna.id}>
            <KanbanHeader>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: columna.color }} />
                <span>{columna.name}</span>
              </div>
            </KanbanHeader>
            <KanbanCards id={columna.id}>
              {(tarea: (typeof TAREAS)[number]) => (
                <KanbanCard column={columna.id} id={tarea.id} key={tarea.id} name={tarea.name}>
                  <p className="m-0 font-medium text-sm">{tarea.name}</p>
                  <p className="m-0 text-muted-foreground text-xs">{tarea.responsable}</p>
                </KanbanCard>
              )}
            </KanbanCards>
          </KanbanBoard>
        )}
      </KanbanProvider>
    </div>
  )
}
