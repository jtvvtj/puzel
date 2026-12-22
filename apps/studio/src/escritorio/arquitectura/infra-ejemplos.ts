/**
 * Tres modelos de ejemplo con la forma del contrato (docs/arquitectura/contrato.md), para las pruebas y para ver la
 * pantalla mientras el motor no entrega la ruta `/apps/:id/arquitectura`. NO se muestran como datos reales: la pantalla
 * los marca como ejemplo.
 *   - tienda: Vite + Express + SQLite, sin nada declarado para publicar → plan recomendado por Puzel.
 *   - reservas: Next.js en Vercel (vercel.json + GitHub Actions) + Supabase + Stripe con webhook + Sentry.
 *   - fotos: Express en Fly (fly.toml, Santiago) + worker con cola SQS + S3 + RDS por hostname; señales de AWS sin
 *     detalle (puede haber cosas configuradas a mano) y un CloudFront que la persona agregó a mano.
 */
import type { Arquitectura, Componente, Costo, Evidencia, Interaccion, Origen, Unidad } from './infra-tipos'

const ev = (archivo: string, linea: number, extracto: string): Evidencia => ({ archivo, linea, extracto })
const comp = (x: Partial<Componente> & Pick<Componente, 'id' | 'capa' | 'tipo' | 'nombre'>): Componente => ({ estado: 'funciona', evidencia: [], confianza: 'alta', origen: 'codigo', origenes: [x.origen ?? 'codigo'], ...x })
const int = (de: string, a: string, protocolo: Interaccion['protocolo'], x: Partial<Interaccion> = {}): Interaccion => ({ id: `${de}->${a}:${protocolo}`, de, a, protocolo, modo: 'sincrona', acceso: 'ambas', estado: 'funciona', evidencia: [], confianza: 'alta', origen: 'codigo', origenes: ['codigo'], ...x })
const costo = (mes: number, nota?: string, estimado = false, fuente?: string): Costo => ({ mes, estimado, nota, fuente })
const uni = (componente: string, proveedor: string, servicio: string, region: string | undefined, plan: string, c: Costo, origen: Origen = 'recomendado', evidencia: Evidencia[] = []): Unidad => ({ componente, proveedor, servicio, region, plan, costo: c, origen, evidencia })
const fuentesBase = () => [] as Arquitectura['fuentes']

