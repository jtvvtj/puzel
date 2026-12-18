/** Páginas de la tienda de referencia (src/page.tsx). */
import { useState } from "react"
import { Link, Route, Routes } from "react-router-dom"
import { rutasDeCuentas, useSesion } from "@/base/cuentas"
import { Boton, Estado, NoExiste, useDatos } from "@/base/ui"
import { api, pesos } from "@/lib/api"

interface Producto { id: number; nombre: string; precio: number; stock: number; categoria: string }
function Inicio() {
  const p = useDatos<{ productos: Producto[] }>("/api/productos")
  const [aviso, setAviso] = useState("")
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-semibold">Café Andino</h1>
      <p role="status">{aviso}</p>
      <Estado de={p} vacio={{ si: (d) => !d.productos.length, texto: "Pronto habrá productos." }}>
        {(d) => (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {d.productos.map((x) => (
              <li key={x.id} className="rounded-lg border p-4">
                <h2 className="font-medium">{x.nombre}</h2>
                <p className="mb-3">{pesos(x.precio)}</p>
                <Boton disabled={!x.stock} onClick={() => void api("/api/carrito/items", { datos: { productoId: x.id, cantidad: 1 } }).then(() => setAviso(`Agregamos ${x.nombre} al carrito.`), (e: Error) => setAviso(e.message))}>{x.stock ? "Agregar al carrito" : "Agotado"}</Boton>
              </li>
            ))}
          </ul>
        )}
      </Estado>
    </main>
  )
}
export default function Page() {
  const { persona } = useSesion()
  return (
    <>
      <header className="border-b"><nav aria-label="Principal" className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4 py-3"><Link to="/">Café Andino</Link>{persona ? <Link to="/cuenta">{persona.nombre}</Link> : <Link to="/entrar">Entrar</Link>}</nav></header>
      <Routes>
        <Route path="/" element={<Inicio />} />
        {rutasDeCuentas}
        <Route path="*" element={<NoExiste />} />
      </Routes>
    </>
  )
}
