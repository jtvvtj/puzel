/**
 * Flujos del motor de arquitectura, nivel entrevista: pagos (checkout → proveedor → retorno/webhook → base), trabajo
 * asíncrono (cola → worker, outbox → SQS, lista de Redis → worker en otro lenguaje, cron de Worker, evento de SES →
 * Lambda) y acciones legibles con archivo:línea real. Fixtures del corpus + apps mínimas armadas aquí.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { arquitectura } from '../../src/arquitectura/index'
import type { Arquitectura, Flujo } from '../../src/arquitectura/tipos'

const FIX = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')
const arq = (dir: string) => arquitectura(dir, { id: 'x', fresco: true })
const de = (a: Arquitectura, tipo: Flujo['tipo']) => a.flujos.filter((f) => f.tipo === tipo)
const toca = (f: Flujo) => new Set(f.pasos.flatMap((p) => [p.de, p.a]))

const tmp: string[] = []
function app(archivos: Record<string, string>): string {
  const d = mkdtempSync(join(tmpdir(), 'puzel-flujos-'))
  tmp.push(d)
  for (const [r, t] of Object.entries(archivos)) {
    mkdirSync(dirname(join(d, r)), { recursive: true })
    writeFileSync(join(d, r), t)
  }
  return d
}
afterAll(() => { for (const d of tmp) rmSync(d, { recursive: true, force: true }) })

describe('flujos: pagos', () => {
  it('Stripe: la ruta que crea el checkout es «pagar» aunque sea GET, con frase + término técnico y línea real', () => {
    const d = app({
      'package.json': JSON.stringify({ dependencies: { next: '15.0.0', stripe: '17.0.0', '@prisma/client': '5.0.0' } }),
      'prisma/schema.prisma': 'datasource db {\n  provider = "postgresql"\n  url = env("DATABASE_URL")\n}\nmodel User {\n  id String @id\n}\n',
      'lib/stripe.ts': "import Stripe from 'stripe'\nexport const stripe = new Stripe(process.env.STRIPE_API_KEY!)\n",
      'lib/db.ts': "import { PrismaClient } from '@prisma/client'\nexport const db = new PrismaClient()\n",
      'app/api/billing/route.ts': "import { stripe } from '@/lib/stripe'\nimport { db } from '@/lib/db'\nexport async function GET() {\n  const user = await db.user.findUnique({ where: { id: '1' } })\n  const s = await stripe.checkout.sessions.create({ mode: 'subscription', success_url: 'https://x.dev/dashboard' })\n  return Response.json({ url: s.url })\n}\n",
      'tsconfig.json': JSON.stringify({ compilerOptions: { paths: { '@/*': ['./*'] } } }),
    })
    const [f] = de(arq(d), 'pagar')
    expect(f, 'flujo pagar').toBeTruthy()
    const paso = f!.pasos.find((p) => p.a === 'terceros:stripe')!
    expect(paso.accion).toBe('crea la sesión de pago (stripe.checkout.sessions.create)')
    expect(paso.evidencia).toMatchObject({ archivo: 'app/api/billing/route.ts', linea: 5 })
    expect(f!.pasos.some((p) => p.a.startsWith('datos:') && /^lee user \(db\.user\.findUnique\)$/.test(p.accion))).toBe(true)
  })

  it('plantilla de Puzel: cobro con Mercado Pago (preferencia + revisión cada minuto) y aviso firmado que sigue en el worker', () => {
    const a = arq(join(FIX, 'puzel-plantilla'))
    const [p] = de(a, 'pagar')
    expect(p?.disparador).toBe('conectar PAGO_URL /cobros')
    expect(p!.pasos[0]).toMatchObject({ de: 'servidor:api', a: 'terceros:mercadopago', accion: 'crea la preferencia de pago (POST /checkout/preferences)', evidencia: { archivo: 'servidor/base/mercadopago.ts', linea: 46 } })
    const [w] = de(a, 'webhook')
    expect(w!.pasos.map((x) => `${x.de}->${x.a}`)).toEqual(expect.arrayContaining(['terceros:mercadopago->servidor:api', 'servidor:api->datos:cola', 'datos:cola->servidor:worker', 'servidor:worker->terceros:mercadopago']))
    expect(w!.pasos.find((x) => x.de === 'servidor:api' && x.a === 'servidor:api')?.accion).toMatch(/^verifica la firma del aviso/)
  })
})

describe('flujos: trabajo asíncrono', () => {
  it('BullMQ: la ruta encola y el flujo sigue en el Worker que consume la misma cola', () => {
    const d = app({
      'package.json': JSON.stringify({ dependencies: { express: '4.0.0', bullmq: '5.0.0', ioredis: '5.0.0', resend: '4.0.0' } }),
      '.env.example': 'REDIS_URL=\nRESEND_API_KEY=\n',
      'src/cola.ts': "import { Queue } from 'bullmq'\nexport const correos = new Queue('correos', { connection: { url: process.env.REDIS_URL } })\n",
      'src/worker.ts': "import { Worker } from 'bullmq'\nimport { Resend } from 'resend'\nconst resend = new Resend(process.env.RESEND_API_KEY)\nnew Worker('correos', async (job) => {\n  await resend.emails.send({ to: job.data.email, subject: 'Hola' })\n})\n",
      'src/server.ts': "import express from 'express'\nimport { correos } from './cola'\nconst app = express()\napp.post('/api/registro', async (req, res) => {\n  await correos.add('bienvenida', { email: req.body.email })\n  res.json({ ok: true })\n})\napp.listen(3000)\n",
    })
    const a = arq(d)
    const f = a.flujos.find((x) => x.pasos.some((p) => p.protocolo === 'cola'))
    expect(f, JSON.stringify(a.flujos.map((x) => x.nombre))).toBeTruthy()
    const i = f!.pasos.findIndex((p) => p.accion.startsWith('el worker toma el trabajo de la cola'))
    expect(i).toBeGreaterThan(0)
    expect(f!.pasos[i]!.evidencia).toMatchObject({ archivo: 'src/worker.ts', linea: 4 })
    expect(f!.pasos.slice(i + 1).some((p) => p.a === 'terceros:resend' && p.accion.startsWith('manda un correo'))).toBe(true)
  })

  it('voting-app: votar → RPUSH en Redis → el worker .NET hace LPOP y escribe en Postgres', () => {
    const [f] = de(arq(join(FIX, 'voting-app')), 'guardar')
    expect(f!.pasos.map((p) => p.accion)).toEqual(expect.arrayContaining(['deja el trabajo en la cola (RPUSH votes)', 'el worker toma el trabajo de la cola (LPOP votes)']))
    expect(f!.pasos.some((p) => p.evidencia.archivo === 'worker/Program.cs' && p.a.startsWith('datos:postgres'))).toBe(true)
  })

  it('nestjs-cqrs-sqs: el comando guarda en la outbox, el poller publica en SQS y el consumidor manda el correo por SES', () => {
    const a = arq(join(FIX, 'nestjs-cqrs-sqs'))
    const g = de(a, 'guardar').find((x) => x.pasos.some((p) => /bandeja de salida/.test(p.accion)))
    expect(g, 'outbox').toBeTruthy()
    expect([...toca(g!)]).toEqual(expect.arrayContaining(['servidor:api', 'aws:sqs']))
    const t = de(a, 'tarea').find((x) => toca(x).has('aws:ses'))
    expect(t?.pasos[0]?.accion).toMatch(/^recibe el mensaje de la cola \(SQS ReceiveMessage/)
  })

  it('UptimeFlare: el cron del Worker (scheduled) lee y guarda en D1', () => {
    const t = de(arq(join(FIX, 'uptimeflare')), 'tarea').find((x) => x.disparador.startsWith('cron'))
    expect(t, 'cron').toBeTruthy()
    expect(t!.pasos.some((p) => p.a === 'datos:d1')).toBe(true)
  })

  it('aws-mailbox: SES invoca la Lambda de recepción (permiso en Terraform) y la API manda correos por SES v2', () => {
    const a = arq(join(FIX, 'aws-mailbox'))
    const [w] = de(a, 'webhook')
    expect(w!.pasos[0]).toMatchObject({ de: 'aws:ses', protocolo: 'webhook', evidencia: { archivo: 'main.tf' } })
    expect(de(a, 'guardar').some((f) => f.pasos.some((p) => p.a === 'aws:ses' && p.evidencia.archivo === 'internal/email/send.go'))).toBe(true)
  })
})

describe('flujos: legibles y deterministas', () => {
  const casos = ['taxonomy', 'cmsaas-starter', 'puzel-plantilla', 'nestjs-cqrs-sqs', 'ts-backend-toolkit', 'consola-aws-sdk']
  it('ninguna acción es SQL crudo ni un método suelto («SELECT * FROM», «.auth.getUser»)', () => {
    for (const c of casos) for (const f of arq(join(FIX, c)).flujos) for (const p of f.pasos) {
      expect(p.accion, `${c}: ${p.accion}`).not.toMatch(/^\s*(SELECT|INSERT|UPDATE|DELETE)\b|^\.|^\w+(\.\w+)+$/i)
      expect(p.accion, `${c}: ${p.accion}`).toMatch(/^[a-záéíóúñ]/)
      expect(p.evidencia.linea, `${c}: ${p.accion}`).toBeGreaterThan(0)
    }
  })
  // con otras pruebas corriendo a la vez pasa los 5 segundos de siempre
  it('mismo resultado en dos corridas', () => {
    for (const c of casos) expect(JSON.stringify(arq(join(FIX, c)).flujos)).toBe(JSON.stringify(arq(join(FIX, c)).flujos))
  }, 30_000)
})
