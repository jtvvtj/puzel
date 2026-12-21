/** «Abrir una carpeta»: una app tuya que no hizo Puzel. Se abre donde está; Puzel no la mueve ni la copia. */
import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Dicho, entrada } from '@/components/piezas-ui'
import { Button, Dialog, toast } from '@/components/ui'
import { t, useT } from '@/lib/idioma'
import { pedir, textoDe, useMia, type Resumen } from '@/lib/taller'

/**
 * Arrastrar una carpeta a cualquier parte de la ventana la abre, igual que el botón. Devuelve si hay algo encima, para
 * mostrar dónde soltarlo.
 */
export function useArrastrarCarpeta(): boolean {
  const { elegir, cargar } = useMia()
  const ir = useNavigate()
  const [encima, setEncima] = useState(false)
  useEffect(() => {
    const pe = window.puzelEscritorio
    if (!pe?.rutaArrastrada) return
    let fuera: ReturnType<typeof setTimeout> | undefined
    // lo que se arrastra desde dentro de la ventana (una foto, un texto) no es una carpeta, aunque el navegador lo marque «Files»
    let deAdentro = false
    const empieza = () => void (deAdentro = true)
    const termina = () => void (deAdentro = false)
    const esCarpeta = (e: DragEvent) => !deAdentro && [...(e.dataTransfer?.types ?? [])].includes('Files')
    const sobre = (e: DragEvent) => {
      if (!esCarpeta(e)) return
      e.preventDefault()
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
      setEncima(true)
      clearTimeout(fuera)
      fuera = setTimeout(() => setEncima(false), 300)
    }
    const suelta = (e: DragEvent) => {
      if (!esCarpeta(e)) return void (deAdentro = false)
      e.preventDefault()
      setEncima(false)
      const f = e.dataTransfer?.files[0]
      const ruta = f ? pe.rutaArrastrada(f) : null
      if (!ruta) return void toast(t('pantalla-crear.abrir.no_pude_leer'))
      void pedir<Resumen>('/abrir-carpeta', { ruta }).then(
        async (a) => (await cargar(), elegir(a.id), void ir({ to: '/archivos' }), toast(t('pantalla-crear.abrir.toast_abrido', { nombre: a.nombre }))),
        (x) => toast(textoDe(x)),
      )
    }
    addEventListener('dragstart', empieza, true)
    addEventListener('dragend', termina, true)
    addEventListener('dragover', sobre)
    addEventListener('drop', suelta)
    return () => (removeEventListener('dragstart', empieza, true), removeEventListener('dragend', termina, true), removeEventListener('dragover', sobre), removeEventListener('drop', suelta), clearTimeout(fuera))
  }, [elegir, cargar, ir])
  return encima
}
export function AbrirCarpeta({ variant = 'ghost' }: { variant?: 'ghost' | 'primary' }) {
  const t = useT()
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
      <Button size="md" variant={variant} disabled={abriendo} onClick={() => void elegirla()}>{abriendo ? t('pantalla-crear.abrir.abriendo') : t('pantalla-crear.abrir.boton')}</Button>
      <Dialog open={escribir} onClose={() => setEscribir(false)} title={t('pantalla-crear.abrir.boton')} className="max-w-lg">
        <form className="space-y-4 px-6 pb-6" onSubmit={(e) => (e.preventDefault(), ruta.trim() && void abrir(ruta.trim()))}>
          <p className="text-muted-foreground">{t('pantalla-crear.abrir.explica')}</p>
          {error && <Dicho>{error}</Dicho>}
          <label className="block space-y-1.5"><span className="font-semibold">{t('pantalla-crear.abrir.donde_esta')}</span><input className={entrada} value={ruta} onChange={(e) => setRuta(e.target.value)} placeholder="/home/tu-nombre/proyectos/mi-app" autoFocus /></label>
          <div className="flex justify-end gap-2">
            <Button size="md" type="button" onClick={() => setEscribir(false)}>{t('pantalla-crear.abrir.cancelar')}</Button>
            {window.puzelEscritorio?.elegirCarpeta && <Button size="md" type="button" onClick={() => void elegirla()}>{t('pantalla-crear.abrir.elegir_otra')}</Button>}
            <Button size="md" variant="primary" type="submit" disabled={!ruta.trim() || abriendo}>{t('pantalla-crear.abrir.abrir')}</Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
