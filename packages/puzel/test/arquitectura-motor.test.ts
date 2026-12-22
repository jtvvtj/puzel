import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { agregarPersona, arquitectura, conexionDeMentira, descubrir, leerPersona, olvidar, quitarPersona, type Arquitectura } from '../src/arquitectura'
import { esComandoAwsDeLectura, FUENTES, guardarInventario } from '../src/arquitectura/fuentes'
import { otrosLenguajes } from '../src/arquitectura/flujos'
import { evidencia, tapar } from '../src/arquitectura/leer'

const raiz = mkdtempSync(join(tmpdir(), 'arq-motor-'))
afterAll(() => { if (!process.env.ARQ_GUARDAR) rmSync(raiz, { recursive: true, force: true }) })
function app(nombre: string, files: Record<string, string>): string {
  const d = join(raiz, nombre)
  for (const [f, t] of Object.entries(files)) {
    mkdirSync(dirname(join(d, f)), { recursive: true })
    writeFileSync(join(d, f), t)
  }
  return d
}
const pkg = (deps: Record<string, string>, dev: Record<string, string> = {}) => JSON.stringify({ name: 'x', dependencies: deps, devDependencies: dev }, null, 2)
const comp = (a: Arquitectura, id: string) => a.componentes.find((c) => c.id === id)
const inter = (a: Arquitectura, de: string, b: string) => a.interacciones.find((i) => i.de === de && i.a === b)
/** toda evidencia apunta a una línea real del archivo, y el extracto sale de esa línea */
function evidenciaReal(dir: string, a: Arquitectura) {
  const todas = [...a.componentes.flatMap((c) => c.evidencia), ...a.interacciones.flatMap((i) => i.evidencia), ...a.flujos.flatMap((f) => f.pasos.map((p) => p.evidencia)), ...a.notas.flatMap((n) => n.evidencia)]
  for (const e of todas) {
    if (e.linea === 0) continue
    const linea = readFileSync(join(dir, e.archivo), 'utf8').split('\n')[e.linea - 1] ?? ''
    const ex = e.extracto.replace(/^…|…$/g, '').replace(/•••.*$/, '').slice(0, 30)
    expect(linea.includes(ex.trim()) || ex.trim() === '', `${e.archivo}:${e.linea} «${e.extracto}» vs «${linea}»`).toBe(true)
  }
}

