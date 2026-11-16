import { useEffect } from 'react'
import { Toaster, toast } from '@reg/boldkit/toast/toast'
import { Button } from '@reg/boldkit/button/button'

export default function Demo() {
  useEffect(() => {
    const id = toast.success('Cambios guardados', { description: 'Tu perfil se actualizó correctamente.', duration: Infinity })
    return () => toast.dismiss(id)
  }, [])
  return (
    <div className="flex flex-wrap gap-3">
      <Button onClick={() => toast({ title: 'Nuevo mensaje', description: 'Ana te ha enviado un archivo.' })}>Mostrar aviso</Button>
      <Button variant="destructive" onClick={() => toast.error('No se pudo conectar', { description: 'Revisa tu conexión e inténtalo de nuevo.' })}>
        Error
      </Button>
      <Toaster position="bottom-right" />
    </div>
  )
}
