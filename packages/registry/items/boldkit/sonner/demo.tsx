import { useEffect } from 'react'
import { toast } from 'sonner'
import { Toaster } from '@reg/boldkit/sonner/sonner'
import { ThemeProvider } from '@reg/boldkit/sonner/use-theme'
import { Button } from '@reg/boldkit/button/button'

export default function Demo() {
  useEffect(() => {
    const t = setTimeout(() => toast('Evento creado', { description: 'Viernes 21 de noviembre a las 18:00', duration: Infinity }), 50)
    return () => clearTimeout(t)
  }, [])
  return (
    <ThemeProvider defaultTheme="light">
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => toast.success('Pago recibido', { description: 'Hemos enviado el recibo a tu correo.' })}>Éxito</Button>
        <Button variant="outline" onClick={() => toast.info('Nueva versión disponible')}>Información</Button>
      </div>
      <Toaster position="bottom-right" />
    </ThemeProvider>
  )
}