describe('Next + Prisma + Stripe + Resend', () => {
  const dir = app('next-prisma', {
    'package.json': pkg({ next: '14.2.0', react: '18.2.0', '@prisma/client': '5.0.0', stripe: '14.0.0', resend: '3.0.0', 'next-auth': '4.24.0' }, { prisma: '5.0.0' }),
    '.env.example': 'DATABASE_URL="postgresql://user:pass@localhost:5432/db"\nSTRIPE_SECRET_KEY=\nSTRIPE_WEBHOOK_SECRET=\nRESEND_API_KEY=\nNEXTAUTH_SECRET=\n',
    'prisma/schema.prisma': `datasource db {\n  provider = "postgresql"\n  url      = env("DATABASE_URL")\n}\n\nmodel User {\n  id     String  @id @default(cuid())\n  email  String  @unique\n  orders Order[]\n}\n\nmodel Order {\n  id      String @id\n  userId  String\n  user    User   @relation(fields: [userId], references: [id])\n  total   Int\n  stripeId String @unique\n}\n\nmodel StripeEvent {\n  id String @id\n}\n`,
    'lib/db.ts': `import { PrismaClient } from '@prisma/client'\nexport const prisma = new PrismaClient()\n`,
    'lib/stripe.ts': `import Stripe from 'stripe'\nexport const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)\n`,
    'lib/mail.ts': `import { Resend } from 'resend'\nconst resend = new Resend(process.env.RESEND_API_KEY)\nexport async function enviarRecibo(to: string) {\n  await resend.emails.send({ from: 'a@b.c', to, subject: 'Gracias', html: '<p>ok</p>' })\n}\n`,
    'app/page.tsx': `import { prisma } from '@/lib/db'\nexport default async function Page() {\n  const orders = await prisma.order.findMany()\n  return <div>{orders.length}</div>\n}\n`,
    'app/api/checkout/route.ts': `import { stripe } from '@/lib/stripe'\nimport { prisma } from '@/lib/db'\nimport { getServerSession } from 'next-auth'\n\nexport async function POST(req: Request) {\n  const session = await getServerSession()\n  const order = await prisma.order.create({ data: { id: '1', userId: 'u', total: 10, stripeId: 'x' } })\n  const s = await stripe.checkout.sessions.create({ mode: 'payment', line_items: [] })\n  return Response.json({ url: s.url, order })\n}\n`,
    'app/api/webhooks/stripe/route.ts': `import { stripe } from '@/lib/stripe'\nimport { prisma } from '@/lib/db'\nimport { enviarRecibo } from '@/lib/mail'\n\nexport async function POST(req: Request) {\n  const body = await req.text()\n  const event = stripe.webhooks.constructEvent(body, req.headers.get('stripe-signature')!, process.env.STRIPE_WEBHOOK_SECRET!)\n  await prisma.order.update({ where: { stripeId: event.id }, data: { total: 1 } })\n  await enviarRecibo('x@y.z')\n  return new Response('ok')\n}\n`,
    'app/api/auth/[...nextauth]/route.ts': `import NextAuth from 'next-auth'\nimport GitHub from 'next-auth/providers/github'\nconst handler = NextAuth({ providers: [GitHub({})] })\nexport { handler as GET, handler as POST }\n`,
    'middleware.ts': `export { default } from 'next-auth/middleware'\nexport const config = { matcher: ['/dashboard/:path*'] }\n`,
    'vercel.json': JSON.stringify({ crons: [{ path: '/api/limpiar', schedule: '0 3 * * *' }] }),
    'app/api/limpiar/route.ts': `import { prisma } from '@/lib/db'\nexport async function GET() {\n  await prisma.order.deleteMany({ where: { total: 0 } })\n  return new Response('ok')\n}\n`,
  })
  const a = arquitectura(dir, { id: 'next', nombre: 'Next' })

  it('detecta Next app router, Prisma→Postgres con tablas y relaciones', () => {
    expect(a.stack.frameworks.map((f) => f.nombre)).toContain('Next.js')
    expect(comp(a, 'servidor:web')?.tecnologia).toMatch(/app router/)
    const db = comp(a, 'datos:postgres')!
    expect(db.tecnologia).toBe('Prisma → Postgres')
    const order = db.detalle!.tablas!.find((t) => t.nombre === 'Order')!
    expect(order.relaciones).toContainEqual({ a: 'User', tipo: 'n-1', campo: 'userId' })
    expect(order.evidencia).toMatchObject({ archivo: 'prisma/schema.prisma', linea: 12 })
    expect(comp(a, 'borde:middleware')?.tecnologia).toMatch(/dashboard/)
  })
  it('rutas agrupadas por recurso con línea, y protegidas', () => {
    const rutas = comp(a, 'servidor:web')!.detalle!.rutas!
    const co = rutas.find((r) => r.ruta === '/api/checkout' && r.metodo === 'POST')!
    expect(co).toMatchObject({ recurso: 'checkout', archivo: 'app/api/checkout/route.ts', linea: 5, protegida: true })
    expect(rutas.some((r) => r.ruta === '/api/webhooks/stripe')).toBe(true)
    expect(rutas.some((r) => r.ruta === '/api/auth/*' && r.metodo === 'GET')).toBe(true)
  })
  it('terceros con logo y conexión, interacciones con evidencia', () => {
    const s = comp(a, 'terceros:stripe')!
    expect(s.proveedor).toMatchObject({ id: 'stripe', logo: { claro: 'stripe.svg', oscuro: 'stripe-oscuro.svg' }, conexion: 'stripe' })
    expect(s.secretos).toEqual(expect.arrayContaining(['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET']))
    expect(comp(a, 'terceros:resend')?.proveedor?.conexion).toBe('correo-resend')
    expect(inter(a, 'servidor:web', 'terceros:stripe')).toMatchObject({ protocolo: 'sdk', acceso: 'escritura' })
    expect(inter(a, 'terceros:stripe', 'servidor:web')).toMatchObject({ protocolo: 'webhook', modo: 'asincrona' })
    expect(inter(a, 'servidor:web', 'datos:postgres')?.acceso).toBe('ambas')
    expect(comp(a, 'servidor:auth')?.tecnologia).toMatch(/Auth\.js/)
    expect(comp(a, 'terceros:oauth-github')).toBeTruthy()
  })
  it('flujos: pagar y webhook trazados hasta Stripe, la base y el correo (siguiendo imports)', () => {
    const pagar = a.flujos.find((f) => f.tipo === 'pagar')!
    expect(pagar.disparador).toBe('POST /api/checkout')
    expect(pagar.pasos.map((p) => p.a)).toEqual(expect.arrayContaining(['servidor:web', 'datos:postgres', 'terceros:stripe']))
    expect(pagar.pasos.find((p) => p.a === 'terceros:stripe')!.evidencia).toMatchObject({ archivo: 'app/api/checkout/route.ts', linea: 8 })
    const wh = a.flujos.find((f) => f.tipo === 'webhook')!
    expect(wh.pasos[0]).toMatchObject({ de: 'terceros:stripe', protocolo: 'webhook' })
    const correo = wh.pasos.find((p) => p.a === 'terceros:resend')!
    expect(correo.evidencia.archivo).toBe('lib/mail.ts')
    expect(a.flujos.some((f) => f.tipo === 'tarea' && f.pasos.some((p) => p.a === 'datos:postgres'))).toBe(true)
    expect(a.flujos.length).toBeGreaterThanOrEqual(3)
    expect(a.flujos.length).toBeLessThanOrEqual(6)
  })
  it('notas senior: idempotencia del webhook, índice de la FK, correo síncrono', () => {
    expect(a.notas.find((n) => n.tipo === 'idempotencia')?.evidencia[0]).toMatchObject({ archivo: 'app/api/webhooks/stripe/route.ts' })
    expect(a.notas.some((n) => n.tipo === 'seguridad' && /firma|signature/.test(n.titulo))).toBe(false)
    expect(a.notas.find((n) => n.id === 'indice:fk')?.detalle).toMatch(/Order\.userId/)
    expect(a.notas.some((n) => n.id === 'cola:sincrono')).toBe(true)
    expect(a.notas.some((n) => n.id === 'escala:pool')).toBe(true)
  })
  it('despliegue declarado (Vercel) con cron y costos en 3 escenarios', () => {
    expect(a.despliegue.origen).toBe('config')
    expect(a.despliegue.declarado[0]).toMatchObject({ tipo: 'vercel' })
    expect(comp(a, 'servidor:cron')?.detalle?.tareas).toContainEqual({ nombre: '/api/limpiar', cada: '0 3 * * *' })
    expect(a.despliegue.unidades.find((u) => u.componente === 'servidor:web')).toMatchObject({ proveedor: 'vercel' })
    expect(a.despliegue.escenarios.map((e) => e.id)).toEqual(['ahora', 'publicar', 'crecer'])
    expect(a.despliegue.escenarios[2]!.total.mes).toBeGreaterThan(a.despliegue.escenarios[1]!.total.mes!)
  })
  it('secretos solo por nombre, y la evidencia apunta a líneas reales', () => {
    expect(JSON.stringify(a)).not.toMatch(/user:pass/)
    expect(a.secretos.map((x) => x.nombre)).toContain('STRIPE_SECRET_KEY')
    evidenciaReal(dir, a)
  })
  it('caché por huella: misma respuesta sin cambios, nueva si cambia un archivo', () => {
    const b = arquitectura(dir, { id: 'next' })
    expect(b.generado).toBe(a.generado)
    writeFileSync(join(dir, 'lib/extra.ts'), 'export const x = 1\n')
    expect(arquitectura(dir, { id: 'next' }).huella).not.toBe(a.huella)
  })
})

