/** Cuando llega un pedido desde Telegram se avisa en Puzel, y mientras la IA trabaja para el celular se ve en la barra de abajo. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { toast } from '@/components/ui'
import { dejarChatALaVista, type Celular, type PedidoCelular } from '@/lib/celular'
import { useT } from '@/lib/idioma'
import { pedir, useMia } from '@/lib/taller'

export function AvisoCelular() {
  const t = useT()
  const ir = useNavigate()
  const { elegir } = useMia()
  const [c, setC] = useState<Celular | null>(null)
  const visto = useRef<number | null>(null)
  const ver = (p: PedidoCelular) => {
    elegir(p.app)
    dejarChatALaVista(p.app, p.conv)
    void ir({ to: '/archivos' })
  }
  const avisar = useRef((_: PedidoCelular) => {})
  avisar.current = (p) => toast(t(`celular.pantalla.llego.${p.que}`, { app: p.nombre, texto: p.texto }), p.conv ? { label: t('celular.pantalla.ver'), onClick: () => ver(p) } : undefined, 10_000)
  useEffect(() => {
    let vivo = true
    const mirar = () =>
      void pedir<Celular>('/celular').then((x) => {
        if (!vivo) return
        setC(x)
        const n = x.pedido?.n ?? 0
        // al abrir la ventana no se repite lo que ya pasó
        if (x.pedido && visto.current !== null && visto.current !== n) avisar.current(x.pedido)
        visto.current = n
      }, () => {})
    mirar()
    const r = setInterval(mirar, 3000)
    return () => ((vivo = false), clearInterval(r))
  }, [])
  const p = c?.pedido
  if (!c?.trabajando || !p) return null
  return (
    <button type="button" onClick={() => ver(p)} title={p.nombre} aria-label={t('celular.pantalla.trabajando')} className="flex min-w-0 cursor-pointer items-center gap-2 rounded text-enlace focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
      <span aria-hidden className="size-2 shrink-0 animate-pulse rounded-[2px] bg-ring motion-reduce:animate-none" />
      <span className="truncate max-sm:hidden">{t('celular.pantalla.trabajando')}</span>
    </button>
  )
}
