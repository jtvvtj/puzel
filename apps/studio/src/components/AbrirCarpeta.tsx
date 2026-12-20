/** «Abrir una carpeta»: una app tuya que no hizo Puzel. Se abre donde está; Puzel no la mueve ni la copia. */
import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Dicho, entrada } from '@/components/piezas-ui'
import { Button, Dialog } from '@/components/ui'
import { pedir, textoDe, useMia, type Resumen } from '@/lib/taller'

export function AbrirCarpeta({ variant = 'ghost' }: { variant?: 'ghost' | 'primary' }) {
  const { elegir, cargar } = useMia()
  const ir = useNavigate()
  const [escribir, setEscribir] = useState(false)
  const [ruta, setRuta] = useState('')
  const [error, setError] = useState('')
  const [abriendo, setAbriendo] = useState(false)
  const abrir = async (r: string) => {
    setAbriendo(true)
    setError('')
    try {
      const a = await pedir<Resumen>('/abrir-carpeta', { ruta: r })
      await cargar()
      elegir(a.id)
      setEscribir(false)
      void ir({ to: '/archivos' })
    } catch (e) {
      setError(textoDe(e))
      setEscribir(true)
    } finally {
      setAbriendo(false)
    }
  }
  const elegirla = async () => {
    const pe = window.puzelEscritorio
    if (!pe?.elegirCarpeta) return setEscribir(true)
    const r = await pe.elegirCarpeta()
    if (r) await abrir(r)
  }
  return (
    <>
      <Button size="md" variant={variant} disabled={abriendo} onClick={() => void elegirla()}>{abriendo ? 'Abriendo…' : 'Abrir una carpeta'}</Button>
      <Dialog open={escribir} onClose={() => setEscribir(false)} title="Abrir una carpeta" className="max-w-lg">
        <form className="space-y-4 px-6 pb-6" onSubmit={(e) => (e.preventDefault(), ruta.trim() && void abrir(ruta.trim()))}>
          <p className="text-muted-foreground">Una app tuya que no hizo Puzel. La abro donde está: no la muevo ni la copio, y quitarla de la lista no la borra.</p>
          {error && <Dicho>{error}</Dicho>}
          <label className="block space-y-1.5"><span className="font-semibold">Dónde está</span><input className={entrada} value={ruta} onChange={(e) => setRuta(e.target.value)} placeholder="/home/tu-nombre/proyectos/mi-app" autoFocus /></label>
          <div className="flex justify-end gap-2">
            <Button size="md" type="button" onClick={() => setEscribir(false)}>Cancelar</Button>
            {window.puzelEscritorio?.elegirCarpeta && <Button size="md" type="button" onClick={() => void elegirla()}>Elegir otra</Button>}
            <Button size="md" variant="primary" type="submit" disabled={!ruta.trim() || abriendo}>Abrir</Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
