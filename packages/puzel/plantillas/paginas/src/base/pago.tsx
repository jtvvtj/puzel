/** Adonde vuelve la persona después de pagar. Lo que dice es lo que sabe el servidor, no lo que trae la dirección. */
import { useEffect, useState, type ReactNode } from "react"
import { useSearchParams } from "react-router-dom"
import { api, ErrorApi, pesos } from "@/lib/api"
import { Enlace, Tarjeta } from "./ui"

interface Pedido { id: number | string; estado: string; total?: number; direccion?: { nombre?: string; calle?: string; comuna?: string; region?: string }; items?: { nombre: string; cantidad: number; precio: number }[] }
const PAGADO = /^(pagad|pagado|despachad|entregad|aprobad|activ|confirmad|complet)/i
const NO = /^(cancelad|rechazad|anulad|vencid|reembolsad|en_disputa)/i
/** Cuánto se espera el aviso del pago antes de decir que va a tardar. */
const ESPERA = 60_000

/**
 * Para una app que trae su propia página de «gracias»: se usa la de ella, salvo que el pago no se haya hecho. Muchas
 * originales no tienen qué mostrar en ese caso y dejarían a la persona esperando.
 */
export function LlegadaDelPago({ children }: { children: ReactNode }) {
  const [q] = useSearchParams()
  const id = q.get("pedido") ?? ""
  const [fallo, setFallo] = useState<boolean | null>(null)
  useEffect(() => {
    let vivo = true
    if (!/^[\w-]{1,64}$/.test(id)) return void setFallo(true)
    void api<Pedido>(`/api/pedidos/${encodeURIComponent(id)}`).then(
      (p) => vivo && setFallo(NO.test(p.estado) || (!PAGADO.test(p.estado) && /rechaz|fail|reject/i.test(q.get("estado") ?? q.get("status") ?? ""))),
      () => vivo && setFallo(false),
    )
    return () => void (vivo = false)
  }, [id, q])
  return fallo === null ? <p role="status" className="p-12 text-center">Cargando…</p> : fallo ? <ResultadoPago /> : children
}

export function ResultadoPago() {
  const [q] = useSearchParams()
  const id = q.get("pedido") ?? ""
  const [p, setP] = useState<Pedido | null>(null)
  const [fin, setFin] = useState(false)
  useEffect(() => {
    let vivo = true
    const hasta = Date.now() + ESPERA
    const ver = async () => {
      const r = await api<Pedido>(`/api/pedidos/${encodeURIComponent(id)}`).catch((e: unknown) => (e instanceof ErrorApi && e.estado >= 400 && e.estado < 500 ? ("ajeno" as const) : null))
      if (!vivo) return
      if (r === "ajeno") return setFin(true)
      if (r) setP(r)
      if (r && (PAGADO.test(r.estado) || NO.test(r.estado))) return setFin(true)
      if (Date.now() > hasta) return setFin(true)
      setTimeout(() => void ver(), 2500)
    }
    if (/^[\w-]{1,64}$/.test(id)) void ver()
    else setFin(true)
    return () => void (vivo = false)
  }, [id])

  const pagado = !!p && PAGADO.test(p.estado)
  const fallo = (!!p && NO.test(p.estado)) || (!pagado && /rechaz|fail|reject/i.test(q.get("estado") ?? q.get("status") ?? ""))
  if (pagado)
    return (
      <Tarjeta titulo="Gracias por tu compra">
        <div role="status" className="grid gap-5">
          <p>Recibimos tu pago. Tu pedido es el <strong>número {p.id}</strong>. Te mandamos un correo con el detalle.</p>
          {!!p.items?.length && <ul className="grid gap-2">{p.items.map((i, k) => <li key={k} className="flex justify-between gap-4"><span>{i.cantidad} × {i.nombre}</span><span>{pesos(i.precio * i.cantidad)}</span></li>)}</ul>}
          {p.total !== undefined && <p className="flex justify-between gap-4 border-t pt-3 font-semibold"><span>Total</span><span>{pesos(p.total)}</span></p>}
          {p.direccion?.calle && <p>Lo enviamos a {[p.direccion.calle, p.direccion.comuna, p.direccion.region].filter(Boolean).join(", ")}.</p>}
          <p className="flex flex-wrap gap-4"><Enlace to={`/pedidos/${p.id}`}>Ver mi pedido</Enlace><Enlace to="/">Seguir mirando</Enlace></p>
        </div>
      </Tarjeta>
    )
  if (fallo)
    return (
      <Tarjeta titulo="El pago no se hizo">
        <div role="alert" className="grid gap-5">
          <p>No te cobramos nada. Puedes intentar de nuevo, con la misma tarjeta o con otra.</p>
          <p className="flex flex-wrap gap-4"><Enlace to="/carrito">Intentar de nuevo</Enlace><Enlace to="/">Volver al inicio</Enlace></p>
        </div>
      </Tarjeta>
    )
  return (
    <Tarjeta titulo="Estamos confirmando tu pago">
      <div role="status" className="grid gap-5">
        <p>{fin ? "Está tardando más de lo normal. No pagues de nuevo: apenas se confirme, te llegará un correo." : "Toma unos segundos. No cierres esta página."}</p>
        {fin && <p className="flex flex-wrap gap-4"><Enlace to="/pedidos">Ver mis pedidos</Enlace><Enlace to="/">Volver al inicio</Enlace></p>}
      </div>
    </Tarjeta>
  )
}
