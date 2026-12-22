/** Tu app: agrega aquí tus páginas. Las de cuentas ya están (rutasDeCuentas). Las pesadas, con lazy(). */
import { Link, Route, Routes } from "react-router-dom"
import { rutasDeCuentas, useSesion } from "@/base/cuentas"
import { NoExiste } from "@/base/ui"

function Barra() {
  const { persona, cargando } = useSesion()
  return (
    <header className="border-b">
      <nav aria-label="Principal" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="font-semibold">Mi app</Link>
        {!cargando && (persona ? <Link to="/cuenta">{persona.nombre}</Link> : <Link to="/entrar">Entrar</Link>)}
      </nav>
    </header>
  )
}
const Inicio = () => <main className="mx-auto max-w-6xl px-4 py-12"><h1 className="text-3xl font-semibold">Mi app</h1></main>

export default function Page() {
  return (
    <>
      <Barra />
      <Routes>
        <Route path="/" element={<Inicio />} />
        {rutasDeCuentas}
        <Route path="*" element={<NoExiste />} />
      </Routes>
    </>
  )
}