export const EJEMPLO_TIENDA: Arquitectura = {
  version: 1,
  app: { id: 'tienda', nombre: 'Tienda de barrio', abierta: false },
  huella: 'a1b2c3', generado: '2026-12-22T12:00:00.000Z',
  stack: { lenguajes: ['TypeScript'], frameworks: [{ nombre: 'Vite + React', forma: 'SPA', evidencia: [ev('package.json', 12, '"vite": "^6.0.0"')] }, { nombre: 'Express', forma: 'API', evidencia: [ev('server/index.ts', 3, "import express from 'express'")] }], monorepo: false },
  componentes: [
    comp({ id: 'cliente:navegador', capa: 'cliente', tipo: 'navegador', nombre: 'Página web', tecnologia: 'Vite + React · SPA', evidencia: [ev('src/main.tsx', 1, "import { createRoot } from 'react-dom/client'")], detalle: { puertos: [5173] } }),
    comp({ id: 'servidor:api', capa: 'servidor', tipo: 'api', nombre: 'Servidor', tecnologia: 'Express 5 · Node 22', evidencia: [ev('server/index.ts', 3, "import express from 'express'"), ev('server/index.ts', 41, 'app.listen(3000)')], detalle: { puertos: [3000], rutas: [{ metodo: 'GET', ruta: '/api/productos', recurso: 'productos', archivo: 'server/rutas/productos.ts', linea: 8 }, { metodo: 'POST', ruta: '/api/pedidos', recurso: 'pedidos', archivo: 'server/rutas/pedidos.ts', linea: 14 }] }, secretos: ['DATABASE_PATH', 'RESEND_API_KEY'] }),
    comp({ id: 'datos:sqlite', capa: 'datos', tipo: 'base', nombre: 'Base de datos', tecnologia: 'SQLite · better-sqlite3', evidencia: [ev('server/db.ts', 2, "import Database from 'better-sqlite3'"), ev('server/db.ts', 5, "new Database(process.env.DATABASE_PATH ?? 'tienda.db')")], detalle: { tablas: [{ nombre: 'productos', campos: ['id', 'nombre', 'precio', 'stock'], relaciones: [], indices: [], evidencia: ev('server/schema.sql', 1, 'CREATE TABLE productos (') }, { nombre: 'pedidos', campos: ['id', 'producto_id', 'correo', 'creado'], relaciones: [{ a: 'productos', tipo: 'n-1', campo: 'producto_id' }], indices: [], evidencia: ev('server/schema.sql', 9, 'CREATE TABLE pedidos (') }] } }),
    comp({ id: 'terceros:resend', capa: 'terceros', tipo: 'correo', nombre: 'Correos', estado: 'falta', proveedor: { id: 'resend', nombre: 'Resend', conexion: 'correo-resend', logo: { claro: 'resend.svg', oscuro: 'resend-oscuro.svg' } }, evidencia: [ev('server/correo.ts', 1, "import { Resend } from 'resend'"), ev('server/correo.ts', 4, 'new Resend(process.env.RESEND_API_KEY)')], confianza: 'alta', secretos: ['RESEND_API_KEY'] }),
  ],
  interacciones: [
    int('cliente:navegador', 'servidor:api', 'rest', { nota: 'GET /api/productos · POST /api/pedidos', evidencia: [ev('src/api.ts', 6, "fetch('/api/productos')")] }),
    int('servidor:api', 'datos:sqlite', 'sql', { nota: 'SELECT productos · INSERT pedidos', evidencia: [ev('server/rutas/pedidos.ts', 22, "db.prepare('INSERT INTO pedidos …')")] }),
    int('servidor:api', 'terceros:resend', 'sdk', { modo: 'asincrona', acceso: 'escritura', estado: 'falta', nota: 'emails.send() al crear un pedido', evidencia: [ev('server/correo.ts', 9, 'await resend.emails.send({')] }),
  ],
  flujos: [],
  limites: [],
  secretos: [],
  notas: [
    { id: 'n1', tipo: 'falla-unica', nivel: 'aviso', titulo: 'SQLite es un archivo en un solo servidor', detalle: 'No se puede tener dos copias del servidor escribiendo el mismo archivo. Al publicar, se recomienda pasar a Postgres (Neon) o usar un disco persistente.', componentes: ['datos:sqlite', 'servidor:api'], evidencia: [ev('server/db.ts', 5, "new Database(process.env.DATABASE_PATH ?? 'tienda.db')")], origen: 'codigo' },
    { id: 'n2', tipo: 'indice', nivel: 'info', titulo: 'pedidos.producto_id sin índice', detalle: 'Con 10× pedidos, listar los de un producto recorre la tabla entera. Un índice en producto_id lo evita.', componentes: ['datos:sqlite'], evidencia: [ev('server/schema.sql', 11, 'producto_id INTEGER REFERENCES productos(id)')], origen: 'codigo' },
  ],
  despliegue: {
    origen: 'recomendado',
    declarado: [],
    receta: { id: 'vercel-railway-neon', nombre: 'Página en Vercel + servidor en Railway + Postgres en Neon' },
    unidades: [
      uni('cliente:navegador', 'vercel', 'Sitio estático', 'global', 'Hobby · sitio estático', costo(0, 'plan gratis', false, 'https://vercel.com/pricing')),
      uni('servidor:api', 'railway', 'Servicio Node', 'us-west2', 'Hobby · 1 servicio', costo(5, 'mínimo del plan', false, 'https://railway.com/pricing')),
      uni('datos:sqlite', 'neon', 'Postgres', 'aws-us-east-1', 'Free · 0,5 GB', costo(0, 'plan gratis', false, 'https://neon.com/pricing')),
      uni('terceros:resend', 'resend', 'API de correos', undefined, 'Free · 3.000 correos al mes', costo(0, 'falta conectar', false, 'https://resend.com/pricing')),
    ],
    escenarios: [
      { id: 'ahora', nombre: 'Ahora', personas: null, total: costo(0), unidades: [{ componente: 'cliente:navegador', costo: costo(0), plan: 'localhost:5173' }, { componente: 'servidor:api', costo: costo(0), plan: 'localhost:3000' }, { componente: 'datos:sqlite', costo: costo(0), plan: 'archivo tienda.db' }], supuestos: [] },
      { id: 'publicar', nombre: 'Al publicarla', personas: null, total: costo(5, undefined, true), unidades: [{ componente: 'cliente:navegador', costo: costo(0, 'plan gratis') }, { componente: 'servidor:api', costo: costo(5, 'mínimo del plan') }, { componente: 'datos:sqlite', costo: costo(0, 'plan gratis') }, { componente: 'terceros:resend', costo: costo(0, 'plan gratis') }], supuestos: ['Poco tráfico: menos de 1.000 visitas al mes.'] },
      { id: 'crecer', nombre: 'Con 5.000 personas', personas: 5000, total: costo(20, 'hasta 45', true), unidades: [{ componente: 'cliente:navegador', costo: costo(0, 'sigue gratis') }, { componente: 'servidor:api', costo: costo(10, 'uso sobre lo incluido', true) }, { componente: 'datos:sqlite', costo: costo(19, 'Launch por uso', true) }, { componente: 'terceros:resend', costo: costo(0, 'bajo 3.000 correos', true) }], supuestos: ['5.000 personas al mes, 10 páginas cada una (~50 mil visitas).', 'Precios públicos de data/infra/precios.yml, escala «medio» (revisados 2026-12-15).'] },
    ],
  },
  fuentes: fuentesBase(),
  noSupe: [],
  cortado: false,
}

