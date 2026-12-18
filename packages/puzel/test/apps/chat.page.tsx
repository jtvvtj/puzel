import { type FormEvent, useState } from "react"
import { Link, Route, Routes, useParams } from "react-router-dom"
import { rutasDeCuentas, useSesion } from "@/base/cuentas"
import { Boton, Estado, NoExiste, useDatos } from "@/base/ui"
import { api, fecha } from "@/lib/api"

interface Mensaje { id: number | string; texto: string; falla?: boolean }
function Mensajes() {
  const { id } = useParams()
  const d = useDatos<{ mensajes: Mensaje[] }>(`/api/conversaciones/${id}/mensajes`)
  const [mios, setMios] = useState<Mensaje[]>([])
  const [texto, setTexto] = useState("")
  async function mandar(m: Mensaje) {
    setMios((x) => [...x.filter((y) => y.id !== m.id), { ...m, falla: false }])
    try {
      await api(`/api/conversaciones/${id}/mensajes`, { datos: { texto: m.texto, claveCliente: String(m.id) } })
      setMios((x) => x.filter((y) => y.id !== m.id))
      await d.recargar()
    } catch {
      setMios((x) => x.map((y) => (y.id === m.id ? { ...y, falla: true } : y)))
    }
  }
  const enviar = (e: FormEvent) => { e.preventDefault(); if (texto.trim()) { void mandar({ id: crypto.randomUUID(), texto }); setTexto("") } }
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-4 text-2xl font-semibold">Mensajes</h1>
      <Estado de={d}>{(x) => <ul className="space-y-2">{x.mensajes.map((m) => <li key={m.id}>{m.texto}</li>)}</ul>}</Estado>
      <ul className="space-y-2">{mios.map((m) => <li key={m.id}>{m.texto} {m.falla ? <span role="alert">No se envió. <button type="button" className="underline" onClick={() => void mandar(m)}>Reintentar</button></span> : <span>Enviando…</span>}</li>)}</ul>
      <form onSubmit={enviar} className="mt-4 flex gap-2"><label className="sr-only" htmlFor="texto">Mensaje</label><input id="texto" type="text" className="min-h-11 flex-1 rounded-md border px-3" value={texto} onChange={(e) => setTexto(e.target.value)} /><Boton type="submit">Enviar</Boton></form>
    </main>
  )
}
function Inicio() {
  const d = useDatos<{ publicaciones: { id: number; nombre: string; html: string; creada: number }[] }>("/api/publicaciones")
  return <main className="mx-auto max-w-2xl px-4 py-8"><h1 className="mb-4 text-2xl font-semibold">Publicaciones del barrio</h1><Estado de={d} vacio={{ si: (x) => !x.publicaciones.length, texto: "Todavía no hay publicaciones." }}>{(x) => <ul>{x.publicaciones.map((p) => <li key={p.id}>{p.nombre}, {fecha(p.creada)}: {p.html.replace(/<[^>]+>/g, "")}</li>)}</ul>}</Estado></main>
}
export default function Page() {
  const { persona } = useSesion()
  return (
    <>
      <header className="border-b"><nav aria-label="Principal" className="mx-auto flex max-w-2xl flex-wrap justify-between gap-4 px-4 py-3"><Link to="/">Barrio</Link>{persona ? <Link to="/cuenta">{persona.nombre}</Link> : <Link to="/entrar">Entrar</Link>}</nav></header>
      <Routes><Route path="/" element={<Inicio />} /><Route path="/mensajes/:id" element={<Mensajes />} />{rutasDeCuentas}<Route path="*" element={<NoExiste />} /></Routes>
    </>
  )
}