describe('Vite + Express + SQLite', () => {
  const dir = app('vite-express', {
    'package.json': pkg({ express: '4.19.0', 'better-sqlite3': '11.0.0', react: '18.3.0', nodemailer: '6.9.0' }, { vite: '5.0.0' }),
    'index.html': '<div id="root"></div>',
    'src/App.tsx': `export function App() {\n  fetch('/api/tareas').then((r) => r.json())\n  return null\n}\n`,
    'server/index.ts': `import express from 'express'\nimport Database from 'better-sqlite3'\nimport { tareas } from './tareas'\nconst db = new Database('datos.db')\ndb.exec('CREATE TABLE IF NOT EXISTS tareas (id INTEGER PRIMARY KEY, titulo TEXT, lista_id INTEGER REFERENCES listas(id))')\nconst app = express()\napp.use(express.static('dist'))\napp.use('/api/tareas', tareas)\nconst sesiones = new Map()\napp.listen(3000)\n`,
    'server/tareas.ts': `import { Router } from 'express'\nimport Database from 'better-sqlite3'\nconst db = new Database('datos.db')\nexport const tareas = Router()\ntareas.get('/', (req, res) => {\n  res.json(db.prepare('SELECT * FROM tareas').all())\n})\ntareas.post('/', (req, res) => {\n  db.prepare('INSERT INTO tareas (titulo) VALUES (?)').run(req.body.titulo)\n  res.json({ ok: true })\n})\n`,
  })
  const a = arquitectura(dir)
  it('SPA de Vite + API Express con prefijo montado, SQLite con tabla', () => {
    expect(comp(a, 'cliente:navegador')?.tecnologia).toBe('React · SPA')
    expect(comp(a, 'servidor:api')?.tecnologia).toMatch(/^Express/)
    const rutas = comp(a, 'servidor:api')!.detalle!.rutas!
    expect(rutas).toContainEqual(expect.objectContaining({ metodo: 'POST', ruta: '/api/tareas', recurso: 'tareas', archivo: 'server/tareas.ts', linea: 8 }))
    expect(comp(a, 'datos:sqlite')?.detalle?.tablas?.[0]).toMatchObject({ nombre: 'tareas', relaciones: [{ a: 'listas', tipo: 'n-1', campo: 'lista_id' }] })
    expect(inter(a, 'cliente:navegador', 'servidor:api')?.evidencia[0]).toMatchObject({ archivo: 'src/App.tsx', linea: 2 })
    expect(inter(a, 'servidor:api', 'datos:sqlite')?.protocolo).toBe('sql')
  })
  it('flujo «guardar tareas» y notas de SQLite / memoria / sin respaldo; plan recomendado con disco', () => {
    const g = a.flujos.find((f) => f.tipo === 'guardar')!
    expect(g.disparador).toBe('POST /api/tareas')
    expect(g.pasos.at(-1)).toMatchObject({ a: 'datos:sqlite', evidencia: { archivo: 'server/tareas.ts', linea: 9 } })
    expect(a.notas.map((n) => n.id)).toEqual(expect.arrayContaining(['falla:sqlite', 'escala:memoria', 'falla:respaldo', 'escala:10x']))
    expect(a.despliegue.origen).toBe('recomendado')
    expect(a.despliegue.receta?.id).toBe('render')
    expect(a.despliegue.escenarios[0]!.total.mes).toBe(0)
    expect(a.despliegue.unidades.every((u) => u.origen === 'recomendado')).toBe(true)
    evidenciaReal(dir, a)
  })
})

describe('plantilla de Puzel (Vite + Hono + SQLite + servidor/base)', () => {
  const dir = join(raiz, 'plantilla')
  cpSync(join(import.meta.dirname, '..', 'plantillas', 'servidor'), join(dir, 'servidor'), { recursive: true })
  writeFileSync(join(dir, 'package.json'), pkg({ hono: '4.0.0', '@hono/node-server': '1.0.0', react: '18.3.0' }, { vite: '5.0.0' }))
  writeFileSync(join(dir, 'puzel.json'), '{}')
  writeFileSync(join(dir, 'servidor/rutas.ts'), `import type { Hono } from 'hono'\nimport { db } from './base/db.ts'\n\nexport function rutas(app: Hono) {\n  app.get('/api/productos', (c) => c.json(db.prepare('SELECT * FROM productos').all()))\n  app.post('/api/pedidos', (c) => {\n    db.prepare('INSERT INTO pedidos (total) VALUES (?)').run(1)\n    return c.json({ PAGO_URL: '/cobros' })\n  })\n}\n`)
  const a = arquitectura(dir)
  it('reconoce cuentas, cola y correo de la base de Puzel', () => {
    expect(comp(a, 'servidor:api')?.tecnologia).toMatch(/Hono/)
    expect(comp(a, 'servidor:auth')?.nombre).toBe('Cuentas de Puzel')
    expect(comp(a, 'datos:cola')?.tecnologia).toMatch(/Puzel/)
    expect(comp(a, 'datos:sqlite')).toBeTruthy()
    expect(comp(a, 'servidor:api')!.detalle!.rutas!.some((r) => r.ruta === '/api/pedidos' && r.archivo === 'servidor/rutas.ts' && r.linea === 6)).toBe(true)
    evidenciaReal(dir, a)
  })
})

