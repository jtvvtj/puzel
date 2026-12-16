import express from 'express'
import Redis from 'ioredis'
import pg from 'pg'
import { Resend } from 'resend'

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const cache = new Redis(process.env.REDIS_URL)
const correo = new Resend(process.env.RESEND_API_KEY)
const app = express()
app.use(express.json())

app.get('/pedidos', async (_req, res) => {
  const guardado = await cache.get('pedidos')
  if (guardado) return res.json(JSON.parse(guardado))
  const { rows } = await db.query('select id, cliente, total, estado from pedidos order by id desc limit 50')
  await cache.set('pedidos', JSON.stringify(rows), 'EX', 60)
  res.json(rows)
})

app.post('/pedidos', async (req, res) => {
  const { cliente, email, total } = req.body
  const { rows } = await db.query('insert into pedidos (cliente, total, estado) values ($1, $2, $3) returning id', [cliente, total, 'Pendiente'])
  await cache.del('pedidos')
  await correo.emails.send({ from: 'pedidos@acme.cl', to: email, subject: 'Recibimos tu pedido', text: `Pedido #${rows[0].id} recibido.` })
  res.status(201).json({ id: rows[0].id })
})

app.listen(Number(process.env.PORT ?? 3000))