export const EJEMPLO_RESERVAS: Arquitectura = {
  version: 1,
  app: { id: 'reservas', nombre: 'Reservas de cabañas', abierta: true },
  huella: 'd4e5f6', generado: '2026-12-22T12:00:00.000Z',
  stack: { lenguajes: ['TypeScript'], frameworks: [{ nombre: 'Next.js 15', forma: 'app router · SSR', evidencia: [ev('package.json', 15, '"next": "15.1.0"')] }], monorepo: false },
  componentes: [
    comp({ id: 'cliente:navegador', capa: 'cliente', tipo: 'navegador', nombre: 'Navegador', tecnologia: 'React 19 (componentes de cliente)', evidencia: [ev('app/reservar/Formulario.tsx', 1, "'use client'")] }),
    comp({ id: 'borde:middleware', capa: 'borde', tipo: 'middleware', nombre: 'Middleware', tecnologia: 'Next.js middleware · sesión de Supabase', origen: 'codigo', evidencia: [ev('middleware.ts', 4, 'export async function middleware(req: NextRequest)')] }),
    comp({ id: 'servidor:web', capa: 'servidor', tipo: 'web', nombre: 'Páginas y API', tecnologia: 'Next.js 15 · SSR + route handlers', origen: 'config', origenes: ['codigo', 'config'], evidencia: [ev('app/layout.tsx', 1, "import './globals.css'"), ev('vercel.json', 3, '"regions": ["iad1"]')], detalle: { region: 'iad1', rutas: [{ metodo: 'PAGE', ruta: '/cabanas/[id]', recurso: 'cabanas', archivo: 'app/cabanas/[id]/page.tsx', linea: 9 }, { metodo: 'POST', ruta: '/api/checkout', recurso: 'checkout', archivo: 'app/api/checkout/route.ts', linea: 7, protegida: true }, { metodo: 'POST', ruta: '/api/webhooks/stripe', recurso: 'webhooks', archivo: 'app/api/webhooks/stripe/route.ts', linea: 11 }] }, secretos: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'SUPABASE_SERVICE_ROLE_KEY'] }),
    comp({ id: 'servidor:cron', capa: 'servidor', tipo: 'cron', nombre: 'Recordatorios', tecnologia: 'Vercel Cron · 0 9 * * *', origen: 'config', origenes: ['config'], evidencia: [ev('vercel.json', 6, '{ "path": "/api/cron/recordatorios", "schedule": "0 9 * * *" }')], detalle: { region: 'iad1', tareas: [{ nombre: 'recordatorios', cada: '0 9 * * *' }] } }),
    comp({ id: 'datos:postgres', capa: 'datos', tipo: 'base', nombre: 'Base de datos', tecnologia: 'Supabase Postgres', proveedor: { id: 'supabase', nombre: 'Supabase', logo: { claro: 'supabase.svg', oscuro: 'supabase.svg' } }, evidencia: [ev('lib/supabase.ts', 3, 'createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, …)'), ev('.env.example', 2, 'NEXT_PUBLIC_SUPABASE_URL=https://xyz.supabase.co')], detalle: { region: 'us-east-1' } }),
    comp({ id: 'terceros:stripe', capa: 'terceros', tipo: 'pagos', nombre: 'Pagos', estado: 'prueba', proveedor: { id: 'stripe', nombre: 'Stripe', conexion: 'stripe', logo: { claro: 'stripe.svg', oscuro: 'stripe-oscuro.svg' } }, evidencia: [ev('lib/stripe.ts', 1, "import Stripe from 'stripe'")] }),
    comp({ id: 'obs:sentry', capa: 'observabilidad', tipo: 'errores', nombre: 'Errores', proveedor: { id: 'sentry', nombre: 'Sentry', logo: { claro: 'sentry.svg', oscuro: 'sentry-oscuro.svg' } }, evidencia: [ev('sentry.server.config.ts', 1, "import * as Sentry from '@sentry/nextjs'")] }),
  ],
  interacciones: [
    int('cliente:navegador', 'borde:middleware', 'https', { nota: 'cada página pasa por el middleware' }),
    int('borde:middleware', 'servidor:web', 'rsc', { nota: 'páginas SSR y RSC' }),
    int('cliente:navegador', 'datos:postgres', 'sdk', { nota: 'lecturas con la clave pública (RLS)', acceso: 'lectura', evidencia: [ev('app/reservar/Formulario.tsx', 18, "supabase.from('cabanas').select()")] }),
    int('servidor:web', 'datos:postgres', 'sql', { nota: 'INSERT reservas con service role', evidencia: [ev('app/api/webhooks/stripe/route.ts', 30, "supabase.from('reservas').insert(…)")] }),
    int('servidor:web', 'terceros:stripe', 'sdk', { nota: 'POST /v1/checkout/sessions', estado: 'prueba' }),
    int('terceros:stripe', 'servidor:web', 'webhook', { modo: 'asincrona', acceso: 'escritura', nota: 'checkout.session.completed', estado: 'prueba', evidencia: [ev('app/api/webhooks/stripe/route.ts', 14, 'stripe.webhooks.constructEvent(body, sig, secret)')] }),
    int('servidor:cron', 'datos:postgres', 'sql', { acceso: 'lectura', nota: 'reservas de mañana' }),
    int('servidor:web', 'obs:sentry', 'sdk', { modo: 'asincrona', acceso: 'escritura' }),
  ],
  flujos: [],
  limites: [],
  secretos: [],
  notas: [
    { id: 'n1', tipo: 'idempotencia', nivel: 'riesgo', titulo: 'El webhook de Stripe no evita duplicados', detalle: 'Stripe reintenta los webhooks; sin guardar event.id, una reserva puede quedar dos veces. Guardar el id del evento con UNIQUE.', componentes: ['servidor:web', 'terceros:stripe'], evidencia: [ev('app/api/webhooks/stripe/route.ts', 30, "supabase.from('reservas').insert(…)")], origen: 'codigo' },
    { id: 'n2', tipo: 'escala', nivel: 'info', titulo: 'Supabase gratis se pausa tras 1 semana sin uso', detalle: 'Con tráfico real conviene Pro (US$25): el plan gratis también limita el egreso a 5 GB.', componentes: ['datos:postgres'], evidencia: [], origen: 'recomendado' },
  ],
  despliegue: {
    origen: 'config',
    declarado: [
      { tipo: 'vercel', archivo: 'vercel.json', resumen: 'Región iad1 y un cron diario', evidencia: [ev('vercel.json', 3, '"regions": ["iad1"]')] },
      { tipo: 'github-actions', archivo: '.github/workflows/ci.yml', resumen: 'Pruebas y despliegue al subir a main', evidencia: [ev('.github/workflows/ci.yml', 3, 'on: { push: { branches: [main] } }')] },
    ],
    unidades: [
      uni('borde:middleware', 'vercel', 'Edge Middleware', 'global', 'Pro · incluido', costo(0, 'incluido en Pro'), 'config', [ev('middleware.ts', 4, 'export async function middleware')]),
      uni('servidor:web', 'vercel', 'Vercel Functions', 'iad1', 'Pro · 1 asiento', costo(20, 'Hobby no permite uso comercial', false, 'https://vercel.com/docs/plans/pro-plan'), 'config', [ev('vercel.json', 3, '"regions": ["iad1"]')]),
      uni('servidor:cron', 'vercel', 'Vercel Cron', 'iad1', 'incluido', costo(0, 'incluido en el plan'), 'config', [ev('vercel.json', 6, '"schedule": "0 9 * * *"')]),
      uni('datos:postgres', 'supabase', 'Postgres', 'us-east-1', 'Free · 500 MB', costo(0, 'plan gratis', false, 'https://supabase.com/pricing'), 'codigo', [ev('.env.example', 2, 'NEXT_PUBLIC_SUPABASE_URL=https://xyz.supabase.co')]),
      uni('terceros:stripe', 'stripe', 'Pagos', undefined, 'por venta', costo(0, '2,9 % + 30¢ por venta', false, 'https://stripe.com/pricing'), 'codigo'),
      uni('obs:sentry', 'sentry', 'Errores', undefined, 'Developer · 5 mil errores', costo(0, 'plan gratis'), 'codigo'),
    ],
    escenarios: [
      { id: 'ahora', nombre: 'Ahora', personas: null, total: costo(0), unidades: [{ componente: 'servidor:web', costo: costo(0), plan: 'localhost:3000' }, { componente: 'datos:postgres', costo: costo(0), plan: 'xyz.supabase.co (gratis)' }], supuestos: [] },
      { id: 'publicar', nombre: 'Al publicarla', personas: null, total: costo(20), unidades: [{ componente: 'servidor:web', costo: costo(20) }, { componente: 'datos:postgres', costo: costo(0) }], supuestos: ['Uso comercial: Vercel pide el plan Pro.'] },
      { id: 'crecer', nombre: 'Con 2.000 personas', personas: 2000, total: costo(45, 'hasta 60', true), unidades: [{ componente: 'servidor:web', costo: costo(20, 'uso incluido', true) }, { componente: 'datos:postgres', costo: costo(25, 'Pro: sin pausa y 250 GB de egreso') }], supuestos: ['2.000 personas al mes con 3 reservas en promedio.', 'Precios públicos de data/infra/precios.yml (2026-12-15).'] },
    ],
  },
  fuentes: [{ proveedor: 'vercel', nombre: 'Vercel', estado: 'leida', fecha: '2026-12-22T10:30:00.000Z', recursos: 3, señales: [ev('vercel.json', 1, '{')] }, { proveedor: 'supabase', nombre: 'Supabase', estado: 'conectada', señales: [ev('.env.example', 2, 'NEXT_PUBLIC_SUPABASE_URL=https://xyz.supabase.co')] }],
  noSupe: [],
  cortado: false,
}