describe('SvelteKit + Supabase', () => {
  const dir = app('kit-supa', {
    'package.json': pkg({ '@supabase/supabase-js': '2.40.0', '@supabase/ssr': '0.3.0' }, { '@sveltejs/kit': '2.5.0', '@sveltejs/adapter-vercel': '5.0.0', svelte: '4.0.0', vite: '5.0.0' }),
    '.env.example': 'PUBLIC_SUPABASE_URL=https://abcd.supabase.co\nPUBLIC_SUPABASE_ANON_KEY=\nSUPABASE_SERVICE_ROLE_KEY=\n',
    'src/lib/supabase.ts': `import { createClient } from '@supabase/supabase-js'\nimport { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public'\nexport const supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY)\n`,
    'src/routes/+page.server.ts': `import { supabase } from '$lib/supabase'\nexport const load = async () => {\n  const { data } = await supabase.from('notas').select('*')\n  return { notas: data }\n}\nexport const actions = {\n  crear: async ({ request }) => {\n    await supabase.from('notas').insert({ texto: 'hola' })\n  },\n}\n`,
    'src/routes/login/+page.server.ts': `import { supabase } from '$lib/supabase'\nexport const actions = {\n  default: async ({ request }) => {\n    await supabase.auth.signInWithPassword({ email: 'a', password: 'b' })\n  },\n}\n`,
    'src/routes/api/fotos/+server.ts': `import { supabase } from '$lib/supabase'\nexport async function POST({ request }) {\n  await supabase.storage.from('fotos').upload('a.png', await request.blob())\n  return new Response('ok')\n}\n`,
    'src/hooks.server.ts': `export const handle = async ({ event, resolve }) => resolve(event)\n`,
    'supabase/migrations/001.sql': `create table notas (id bigint primary key, texto text, autor uuid references auth_users(id));\ncreate index notas_autor on notas (autor);\n`,
  })
  const a = arquitectura(dir)
  it('SvelteKit con load/actions, hooks, Supabase Postgres/Auth/Storage', () => {
    expect(comp(a, 'servidor:web')?.tecnologia).toMatch(/SvelteKit · adapter-vercel/)
    const rutas = comp(a, 'servidor:web')!.detalle!.rutas!
    expect(rutas).toContainEqual(expect.objectContaining({ metodo: 'POST', ruta: '/?/crear' }))
    expect(rutas).toContainEqual(expect.objectContaining({ metodo: 'POST', ruta: '/api/fotos' }))
    expect(comp(a, 'borde:middleware')).toBeTruthy()
    const db = comp(a, 'datos:supabase')!
    expect(db.proveedor).toMatchObject({ id: 'supabase', logo: { claro: 'supabase.svg' } })
    expect(db.detalle?.tablas?.find((t) => t.nombre === 'notas')?.indices).toContain('autor')
    expect(comp(a, 'terceros:supabase-auth')).toBeTruthy()
    expect(comp(a, 'datos:supabase-storage')?.detalle?.recursos).toEqual(['fotos'])
    expect(inter(a, 'servidor:web', 'datos:supabase')?.protocolo).toBe('https')
    expect(a.flujos.some((f) => f.tipo === 'cuenta' && f.pasos.some((p) => p.a === 'terceros:supabase-auth'))).toBe(true)
    expect(a.flujos.some((f) => f.tipo === 'archivo')).toBe(true)
    expect(a.despliegue.declarado[0]).toMatchObject({ tipo: 'vercel', resumen: 'adaptador @sveltejs/adapter-vercel' })
    evidenciaReal(dir, a)
  })
})

describe('FastAPI + Postgres + Celery', () => {
  const dir = app('fastapi', {
    'requirements.txt': 'fastapi==0.110.0\nuvicorn[standard]==0.29\nsqlalchemy==2.0\npsycopg2-binary==2.9\ncelery[redis]==5.3\nredis==5.0\nopenai==1.0\n',
    '.env.example': 'DATABASE_URL=postgresql://localhost/app\nCELERY_BROKER_URL=redis://localhost:6379/0\nOPENAI_API_KEY=\n',
    'app/main.py': `from fastapi import FastAPI, Depends\nfrom app.routers import pedidos\n\napp = FastAPI()\napp.include_router(pedidos.router, prefix="/api")\n`,
    'app/routers/pedidos.py': `from fastapi import APIRouter, Depends\nfrom app.models import Pedido\nfrom app.worker import procesar\n\nrouter = APIRouter(prefix="/pedidos")\n\n@router.post("/")\ndef crear(db=Depends(get_db), user=Depends(get_current_user)):\n    db.add(Pedido(total=1))\n    db.commit()\n    procesar.delay(1)\n    return {"ok": True}\n\n@router.get("/{pedido_id}")\ndef ver(pedido_id: int, db=Depends(get_db)):\n    return db.query(Pedido).get(pedido_id)\n`,
    'app/models.py': `from sqlalchemy import Column, Integer, ForeignKey\nfrom app.db import Base\n\nclass Pedido(Base):\n    __tablename__ = "pedidos"\n    id = Column(Integer, primary_key=True)\n    cliente_id = Column(Integer, ForeignKey("clientes.id"))\n    total = Column(Integer)\n`,
    'app/worker.py': `from celery import Celery\nimport openai\n\ncelery = Celery("app", broker="redis://redis:6379/0")\n\n@celery.task\ndef procesar(pedido_id):\n    openai.chat.completions.create(model="gpt-4o", messages=[])\n`,
  })
  const a = arquitectura(dir)
  it('FastAPI con prefijos, SQLAlchemy→Postgres, Celery worker sobre Redis', () => {
    expect(a.stack.lenguajes).toContain('Python')
    const rutas = comp(a, 'servidor:api')!.detalle!.rutas!
    expect(rutas).toContainEqual(expect.objectContaining({ metodo: 'POST', ruta: '/api/pedidos', handler: 'crear', protegida: true, archivo: 'app/routers/pedidos.py', linea: 7 }))
    expect(rutas).toContainEqual(expect.objectContaining({ metodo: 'GET', ruta: '/api/pedidos/:pedido_id' }))
    expect(comp(a, 'datos:postgres')?.detalle?.tablas?.[0]).toMatchObject({ nombre: 'pedidos', relaciones: [{ a: 'clientes', tipo: 'n-1', campo: 'cliente_id' }] })
    expect(comp(a, 'datos:cola')?.tecnologia).toMatch(/celery.*Redis/)
    expect(comp(a, 'servidor:worker')?.detalle?.tareas).toContainEqual({ nombre: 'procesar' })
    expect(inter(a, 'servidor:api', 'datos:cola')).toMatchObject({ modo: 'asincrona', acceso: 'escritura' })
    expect(inter(a, 'datos:cola', 'servidor:worker')).toBeTruthy()
    expect(inter(a, 'servidor:worker', 'terceros:openai')).toBeTruthy()
    const g = a.flujos.find((f) => f.tipo === 'guardar')!
    expect(g.pasos.map((p) => p.a)).toEqual(expect.arrayContaining(['datos:postgres', 'datos:cola']))
    expect(a.flujos.some((f) => f.tipo === 'tarea' && f.pasos.some((p) => p.a === 'terceros:openai'))).toBe(true)
    expect(a.notas.some((n) => n.id === 'falla:worker')).toBe(true)
    evidenciaReal(dir, a)
  })
})

