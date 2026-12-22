import express from 'express'
import { exigirSesion } from './auth.js'
import { avisarPorCorreo, encolarPedido, guardarPedido, leerPedido, pedirFactura, urlParaSubirFoto } from './aws.js'

const app = express()
app.use(express.json())

app.post('/api/pedidos', exigirSesion, async (req, res) => {
  const pedido = { id: crypto.randomUUID(), usuario: req.usuario.sub, items: req.body.items, creado: Date.now() }
  await guardarPedido(pedido)
  await encolarPedido(pedido)
  await pedirFactura(pedido)
  await avisarPorCorreo(req.usuario.email ?? req.body.email, 'Recibimos tu pedido', `Pedido ${pedido.id}`)
  res.status(201).json(pedido)
})

app.get('/api/pedidos/:id', exigirSesion, async (req, res) => {
  const pedido = await leerPedido(req.params.id)
  if (!pedido) return res.status(404).json({ error: 'no existe' })
  res.json(pedido)
})

app.post('/api/fotos', exigirSesion, async (req, res) => {
  res.json({ url: await urlParaSubirFoto(`fotos/${req.usuario.sub}/${crypto.randomUUID()}`, req.body.tipo) })
})

app.listen(Number(process.env.PORT ?? 3000))
