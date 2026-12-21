/** Borrar una app: dice qué se pierde y pide escribir su nombre, porque no hay cómo deshacerlo. */
import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Trash2 } from '@/components/icons'
import { Dicho, entrada } from '@/components/piezas-ui'
import { Button, Dialog, toast } from '@/components/ui'
import { useT } from '@/lib/idioma'
import { pedir, textoDe, useMia, type Resumen } from '@/lib/taller'

export function BorrarApp({ a, chico }: { a: Pick<Resumen, 'id' | 'nombre' | 'hecha' | 'abierta'>; chico?: boolean }) {
  const t = useT()
  const [abierto, setAbierto] = useState(false)
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState('')
  const [borrando, setBorrando] = useState(false)
  const ir = useNavigate()
  const borrar = async () => {
    setBorrando(true)
    setError('')
    try {
      await pedir(`/apps/${a.id}/borrar`, { confirmo: a.nombre })
      setAbierto(false)
      if (useMia.getState().id === a.id) useMia.getState().elegir(null)
      await useMia.getState().cargar()
      toast(a.abierta ? t('pantalla-crear.borrar.toast_quitado', { nombre: a.nombre }) : t('pantalla-crear.borrar.toast_borrado', { nombre: a.nombre }))
      void ir({ to: '/' })
    } catch (e) {
      setError(textoDe(e))
    } finally {
      setBorrando(false)
    }
  }
  if (a.abierta)
    return (
      <>
        <Button variant="ghost" size={chico ? 'icon' : 'md'} aria-label={t('pantalla-crear.borrar.quitar_aria', { nombre: a.nombre })} title={t('pantalla-crear.borrar.quitar_titulo')} onClick={() => (setError(''), setAbierto(true))}><Trash2 />{!chico && ` ${t('pantalla-crear.borrar.quitar_titulo')}`}</Button>
        <Dialog open={abierto} onClose={() => setAbierto(false)} title={t('pantalla-crear.borrar.quitar_aria', { nombre: a.nombre })} className="max-w-lg">
          <div className="space-y-4 px-6 pb-6">
            <p>{t('pantalla-crear.borrar.abierta_inicio')} <strong>{t('pantalla-crear.borrar.abierta_enfasis')}</strong>{t('pantalla-crear.borrar.abierta_fin')}</p>
            {error && <Dicho>{error}</Dicho>}
            <div className="flex justify-end gap-2"><Button size="md" onClick={() => setAbierto(false)}>{t('pantalla-crear.borrar.dejarla')}</Button><Button size="md" variant="primary" disabled={borrando} onClick={() => void borrar()}>{borrando ? t('pantalla-crear.borrar.quitar_quitando') : t('pantalla-crear.borrar.quitar_titulo')}</Button></div>
          </div>
        </Dialog>
      </>
    )
  return (
    <>
      <Button variant="ghost" size={chico ? 'icon' : 'md'} aria-label={t('pantalla-crear.borrar.borrar_aria', { nombre: a.nombre })} title={t('pantalla-crear.borrar.borrar_titulo')} onClick={() => (setNombre(''), setError(''), setAbierto(true))}><Trash2 />{!chico && ` ${t('pantalla-crear.borrar.borrar_esta')}`}</Button>
      <Dialog open={abierto} onClose={() => setAbierto(false)} title={t('pantalla-crear.borrar.borrar_aria', { nombre: a.nombre })} className="max-w-lg">
        <form className="space-y-4 px-6 pb-6" onSubmit={(e) => (e.preventDefault(), nombre.trim() === a.nombre && void borrar())}>
          <p>{a.hecha ? t('pantalla-crear.borrar.hecha') : t('pantalla-crear.borrar.no_hecha')} {t('pantalla-crear.borrar.no_deshacer')}</p>
          <label className="block"><span className="mb-2 block">{t('pantalla-crear.borrar.escribe')} <strong>{a.nombre}</strong> {t('pantalla-crear.borrar.para_confirmar')}</span><input autoFocus className={entrada} value={nombre} onChange={(e) => setNombre(e.target.value)} /></label>
          {error && <Dicho>{error}</Dicho>}
          <div className="flex justify-end gap-2"><Button size="md" onClick={() => setAbierto(false)}>{t('pantalla-crear.borrar.dejarla')}</Button><Button type="submit" size="md" variant="danger" disabled={borrando || nombre.trim() !== a.nombre}>{borrando ? t('pantalla-crear.borrar.borrando') : t('pantalla-crear.borrar.borrar_para_siempre')}</Button></div>
        </form>
      </Dialog>
    </>
  )
}