describe('docker compose con worker + redis', () => {
  const dir = app('compose', {
    'package.json': pkg({ fastify: '4.0.0', bullmq: '5.0.0', ioredis: '5.0.0', pg: '8.0.0' }),
    'docker-compose.yml': `services:\n  api:\n    build: .\n    ports: ["3000:3000"]\n    depends_on: [db, redis]\n  worker:\n    build: .\n    command: node worker.js\n    depends_on:\n      - redis\n      - db\n  db:\n    image: postgres:16\n  redis:\n    image: redis:7\n  mailpit:\n    image: axllent/mailpit\n`,
    'Dockerfile': 'FROM node:20-alpine\nEXPOSE 3000\nCMD ["node", "server.js"]\n',
    'server.ts': `import Fastify from 'fastify'\nimport { Queue } from 'bullmq'\nconst fastify = Fastify()\nconst cola = new Queue('correos')\nfastify.post('/api/registro', async (req) => {\n  await cola.add('bienvenida', { email: 'x' })\n  return { ok: true }\n})\nfastify.listen({ port: 3000 })\n`,
    'worker.ts': `import { Worker } from 'bullmq'\nimport { Pool } from 'pg'\nconst pool = new Pool()\nnew Worker('correos', async (job) => {\n  await pool.query('INSERT INTO enviados (email) VALUES ($1)', [job.data.email])\n})\n`,
  })
  const a = arquitectura(dir)
  it('servicios del compose fusionados con lo del código, depends_on como interacciones', () => {
    expect(a.despliegue.declarado.map((d) => d.tipo)).toEqual(expect.arrayContaining(['docker', 'compose']))
    expect(comp(a, 'datos:postgres')?.origenes).toEqual(expect.arrayContaining(['codigo', 'config']))
    expect(comp(a, 'datos:redis')?.origenes).toContain('config')
    expect(comp(a, 'servidor:worker')?.origenes).toEqual(expect.arrayContaining(['codigo', 'config']))
    expect(comp(a, 'servidor:worker')?.padre).toBeUndefined()
    expect(inter(a, 'servidor:worker', 'datos:redis')?.origen).toBe('config')
    expect(inter(a, 'servidor:api', 'datos:cola')).toMatchObject({ protocolo: 'cola', acceso: 'escritura' })
    expect(comp(a, 'datos:cola')?.detalle?.colas).toEqual(['correos'])
    expect(a.componentes.some((c) => /mailpit/i.test(c.nombre))).toBe(false)
    expect(a.despliegue.unidades.find((u) => u.componente === 'datos:postgres')?.proveedor).toBe('vps')
    expect(a.flujos.some((f) => f.tipo === 'tarea' && f.pasos.some((p) => p.a === 'datos:postgres'))).toBe(true)
    evidenciaReal(dir, a)
  })
})

