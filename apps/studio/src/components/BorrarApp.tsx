/** Borrar una app: dice qué se pierde y pide escribir su nombre, porque no hay cómo deshacerlo. */
import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Trash2 } from '@/components/icons'
import { Dicho, entrada } from '@/components/piezas-ui'
import { Button, Dialog, toast } from '@/components/ui'
import { pedir, textoDe, useMia, type Resumen } from '@/lib/taller'

export function BorrarApp({ a, chico }: { a: Pick<Resumen, 'id' | 'nombre' | 'hecha' | 'abierta'>; chico?: boolean }) {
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
      toast(a.abierta ? `Quité ${a.nombre} de la lista. Tu carpeta sigue donde estaba.` : `Borré ${a.nombre}.`)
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
        <Button variant="ghost" size={chico ? 'icon' : 'md'} aria-label={`Quitar ${a.nombre} de la lista`} title="Quitar de la lista" onClick={() => (setError(''), setAbierto(true))}><Trash2 />{!chico && ' Quitar de la lista'}</Button>
        <Dialog open={abierto} onClose={() => setAbierto(false)} title={`Quitar ${a.nombre} de la lista`} className="max-w-lg">
          <div className="space-y-4 px-6 pb-6">
            <p>Es una carpeta tuya: <strong>no se borra nada de ella</strong>. Solo deja de aparecer en Puzel, junto con las versiones que Puzel guardó aparte. Puedes abrirla de nuevo cuando quieras.</p>
            {error && <Dicho>{error}</Dicho>}
            <div className="flex justify-end gap-2"><Button size="md" onClick={() => setAbierto(false)}>Dejarla</Button><Button size="md" variant="primary" disabled={borrando} onClick={() => void borrar()}>{borrando ? 'Quitando…' : 'Quitar de la lista'}</Button></div>
          </div>
        </Dialog>
      </>
    )
  return (
    <>
      <Button variant="ghost" size={chico ? 'icon' : 'md'} aria-label={`Borrar ${a.nombre}`} title="Borrar" onClick={() => (setNombre(''), setError(''), setAbierto(true))}><Trash2 />{!chico && ' Borrar esta'}</Button>
      <Dialog open={abierto} onClose={() => setAbierto(false)} title={`Borrar ${a.nombre}`} className="max-w-lg">
        <form className="space-y-4 px-6 pb-6" onSubmit={(e) => (e.preventDefault(), nombre.trim() === a.nombre && void borrar())}>
          <p>{a.hecha ? 'Se borran su código, sus versiones, la conversación y los datos de prueba de este computador.' : 'Se borra lo que alcancé a hacer.'} No se puede deshacer. Si la guardaste en GitHub, esa copia sigue ahí.</p>
          <label className="block"><span className="mb-2 block">Escribe <strong>{a.nombre}</strong> para confirmar</span><input autoFocus className={entrada} value={nombre} onChange={(e) => setNombre(e.target.value)} /></label>
          {error && <Dicho>{error}</Dicho>}
          <div className="flex justify-end gap-2"><Button size="md" onClick={() => setAbierto(false)}>Dejarla</Button><Button type="submit" size="md" variant="danger" disabled={borrando || nombre.trim() !== a.nombre}>{borrando ? 'Borrando…' : 'Borrar para siempre'}</Button></div>
        </form>
      </Dialog>
    </>
  )
}
