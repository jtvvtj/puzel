import { useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { Buscador } from './components/Buscador'
import { Galeria } from './components/Galeria'
import { ListaPedidos } from './components/ListaPedidos'

export interface Pedido {
  id: number
  cliente: string
  total: number
  estado: 'Pendiente' | 'Enviado' | 'Entregado'
}

const PEDIDOS: Pedido[] = [
  { id: 1001, cliente: 'Ana Rojas', total: 25990, estado: 'Entregado' },
  { id: 1002, cliente: 'Bruno Díaz', total: 12490, estado: 'Enviado' },
  { id: 1003, cliente: 'Carla Muñoz', total: 48900, estado: 'Pendiente' },
  { id: 1004, cliente: 'Diego Soto', total: 7990, estado: 'Entregado' },
]

function Home() {
  const [busqueda, setBusqueda] = useState('')
  const lista = PEDIDOS.filter((p) => p.cliente.toLowerCase().includes(busqueda.toLowerCase()))
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <h1 className="text-3xl font-bold">Acme</h1>
      <Buscador valor={busqueda} alCambiar={setBusqueda} placeholder="Buscar cliente" />
      <ListaPedidos pedidos={lista} alSeleccionar={(p) => console.log('pedido', p.id)} />
      <Galeria fotos={['https://picsum.photos/seed/a/300/200', 'https://picsum.photos/seed/b/300/200']} />
    </main>
  )
}

export default function App() {
  return (
    <>
      <nav className="flex gap-4 border-b p-4">
        <Link to="/">Inicio</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </>
  )
}