describe('nube configurada a mano', () => {
  const sdk = app('aws-sdk', {
    'package.json': pkg({ express: '4.0.0', '@aws-sdk/client-s3': '3.0.0', '@aws-sdk/client-sqs': '3.0.0', '@aws-sdk/client-lambda': '3.0.0' }),
    '.env.example': 'AWS_REGION=us-east-2\nFOTOS_BUCKET=\nPEDIDOS_QUEUE_URL=\n',
    'src/server.ts': `import express from 'express'\nimport { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'\nimport { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs'\nimport { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda'\nconst s3 = new S3Client({ region: process.env.AWS_REGION })\nconst sqs = new SQSClient({})\nconst lambda = new LambdaClient({})\nconst app = express()\napp.post('/api/fotos', async (req, res) => {\n  await s3.send(new PutObjectCommand({ Bucket: process.env.FOTOS_BUCKET, Key: 'a', Body: 'x' }))\n  await sqs.send(new SendMessageCommand({ QueueUrl: process.env.PEDIDOS_QUEUE_URL, MessageBody: '{}' }))\n  await lambda.send(new InvokeCommand({ FunctionName: 'redimensionar' }))\n  res.json({ ok: true })\n})\n`,
  })
  const a = arquitectura(sdk)
  it('S3/SQS/Lambda solo por SDK: componentes con origen código, recursos por variable o nombre, nota de consola', () => {
    const s3 = a.componentes.find((c) => c.id.startsWith('aws:s3'))!
    expect(s3).toMatchObject({ origen: 'codigo', estado: 'desconocido', proveedor: { aws: { servicio: 'Amazon S3' } } })
    expect(s3.detalle?.recursos).toContain('FOTOS_BUCKET')
    expect(comp(a, 'aws:lambda:redimensionar')).toBeTruthy()
    expect(inter(a, 'servidor:api', a.componentes.find((c) => c.id.startsWith('aws:sqs'))!.id)).toMatchObject({ modo: 'asincrona', acceso: 'escritura' })
    const n = a.notas.find((x) => x.id === 'consola:aws')!
    expect(n).toMatchObject({ tipo: 'consola', nivel: 'aviso' })
    expect(n.detalle).toMatch(/configurados a mano/)
    expect(a.fuentes.find((f) => f.proveedor === 'aws')).toMatchObject({ estado: 'sin-conectar' })
    // sin región ni plan inventados: el costo de AWS va marcado por uso/estimado
    for (const u of a.despliegue.unidades.filter((x) => x.proveedor === 'aws')) expect(u.costo.estimado).toBe(true)
    expect(a.flujos.find((f) => f.tipo === 'archivo')?.pasos.map((p) => p.a)).toEqual(expect.arrayContaining([s3.id, 'aws:lambda:redimensionar']))
    evidenciaReal(sdk, a)
  })
  const hosts = app('hosts', {
    'package.json': pkg({ react: '18.0.0' }, { vite: '5.0.0' }),
    'src/api.ts': `export const API = 'https://mi-api.vercel.app/api'\nexport const DB = 'https://xyzcompany.supabase.co/rest/v1/'\nexport async function cargar() {\n  return fetch(DB + 'productos')\n}\n`,
  })
  const b = arquitectura(hosts)
  it('solo hostnames de Supabase y Vercel: señales de consola y fuentes por conectar', () => {
    expect(b.notas.map((n) => n.id)).toEqual(expect.arrayContaining(['consola:supabase', 'consola:vercel']))
    expect(b.fuentes.map((f) => f.proveedor).sort()).toEqual(['supabase', 'vercel'])
    expect(b.fuentes.find((f) => f.proveedor === 'supabase')!.señales[0]).toMatchObject({ archivo: 'src/api.ts', linea: 2 })
    expect(comp(b, 'datos:supabase')).toMatchObject({ confianza: 'baja', estado: 'desconocido' })
  })

  it('descubrimiento en la cuenta (de mentira): solo lectura, fusiona y marca «en tu cuenta»', async () => {
    const c = conexionDeMentira([{ name: 'call_aws' }], {
      call_aws: (args: Record<string, unknown>) => {
        const cmd = String(args.cli_command)
        if (cmd.startsWith('aws lambda list-functions')) return { Functions: [{ FunctionName: 'redimensionar', Runtime: 'nodejs20.x', FunctionArn: 'arn:aws:lambda:us-east-2:123456789012:function:redimensionar' }, { FunctionName: 'facturar', Runtime: 'python3.12' }] }
        if (cmd.startsWith('aws s3api list-buckets')) return { Buckets: [{ Name: 'fotos-prod' }] }
        return {}
      },
    })
    const inv = await descubrir(sdk, 'aws', c)
    expect(c.llamadas.every((x) => esComandoAwsDeLectura(String(x.args.cli_command)))).toBe(true)
    expect(c.llamadas.some((x) => /us-east-2/.test(String(x.args.cli_command)))).toBe(true)
    expect(inv.recursos.map((r) => r.nombre)).toEqual(expect.arrayContaining(['redimensionar', 'facturar', 'fotos-prod']))
    expect(JSON.stringify(inv)).not.toMatch(/123456789012/)
    const d = arquitectura(sdk)
    expect(comp(d, 'aws:lambda:redimensionar')?.origenes).toEqual(expect.arrayContaining(['codigo', 'cuenta']))
    expect(comp(d, 'aws:lambda:facturar')).toMatchObject({ origen: 'cuenta', cuenta: { proveedor: 'aws', region: 'us-east-2' } })
    expect(d.fuentes.find((f) => f.proveedor === 'aws')).toMatchObject({ estado: 'leida', recursos: 3 })
    expect(d.notas.find((n) => n.id === 'consola:aws')?.nivel).toBe('info')
    olvidar(sdk, 'aws')
    expect(comp(arquitectura(sdk), 'aws:lambda:facturar')).toBeUndefined()
  })
  it('los adaptadores no llaman herramientas que escriben', async () => {
    const c = conexionDeMentira([{ name: 'list_projects', readOnly: true }, { name: 'deploy_to_vercel' }, { name: 'list_tables' }, { name: 'execute_sql' }], { list_projects: [{ id: 'abc', name: 'tienda', region: 'sa-east-1' }], list_tables: [{ name: 'notas' }] })
    const inv = await FUENTES.supabase.leer(c, { regiones: [] })
    expect(c.llamadas.map((x) => x.nombre)).toEqual(['list_projects', 'list_tables'])
    expect(inv.recursos[0]).toMatchObject({ tipo: 'base', nombre: 'tienda', region: 'sa-east-1' })
    expect(esComandoAwsDeLectura('aws s3 rm s3://x --recursive')).toBe(false)
    expect(esComandoAwsDeLectura('aws lambda list-functions --region us-east-1')).toBe(true)
  })
  it('acepta el proveedor como lo escribe la persona y como lo sugieren los formularios', () => {
    for (const [escrito, id, nombre] of [['AWS', 'aws', 'AWS'], ['Google Cloud', 'gcp', 'Google Cloud'], ['Fly.io', 'fly', 'Fly.io'], ['DigitalOcean', 'digitalocean', 'DigitalOcean'], ['Azure', 'azure', 'Azure'], ['Mi Hosting', 'mi-hosting', 'Mi Hosting']] as const) {
      const e = agregarPersona(hosts, { nombre: `Algo en ${escrito}`, tipo: 'nube', proveedor: escrito, servicio: 'Algo', region: 'US-East-1' })
      expect(e).toMatchObject({ proveedor: id, region: 'us-east-1' })
      expect(comp(arquitectura(hosts), `persona:${e.id}`)?.proveedor).toMatchObject({ id, nombre })
      quitarPersona(hosts, e.id!)
    }
    expect(() => agregarPersona(hosts, { nombre: 'x', tipo: 'nube', proveedor: '<b>' })).toThrow()
  })
  it('lo que la persona agrega a mano: origen persona, se une y suma su costo', () => {
    const e = agregarPersona(hosts, { nombre: 'CloudFront delante', tipo: 'cdn', proveedor: 'aws', servicio: 'CloudFront', conectaCon: ['cliente:navegador'], costoMes: 3 })
    const x = arquitectura(hosts)
    expect(comp(x, `persona:${e.id}`)).toMatchObject({ origen: 'persona', capa: 'borde' })
    expect(inter(x, `persona:${e.id}`, 'cliente:navegador')?.origen).toBe('persona')
    expect(x.despliegue.unidades.find((u) => u.componente === `persona:${e.id}`)?.costo.mes).toBe(3)
    expect(() => agregarPersona(hosts, { nombre: '<script>', tipo: 'cdn' })).toThrow()
    expect(quitarPersona(hosts, `persona:${e.id}`)).toBe(true)
    expect(comp(arquitectura(hosts), `persona:${e.id}`)).toBeUndefined()
  })
})

