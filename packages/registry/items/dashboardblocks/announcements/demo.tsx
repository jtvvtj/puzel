import { useState } from 'react'

import {
  Announcements,
  useAnnouncements,
} from '@reg/dashboardblocks/announcements/announcements'

export default function Demo() {
  const [said, announce] = useAnnouncements()
  const [items, setItems] = useState(3)

  return (
    <div className='flex w-full max-w-md flex-col gap-4 p-6'>
      <p className='text-muted-foreground text-sm'>
        <code>Announcements</code> es una región <code>role=&quot;status&quot;</code> invisible
        para lectores de pantalla. Abajo se muestran los últimos mensajes anunciados.
      </p>
      <div className='flex gap-2'>
        <button
          type='button'
          className='bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium'
          onClick={() => {
            setItems((n) => n + 1)
            announce(`Tarea añadida. Hay ${items + 1} tareas.`)
          }}
        >
          Añadir tarea
        </button>
        <button
          type='button'
          className='rounded-md border px-3 py-1.5 text-sm font-medium'
          disabled={items === 0}
          onClick={() => {
            setItems((n) => n - 1)
            announce(`Tarea eliminada. Quedan ${items - 1} tareas.`)
          }}
        >
          Eliminar tarea
        </button>
      </div>
      <Announcements said={said} />
      <ol className='bg-card flex min-h-24 flex-col gap-1 rounded-xl border p-4 text-sm'>
        {said.length === 0 ? (
          <li className='text-muted-foreground'>Aún no se ha anunciado nada.</li>
        ) : (
          said.map((item) => <li key={item.id}>{item.text}</li>)
        )}
      </ol>
    </div>
  )
}
