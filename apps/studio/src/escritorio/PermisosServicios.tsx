/**
 * Cuando la IA quiere hacer algo con un servicio conectado que borra, cuesta plata o publica, el puente de Puzel la
 * hace esperar y aquí se pregunta. Vale aunque la IA esté en «no preguntes nada».
 */
import { useEffect, useState } from 'react'
import { Button, Dialog } from '@/components/ui'
import { pedir } from '@/lib/taller'

interface Pendiente { id: string; app: string; servicio: string; apodo: string; herramienta: string; motivo: string; detalle: string }

export function PermisosServicios() {
  const [lista, setLista] = useState<Pendiente[]>([])
  const [enviando, setEnviando] = useState(false)
  useEffect(() => {
    let vivo = true
    const mirar = () => void pedir<{ pendientes: Pendiente[] }>('/servicios/pendientes').then((x) => vivo && setLista(x.pendientes), () => {})
    mirar()
    const r = setInterval(mirar, 2000)
    return () => ((vivo = false), clearInterval(r))
  }, [])
  const p = lista[0]
  if (!p) return null
  const responder = (si: boolean) => {
    setEnviando(true)
    void pedir('/servicios/permiso', { id: p.id, si }).finally(() => (setLista((l) => l.filter((x) => x.id !== p.id)), setEnviando(false)))
  }
  return (
    <Dialog open onClose={() => responder(false)} title={`La IA quiere usar ${p.servicio}`} className="max-w-lg">
      <div className="space-y-4 px-6 pb-6">
        <p>
          En tu app <strong>{p.app}</strong>, con la cuenta <strong>«{p.apodo}»</strong>, quiere hacer <strong>{p.herramienta}</strong>. Esto {p.motivo}.
        </p>
        {p.detalle && p.detalle !== '{}' && (
          <details className="text-sm text-muted-foreground">
            <summary className="cursor-pointer">Lo que pidió exactamente</summary>
            <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-muted p-3 whitespace-pre-wrap break-all">{p.detalle}</pre>
          </details>
        )}
        <p className="text-sm text-muted-foreground">Si no respondes en unos minutos, Puzel le dice que no.</p>
        <div className="flex justify-end gap-2">
          <Button size="md" disabled={enviando} onClick={() => responder(false)}>No</Button>
          <Button size="md" variant="primary" disabled={enviando} onClick={() => responder(true)}>Permitir esta vez</Button>
        </div>
      </div>
    </Dialog>
  )
}