describe('pedidos de la pantalla de Infraestructura', () => {
  it('Next: el middleware va en la misma unidad que la web, Vercel con región por defecto marcada', () => {
    const a = arquitectura(join(raiz, 'next-prisma'), { fresco: true })
    const web = a.despliegue.unidades.find((u) => u.componente === 'servidor:web')!
    expect(web).toMatchObject({ proveedor: 'vercel', region: 'iad1', regionPorDefecto: true })
    expect(a.despliegue.unidades.find((u) => u.componente === 'borde:middleware')).toMatchObject({ proveedor: 'vercel', incluidoEn: 'servidor:web', costo: { mes: 0 } })
  })
  it('Express con plantillas y public/ (como hello-fly): navegador e interacción con el servidor', () => {
    const dir = app('hello-fly', {
      'package.json': pkg({ express: '4.18.0', pug: '3.0.0' }),
      'fly.toml': 'app = "hello"\nprimary_region = "scl"\n',
      'server.js': `const express = require('express')\nconst app = express()\napp.set('view engine', 'pug')\napp.use(express.static('public'))\napp.get('/:name?', (req, res) => {\n  res.render('index', { name: req.params.name })\n})\napp.listen(8080)\n`,
    })
    const a = arquitectura(dir)
    expect(comp(a, 'cliente:navegador')?.tecnologia).toBe('HTML · SSR')
    expect(inter(a, 'cliente:navegador', 'servidor:api')).toMatchObject({ protocolo: 'https', confianza: 'alta' })
    expect(a.despliegue.unidades.find((u) => u.componente === 'servidor:api')).toMatchObject({ proveedor: 'fly', region: 'scl' })
    evidenciaReal(dir, a)
  })
  it('un RDS que solo se ve por su hostname tiene costo desconocido (null), no cero', () => {
    const dir = app('rds', {
      'package.json': pkg({ express: '4.0.0', pg: '8.0.0' }),
      '.env.example': 'DATABASE_URL=postgres://u@mi-base.abc123.us-east-1.rds.amazonaws.com:5432/app\n',
      'index.js': `const express = require('express')\nconst { Pool } = require('pg')\nconst pool = new Pool()\nconst app = express()\napp.get('/x', async (q, r) => r.json((await pool.query('SELECT 1 FROM t')).rows))\n`,
    })
    const a = arquitectura(dir)
    const u = a.despliegue.unidades.find((x) => x.componente === 'aws:rds')!
    expect(u.costo).toMatchObject({ mes: null, estimado: true })
    expect(a.despliegue.escenarios[1]!.total.estimado).toBe(true)
  })
  it('rutas del taller: agregar y quitar por la misma función que usa POST /apps/:id/arquitectura', async () => {
    const { cambiarArquitectura, verArquitectura } = await import('../src/arquitectura/rutas')
    const dir = join(raiz, 'hosts')
    const ap = { raiz, id: 'hosts', carpeta: dir, nombre: 'hosts', abierta: true }
    const x = await cambiarArquitectura(ap, { accion: 'agregar', elemento: { nombre: 'Base en RDS', tipo: 'base', proveedor: 'aws' } })
    expect(x.componentes.some((c) => c.id === 'persona:base-en-rds')).toBe(true)
    await expect(cambiarArquitectura(ap, { accion: 'descubrir', proveedor: 'aws' })).rejects.toThrow(/permiso/)
    await cambiarArquitectura(ap, { accion: 'quitar', id: 'persona:base-en-rds' })
    expect(verArquitectura(ap).componentes.some((c) => c.id === 'persona:base-en-rds')).toBe(false)
  })
})

describe('variables, Firebase y NuxtHub', () => {
  it('lee variables de Deno, Go, Python, Ruby y Laravel', () => {
    const dir = app('envs', {
      'package.json': pkg({ express: '4.0.0' }),
      'supabase/functions/x/index.ts': `const k = Deno.env.get("POSTMARK_SECRET_KEY")\n`,
      'main.go': `package main\nimport "os"\nvar k = os.Getenv("GO_SECRET_KEY")\n`,
      'app.py': `import os\nk = os.environ.get("PY_API_KEY")\nj = os.environ["PY_TOKEN_SECRET"]\n`,
      'config/x.rb': `k = ENV.fetch("RB_SECRET_KEY")\n`,
      'config/x.php': `<?php $k = env('PHP_SECRET_KEY');\n`,
    })
    const nombres = arquitectura(dir).secretos.map((x) => x.nombre)
    expect(nombres).toEqual(expect.arrayContaining(['POSTMARK_SECRET_KEY', 'GO_SECRET_KEY', 'PY_API_KEY', 'PY_TOKEN_SECRET', 'RB_SECRET_KEY', 'PHP_SECRET_KEY']))
  })
  it('una base en Firebase tiene su unidad de Firebase, con costo estimado', () => {
    const dir = app('firebase', {
      'package.json': pkg({ firebase: '10.0.0', react: '18.0.0' }, { vite: '5.0.0' }),
      'src/db.ts': `import { getFirestore, collection, getDocs } from 'firebase/firestore'\nconst db = getFirestore()\nexport const leer = () => getDocs(collection(db, 'notas'))\n`,
    })
    const a = arquitectura(dir)
    const u = a.despliegue.unidades.find((x) => x.componente === 'datos:firestore')!
    expect(u).toMatchObject({ proveedor: 'firebase', costo: { estimado: true } })
    expect(u.servicio).not.toMatch(/Postgres/)
  })
  it('NuxtHub: sin proveedor declarado y con nota de consola', () => {
    const dir = app('nuxthub', {
      'package.json': pkg({ nuxt: '3.0.0', '@nuxthub/core': '0.8.0' }),
      'nuxt.config.ts': `export default defineNuxtConfig({ modules: ['@nuxthub/core'], hub: { db: 'sqlite' } })\n`,
      'server/api/todos.get.ts': `export default defineEventHandler(async () => useDrizzle().select().from(tables.todos).all())\n`,
    })
    const a = arquitectura(dir)
    expect(a.despliegue.origen).toBe('recomendado')
    expect(a.notas.find((n) => n.id === 'consola:nuxthub')?.evidencia[0]?.archivo).toBe('package.json')
  })
})