export const EJEMPLO_FOTOS: Arquitectura = {
  version: 1,
  app: { id: 'fotos', nombre: 'Álbum de fotos', abierta: true },
  huella: '0a9b8c', generado: '2026-12-22T12:00:00.000Z',
  stack: { lenguajes: ['TypeScript'], frameworks: [{ nombre: 'Express', forma: 'API + páginas', evidencia: [ev('src/server.ts', 2, "import express from 'express'")] }], monorepo: false },
  componentes: [
    comp({ id: 'cliente:navegador', capa: 'cliente', tipo: 'navegador', nombre: 'Navegador', tecnologia: 'HTML servido por Express', evidencia: [ev('src/server.ts', 20, "app.use(express.static('public'))")] }),
    comp({ id: 'cliente:movil', capa: 'cliente', tipo: 'movil', nombre: 'App del celular', tecnologia: 'Expo', evidencia: [ev('movil/app.json', 2, '"expo": {')] }),
    comp({ id: 'compose:api', capa: 'servidor', tipo: 'api', nombre: 'Servidor', tecnologia: 'Express · Docker', origen: 'config', origenes: ['codigo', 'config'], evidencia: [ev('Dockerfile', 1, 'FROM node:22-alpine'), ev('fly.toml', 4, 'primary_region = "scl"')], detalle: { puertos: [8080], imagen: 'node:22-alpine', region: 'scl' }, secretos: ['DATABASE_URL', 'FOTOS_BUCKET', 'COLA_URL', 'AWS_REGION'] }),
    comp({ id: 'servidor:worker:miniaturas', capa: 'servidor', tipo: 'worker', nombre: 'Miniaturas', tecnologia: 'proceso aparte · sharp', origen: 'config', origenes: ['config'], evidencia: [ev('fly.toml', 18, 'worker = "node dist/worker.js"')], detalle: { region: 'scl' } }),
    comp({ id: 'aws:rds', capa: 'datos', tipo: 'base', nombre: 'Base de datos', tecnologia: 'Postgres en Amazon RDS (por el hostname)', confianza: 'media', proveedor: { id: 'aws', nombre: 'Amazon RDS', servicio: 'Amazon RDS', logo: null }, evidencia: [ev('.env.example', 1, 'DATABASE_URL=postgres://…@fotos.abc123.sa-east-1.rds.amazonaws.com/fotos')], origen: 'config', origenes: ['config'], detalle: { region: 'sa-east-1' } }),
    comp({ id: 'aws:s3:fotos', capa: 'datos', tipo: 'archivos', nombre: 'Fotos', tecnologia: 'Amazon S3', proveedor: { id: 'aws', nombre: 'Amazon S3', servicio: 'Amazon S3', logo: null }, evidencia: [ev('src/fotos.ts', 1, "import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'"), ev('src/fotos.ts', 12, 'Bucket: process.env.FOTOS_BUCKET')], detalle: { region: 'sa-east-1', recursos: ['FOTOS_BUCKET'] } }),
    comp({ id: 'aws:sqs', capa: 'datos', tipo: 'cola', nombre: 'Cola de miniaturas', tecnologia: 'Amazon SQS', proveedor: { id: 'aws', nombre: 'Amazon SQS', servicio: 'Amazon SQS', logo: null }, evidencia: [ev('src/cola.ts', 1, "import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs'")], detalle: { region: 'sa-east-1' } }),
    comp({ id: 'persona:cloudfront', capa: 'borde', tipo: 'cdn', nombre: 'CDN de fotos', tecnologia: 'Amazon CloudFront', origen: 'persona', origenes: ['persona'], confianza: 'media', proveedor: { id: 'aws', nombre: 'Amazon CloudFront', servicio: 'Amazon CloudFront', logo: null }, evidencia: [] }),
  ],
  interacciones: [
    int('cliente:navegador', 'compose:api', 'https', { nota: 'páginas y POST /fotos' }),
    int('cliente:movil', 'compose:api', 'rest', { nota: 'POST /api/fotos' }),
    int('cliente:navegador', 'persona:cloudfront', 'https', { nota: 'ver fotos', acceso: 'lectura', origen: 'persona', origenes: ['persona'] }),
    int('persona:cloudfront', 'aws:s3:fotos', 'https', { acceso: 'lectura', origen: 'persona', origenes: ['persona'] }),
    int('compose:api', 'aws:rds', 'sql'),
    int('compose:api', 'aws:s3:fotos', 'sdk', { acceso: 'escritura', nota: 'PutObjectCommand' }),
    int('compose:api', 'aws:sqs', 'cola', { modo: 'asincrona', acceso: 'escritura', nota: 'SendMessageCommand' }),
    int('aws:sqs', 'servidor:worker:miniaturas', 'cola', { modo: 'asincrona', acceso: 'lectura', nota: 'ReceiveMessageCommand' }),
    int('servidor:worker:miniaturas', 'aws:s3:fotos', 'sdk', { acceso: 'ambas' }),
  ],
  flujos: [],
  limites: [],
  secretos: [],
  notas: [
    { id: 'n1', tipo: 'consola', nivel: 'aviso', titulo: 'Puede haber servicios configurados a mano en AWS', detalle: 'El código usa S3, SQS y una base en RDS, pero el repo no trae Terraform ni CDK: su configuración (permisos, tamaño, copias) está en la consola de AWS.', componentes: ['aws:rds', 'aws:s3:fotos', 'aws:sqs'], evidencia: [ev('src/fotos.ts', 1, "import { S3Client } from '@aws-sdk/client-s3'")], origen: 'codigo' },
    { id: 'n2', tipo: 'escala', nivel: 'info', titulo: 'Servidor en Santiago, datos en São Paulo', detalle: 'Cada consulta cruza la cordillera (~60 ms ida y vuelta). Con 10× tráfico conviene poner el servidor en la misma región que la base.', componentes: ['compose:api', 'aws:rds'], evidencia: [ev('fly.toml', 4, 'primary_region = "scl"')], origen: 'config' },
  ],
  despliegue: {
    origen: 'config',
    declarado: [
      { tipo: 'docker', archivo: 'Dockerfile', resumen: 'Imagen node:22-alpine, puerto 8080', evidencia: [ev('Dockerfile', 1, 'FROM node:22-alpine')] },
      { tipo: 'fly', archivo: 'fly.toml', resumen: 'App con procesos web y worker en scl', evidencia: [ev('fly.toml', 4, 'primary_region = "scl"')] },
    ],
    unidades: [
      uni('compose:api', 'fly', 'Machine shared-cpu-1x', 'scl', 'shared-cpu-1x · 512 MB', costo(3.3, 'por máquina encendida', true, 'https://fly.io/docs/about/pricing/'), 'config', [ev('fly.toml', 4, 'primary_region = "scl"')]),
      uni('servidor:worker:miniaturas', 'fly', 'Machine shared-cpu-1x', 'scl', 'shared-cpu-1x · 256 MB', costo(2, 'por máquina encendida', true), 'config', [ev('fly.toml', 18, 'worker = "node dist/worker.js"')]),
      uni('aws:rds', 'aws', 'Amazon RDS', 'sa-east-1', 'no se sabe (está en la consola)', { mes: null as unknown as number, estimado: true, nota: 'no está en el repo: conecta tu cuenta' }, 'config', [ev('.env.example', 1, '…sa-east-1.rds.amazonaws.com')]),
      uni('aws:s3:fotos', 'aws', 'Amazon S3', 'sa-east-1', 'por uso', costo(1, 'por GB guardado y descargado', true), 'codigo'),
      uni('aws:sqs', 'aws', 'Amazon SQS', 'sa-east-1', 'por uso', costo(0, '1 millón de mensajes gratis al mes', true), 'codigo'),
      uni('persona:cloudfront', 'aws', 'Amazon CloudFront', 'global', 'lo indicaste tú', costo(3, 'lo que indicaste'), 'persona'),
    ],
    escenarios: [
      { id: 'ahora', nombre: 'Ahora', personas: null, total: costo(6.3, undefined, true), unidades: [], supuestos: ['Fly ya está publicado según fly.toml.'] },
      { id: 'publicar', nombre: 'Al publicarla', personas: null, total: costo(9.3, undefined, true), unidades: [], supuestos: ['Sin contar RDS: su tamaño está en tu cuenta de AWS.'] },
      { id: 'crecer', nombre: 'Con 10.000 personas', personas: 10000, total: costo(40, 'hasta 90', true), unidades: [], supuestos: ['10.000 personas al mes que suben 5 fotos de 3 MB.'] },
    ],
  },
  fuentes: [{ proveedor: 'aws', nombre: 'AWS', estado: 'sin-conectar', señales: [ev('src/fotos.ts', 1, "@aws-sdk/client-s3"), ev('.env.example', 1, 'rds.amazonaws.com')] }],
  noSupe: [],
  cortado: false,
}

export const EJEMPLOS: Record<string, Arquitectura> = { tienda: EJEMPLO_TIENDA, reservas: EJEMPLO_RESERVAS, fotos: EJEMPLO_FOTOS }
