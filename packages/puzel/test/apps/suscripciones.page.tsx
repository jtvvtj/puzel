import { useEffect, useState } from "react"
import { Link, Route, Routes, useLocation } from "react-router-dom"
import { rutasDeCuentas, useSesion } from "@/base/cuentas"
import { Boton, Estado, NoExiste, useDatos } from "@/base/ui"
import { api, fecha, pesos } from "@/lib/api"

function Metricas() {
  const [ok, setOk] = useState(() => localStorage.getItem("metricas"))
  const { pathname } = useLocation()
  useEffect(() => { if (ok === "si") void api("/api/visitas", { datos: { ruta: pathname } }).catch(() => {}) }, [ok, pathname])
  const elegir = (v: string) => { localStorage.setItem("metricas", v); setOk(v) }
  if (ok) return null
  return <aside aria-label="Métricas" className="fixed inset-x-0 bottom-0 border-t bg-background p-4"><p className="mb-2">¿Nos dejas contar tus visitas para mejorar? No guardamos quién eres.</p><div className="flex flex-wrap gap-2"><Boton onClick={() => elegir("si")}>Aceptar</Boton><Boton onClick={() => elegir("no")}>Rechazar</Boton></div></aside>
}
function Inicio() {
  const { persona } = useSesion()
  const d = useDatos<{ empresas: { id: number; nombre: string; plan: string }[] }>(persona ? "/api/empresas" : null)
  const s = useDatos<{ bien: boolean }>("/api/cuentas/terminos-x".replace("/cuentas/terminos-x", "/terminos"))
  return <main className="mx-auto max-w-4xl px-4 py-10"><h1 className="mb-4 text-3xl font-semibold">Equipo Claro</h1><p className="mb-6">Proyectos de tu empresa, ordenados. Plan pro por {pesos(10000)} al mes.</p>{persona ? <Estado de={d} vacio={{ si: (x) => !x.empresas.length, texto: "Crea tu primera empresa." }}>{(x) => <ul>{x.empresas.map((e) => <li key={e.id}>{e.nombre}: {e.plan}</li>)}</ul>}</Estado> : <Estado de={s}>{() => <p>Actualizado {fecha(Date.now())}. <Link className="underline" to="/registro">Crea tu cuenta</Link></p>}</Estado>}</main>
}
export default function Page() {
  const { persona } = useSesion()
  return (
    <>
      <header className="border-b"><nav aria-label="Principal" className="mx-auto flex max-w-4xl flex-wrap justify-between gap-4 px-4 py-3"><Link to="/">Equipo Claro</Link>{persona ? <Link to="/cuenta">{persona.nombre}</Link> : <Link to="/entrar">Entrar</Link>}</nav></header>
      <Routes><Route path="/" element={<Inicio />} />{rutasDeCuentas}<Route path="*" element={<NoExiste />} /></Routes>
      <Metricas />
    </>
  )
}