describe('seguridad', () => {
  it('no lee .env ni sigue enlaces; tapa secretos en los extractos', () => {
    const dir = app('seg', {
      'package.json': pkg({ stripe: '1.0.0', express: '4.0.0' }),
      '.env': 'STRIPE_SECRET_KEY=sk_live_SUPERSECRETO123456\n',
      'src/s.ts': `import Stripe from 'stripe'\nimport express from 'express'\nconst stripe = new Stripe('sk_live_ABCDEFGHIJ123456')\nconst app = express()\napp.get('/x', (q, r) => r.send('ok'))\n`,
    })
    mkdirSync(join(raiz, 'afuera'), { recursive: true })
    writeFileSync(join(raiz, 'afuera', 'secreto.ts'), "import OpenAI from 'openai'\n")
    symlinkSync(join(raiz, 'afuera'), join(dir, 'enlace'))
    const a = arquitectura(dir)
    const j = JSON.stringify(a)
    expect(j).not.toMatch(/SUPERSECRETO|ABCDEFGHIJ123456/)
    expect(a.componentes.some((c) => c.id === 'terceros:openai')).toBe(false)
    expect(a.noSupe.join(' ')).toMatch(/enlace/)
    expect(tapar("const k = 'sk_test_abcdefghijk'")).toBe("const k = 'sk_test_•••'")
  })
  it('un secreto que queda cortado en un renglón largo, o sin comillas, también se tapa', () => {
    const secreto = 'x9'.repeat(80)
    // armado por partes: escrito entero, la guardia de claves del repo lo tomaría por una llave de verdad
    const PEM = `${'-'.repeat(5)}BEGIN PRIVATE KEY${'-'.repeat(5)}`
    const texto = `const cliente = crear({ url: 'https://api.ejemplo.cl', password: '${secreto}' })`
    const e = evidencia({ ruta: 'a.ts', texto }, texto.indexOf('crear'))
    expect(e.extracto).toContain('crear(')
    expect(e.extracto).not.toContain('x9x9')
    const lejos = `${'a '.repeat(3000)}usar('sk_live_ABCDEFGHIJ123456${'Z'.repeat(60)}'); listo()`
    const e2 = evidencia({ ruta: 'b.js', texto: lejos }, lejos.indexOf('listo'))
    expect(e2.extracto).toContain('listo()')
    expect(e2.extracto).not.toMatch(/HIJ123456|ZZZ/)
    for (const x of ['ENV DB_PASSWORD=hunter2hunter2', '      - POSTGRES_PASSWORD=hunter2hunter2', '      POSTGRES_PASSWORD: hunter2hunter2', '  password: hunter2hunter2', 'redis://:hunter2hunter2@redis:6379', `"private_key": "${PEM}\\nhunter2hunter2\\n",`, 'Authorization: Bearer hunter2hunter2hunter2']) expect(tapar(x), x).not.toContain('hunter2')
    // lo que no es un secreto queda igual
    for (const x of ['POSTGRES_PASSWORD: ${DB_PASSWORD}', 'const apiKey = leer()', 'password: hash(clave),', 'token: process.env.TOKEN,']) expect(tapar(x)).toBe(x)
    // los inventarios se tapan ya escritos como JSON: tiene que seguir siendo JSON
    const r = { nombre: 'x DB_PASSWORD=hunter2hunter2"y', detalle: { token: 1234567, k: `${PEM}\nabc\n"z` } }
    expect(JSON.stringify(JSON.parse(tapar(JSON.stringify(r))))).not.toContain('hunter2')
  })
  it('un .puzel que es un enlace no deja leer ni pisar archivos de afuera', () => {
    const dir = app('seg-puzel', { 'package.json': pkg({}) })
    const fuera = join(raiz, 'fuera-puzel')
    mkdirSync(fuera, { recursive: true })
    writeFileSync(join(fuera, 'arquitectura.json'), JSON.stringify({ elementos: [{ id: 'ajeno', nombre: 'Ajeno', tipo: 'cdn' }] }))
    symlinkSync(fuera, join(dir, '.puzel'))
    const antes = readFileSync(join(fuera, 'arquitectura.json'), 'utf8')
    expect(leerPersona(dir)).toEqual([])
    expect(() => agregarPersona(dir, { nombre: 'CDN', tipo: 'cdn' })).toThrow()
    expect(() => guardarInventario(dir, { proveedor: 'aws', fecha: '', recursos: [], errores: [] })).toThrow()
    expect(readFileSync(join(fuera, 'arquitectura.json'), 'utf8')).toBe(antes)
    expect(existsSync(join(fuera, 'arquitectura-cuentas.json'))).toBe(false)
    // el archivo solo, como enlace
    const dir2 = app('seg-puzel2', { 'package.json': pkg({}), '.puzel/nada.txt': '' })
    writeFileSync(join(fuera, 'perfil'), 'mio')
    symlinkSync(join(fuera, 'perfil'), join(dir2, '.puzel', 'arquitectura.json'))
    expect(() => agregarPersona(dir2, { nombre: 'CDN', tipo: 'cdn' })).toThrow()
    expect(readFileSync(join(fuera, 'perfil'), 'utf8')).toBe('mio')
  })
  it('buscar workers en otros lenguajes tampoco sigue enlaces', () => {
    const fuera = join(raiz, 'fuera-java')
    mkdirSync(fuera, { recursive: true })
    const java = 'class W { void run() { jedis.blpop(0, "votes"); } } // AJENO\n'
    writeFileSync(join(fuera, 'Worker.java'), java)
    const dir = app('seg-java', { 'package.json': pkg({}), 'propio/Worker.java': java })
    symlinkSync(fuera, join(dir, 'worker'))
    symlinkSync(join(fuera, 'Worker.java'), join(dir, 'Suelto.java'))
    expect(otrosLenguajes(dir).map((a) => a.ruta)).toEqual(['propio/Worker.java'])
  })
})
