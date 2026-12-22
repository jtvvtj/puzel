/**
 * Modelos de ejemplo con la forma de docs/arquitectura/contrato.md: para las pruebas de la disposición y para ver la
 * pantalla mientras el motor no responde (`localStorage['puzel-arq-ejemplo'] = 'plantilla' | 'next' | 'worker' | 'grande'`).
 * NUNCA se muestran como si fueran la app de la persona: la pantalla avisa «ejemplo» cuando se usan.
 */
import type { Arquitectura, Capa, Componente, Confianza, Evidencia, Flujo, Interaccion, Nota, Origen, Protocolo, TipoComponente } from './modelo'

const ev = (archivo: string, linea: number, extracto: string): Evidencia => ({ archivo, linea, extracto })
function comp(id: string, capa: Capa, tipo: TipoComponente, nombre: string, x: Partial<Componente> = {}, e: Evidencia[] = [], origen: Origen = 'codigo', confianza: Confianza = 'alta'): Componente {
  return { id, capa, tipo, nombre, estado: 'funciona', evidencia: e, confianza, origen, origenes: [origen], ...x }
}
function int(de: string, a: string, protocolo: Protocolo, x: Partial<Interaccion> = {}, e: Evidencia[] = []): Interaccion {
  return { id: `${de}->${a}:${protocolo}`, de, a, protocolo, modo: 'sincrona', acceso: 'ambas', estado: 'funciona', evidencia: e, confianza: 'alta', origen: 'codigo', origenes: ['codigo'], ...x }
}
const base = (id: string, nombre: string): Omit<Arquitectura, 'componentes' | 'interacciones' | 'flujos' | 'notas'> => ({
  version: 1,
  app: { id, nombre, abierta: false },
  huella: 'ejemplo',
  generado: '2026-12-22T00:00:00.000Z',
  stack: { lenguajes: ['TypeScript'], frameworks: [], monorepo: false },
  limites: [],
  secretos: [],
  despliegue: { origen: 'recomendado', declarado: [], unidades: [], escenarios: [] },
  fuentes: [],
  noSupe: [],
  cortado: false,
})
const ruta = (metodo: string, r: string, archivo: string, linea: number) => ({ metodo, ruta: r, recurso: r.split('/')[2] ?? '', archivo, linea })

/** Plantilla de Puzel: Vite + servidor Node chico + SQLite, cuentas de Puzel y correos sin conectar. */
export function plantilla(): Arquitectura {
  const componentes = [
    comp('cliente:navegador', 'cliente', 'navegador', 'Página web', { tecnologia: 'React 19 · Vite' }, [ev('src/main.tsx', 1, "import { createRoot } from 'react-dom/client'")]),
    comp('servidor:api', 'servidor', 'api', 'API', { tecnologia: 'Node · Hono', detalle: { rutas: [ruta('GET', '/api/tareas', 'server/tareas.ts', 12), ruta('POST', '/api/tareas', 'server/tareas.ts', 24), ruta('PATCH', '/api/tareas/:id', 'server/tareas.ts', 40), ruta('DELETE', '/api/tareas/:id', 'server/tareas.ts', 55), ruta('POST', '/api/entrar', 'server/cuentas.ts', 9)] } }, [ev('server/index.ts', 8, "app.route('/api', api)")]),
    comp('datos:sqlite', 'datos', 'base', 'Base de datos', { tecnologia: 'SQLite', detalle: { tablas: [{ nombre: 'tareas', campos: ['id', 'titulo', 'hecha', 'usuario_id'], relaciones: [], indices: [], evidencia: ev('server/db.ts', 14, 'CREATE TABLE tareas (') }] } }, [ev('server/db.ts', 3, "import Database from 'better-sqlite3'")]),
    comp('terceros:resend', 'terceros', 'correo', 'Correos', { estado: 'falta', proveedor: { id: 'resend', nombre: 'Resend', logo: { claro: 'resend.svg', oscuro: 'resend-oscuro.svg' } }, secretos: ['RESEND_API_KEY'] }, [ev('server/correo.ts', 2, "import { Resend } from 'resend'")]),
  ]
  const interacciones = [
    int('cliente:navegador', 'servidor:api', 'https', { nota: 'fetch /api/tareas' }, [ev('src/api.ts', 6, "fetch('/api/tareas')")]),
    int('servidor:api', 'datos:sqlite', 'sql', { nota: 'SELECT/INSERT en tareas' }, [ev('server/tareas.ts', 14, "db.prepare('SELECT * FROM tareas')")]),
    int('servidor:api', 'terceros:resend', 'sdk', { estado: 'falta', modo: 'asincrona', acceso: 'escritura', nota: 'emails.send' }, [ev('server/correo.ts', 11, 'await resend.emails.send({')]),
  ]
  const flujos: Flujo[] = [
    { id: 'guardar-tarea', tipo: 'guardar', nombre: 'Guardar una tarea', disparador: 'POST /api/tareas', confianza: 'alta', pasos: [
      { n: 1, de: 'cliente:navegador', a: 'servidor:api', accion: 'POST /api/tareas', protocolo: 'https', evidencia: ev('src/api.ts', 18, "fetch('/api/tareas', { method: 'POST'") },
      { n: 2, de: 'servidor:api', a: 'datos:sqlite', accion: 'INSERT INTO tareas', protocolo: 'sql', evidencia: ev('server/tareas.ts', 27, "db.prepare('INSERT INTO tareas") },
      { n: 3, de: 'servidor:api', a: 'terceros:resend', accion: 'Aviso por correo', protocolo: 'sdk', evidencia: ev('server/tareas.ts', 31, 'await avisar(usuario)') },
    ] },
  ]
  const notas: Nota[] = [
    { id: 'n1', tipo: 'falla-unica', nivel: 'aviso', titulo: 'SQLite vive en un solo servidor', detalle: 'La base es un archivo junto al servidor: no se puede tener dos copias del servidor a la vez ni sobrevive si el disco se borra al publicar.', componentes: ['datos:sqlite', 'servidor:api'], evidencia: [ev('server/db.ts', 3, "new Database('datos.db')")], origen: 'codigo' },
  ]
  return { ...base('plantilla', 'Mis tareas'), componentes, interacciones, flujos, notas }
}

/** Next.js con app router: middleware, rutas /api, Prisma → Postgres (Neon), Stripe con webhook, Clerk, S3 y Sentry. */
export function next(): Arquitectura {
  const rutas = ['pedidos', 'productos', 'clientes', 'carrito'].flatMap((r, i) => [ruta('GET', `/api/${r}`, `app/api/${r}/route.ts`, 5 + i), ruta('POST', `/api/${r}`, `app/api/${r}/route.ts`, 20 + i)])
  const componentes = [
    comp('cliente:navegador', 'cliente', 'navegador', 'Página web', { tecnologia: 'Next.js 15 · app router' }, [ev('app/layout.tsx', 1, 'export default function RootLayout')]),
    comp('borde:middleware', 'borde', 'middleware', 'Middleware', { tecnologia: 'Next middleware' }, [ev('middleware.ts', 4, 'export default clerkMiddleware(')]),
    comp('servidor:web', 'servidor', 'web', 'Páginas del servidor', { tecnologia: 'React Server Components' }, [ev('app/page.tsx', 3, 'export default async function Page()')]),
    comp('servidor:api', 'servidor', 'api', 'API', { tecnologia: 'Route handlers', detalle: { rutas: [...rutas, ruta('POST', '/api/webhooks/stripe', 'app/api/webhooks/stripe/route.ts', 8)] } }, [ev('app/api/pedidos/route.ts', 5, 'export async function GET(')]),
    comp('datos:postgres', 'datos', 'base', 'Base de datos', { tecnologia: 'Prisma → Postgres', proveedor: { id: 'neon', nombre: 'Neon', logo: { claro: 'neon.svg', oscuro: 'neon-oscuro.svg' } }, detalle: { tablas: ['Pedido', 'Producto', 'Cliente'].map((n, i) => ({ nombre: n, campos: ['id'], relaciones: [], indices: [], evidencia: ev('prisma/schema.prisma', 10 + i * 12, `model ${n} {`) })) } }, [ev('prisma/schema.prisma', 2, 'provider = "postgresql"')]),
    comp('aws:s3:fotos', 'datos', 'archivos', 'Fotos', { proveedor: { id: 'aws', nombre: 'Amazon S3', servicio: 'Amazon S3', aws: { servicio: 'Amazon S3', archivo: 'Arch_Amazon-Simple-Storage-Service_48.svg' } }, detalle: { recursos: ['fotos-tienda'] } }, [ev('lib/s3.ts', 6, 'new PutObjectCommand({ Bucket: process.env.S3_BUCKET')]),
    comp('terceros:stripe', 'terceros', 'pagos', 'Pagos', { estado: 'desconocido', proveedor: { id: 'stripe', nombre: 'Stripe', conexion: 'stripe', logo: { claro: 'stripe.svg', oscuro: 'stripe-oscuro.svg' } }, secretos: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'] }, [ev('lib/stripe.ts', 2, "import Stripe from 'stripe'")]),
    comp('terceros:clerk', 'terceros', 'auth', 'Cuentas', { proveedor: { id: 'clerk', nombre: 'Clerk' } }, [ev('middleware.ts', 1, "import { clerkMiddleware } from '@clerk/nextjs/server'")]),
    comp('obs:sentry', 'observabilidad', 'errores', 'Errores', { proveedor: { id: 'sentry', nombre: 'Sentry', logo: { claro: 'sentry.svg', oscuro: 'sentry-oscuro.svg' } } }, [ev('sentry.server.config.ts', 3, 'Sentry.init({')], 'config'),
    comp('persona:cloudfront', 'borde', 'cdn', 'CDN de fotos', { proveedor: { id: 'aws', nombre: 'Amazon CloudFront', servicio: 'Amazon CloudFront' } }, [], 'persona', 'media'),
  ]
  const interacciones = [
    int('cliente:navegador', 'borde:middleware', 'https', {}, [ev('middleware.ts', 9, 'matcher: [')]),
    int('borde:middleware', 'servidor:web', 'rsc', {}, [ev('app/page.tsx', 3, 'export default async function Page()')]),
    int('borde:middleware', 'servidor:api', 'rest', {}, [ev('app/api/pedidos/route.ts', 5, 'export async function GET(')]),
    int('borde:middleware', 'terceros:clerk', 'sdk', { acceso: 'lectura' }, [ev('middleware.ts', 4, 'clerkMiddleware(')]),
    int('servidor:web', 'datos:postgres', 'sql', { acceso: 'lectura' }, [ev('app/page.tsx', 6, 'await prisma.producto.findMany()')]),
    int('servidor:api', 'datos:postgres', 'sql', { nota: 'Prisma' }, [ev('app/api/pedidos/route.ts', 9, 'await prisma.pedido.create(')]),
    int('servidor:api', 'aws:s3:fotos', 'sdk', { acceso: 'escritura' }, [ev('lib/s3.ts', 6, 'PutObjectCommand')]),
    int('servidor:api', 'terceros:stripe', 'rest', { nota: 'POST /v1/checkout/sessions' }, [ev('app/api/carrito/route.ts', 31, 'stripe.checkout.sessions.create(')]),
    int('terceros:stripe', 'servidor:api', 'webhook', { modo: 'asincrona', acceso: 'escritura', nota: 'checkout.session.completed' }, [ev('app/api/webhooks/stripe/route.ts', 8, 'stripe.webhooks.constructEvent(')]),
    int('servidor:api', 'obs:sentry', 'sdk', { modo: 'asincrona', acceso: 'escritura' }, [ev('sentry.server.config.ts', 3, 'Sentry.init({')]),
    int('cliente:navegador', 'persona:cloudfront', 'https', { origen: 'persona', origenes: ['persona'], confianza: 'media', evidencia: [] }),
    int('persona:cloudfront', 'aws:s3:fotos', 'https', { origen: 'persona', origenes: ['persona'], confianza: 'media', evidencia: [] }),
  ]
  const flujos: Flujo[] = [
    { id: 'pagar', tipo: 'pagar', nombre: 'Pagar', disparador: 'POST /api/carrito', confianza: 'alta', pasos: [
      { n: 1, de: 'cliente:navegador', a: 'borde:middleware', accion: 'POST /api/carrito', protocolo: 'https', evidencia: ev('app/carrito/Pagar.tsx', 14, "fetch('/api/carrito', { method: 'POST' })") },
      { n: 2, de: 'borde:middleware', a: 'terceros:clerk', accion: 'Revisa la sesión', protocolo: 'sdk', evidencia: ev('middleware.ts', 4, 'clerkMiddleware(') },
      { n: 3, de: 'borde:middleware', a: 'servidor:api', accion: 'Pasa el pedido', protocolo: 'rest', evidencia: ev('app/api/carrito/route.ts', 20, 'export async function POST(') },
      { n: 4, de: 'servidor:api', a: 'datos:postgres', accion: 'Crea el pedido «pendiente»', protocolo: 'sql', evidencia: ev('app/api/carrito/route.ts', 26, 'await prisma.pedido.create(') },
      { n: 5, de: 'servidor:api', a: 'terceros:stripe', accion: 'Crea la sesión de pago', protocolo: 'rest', evidencia: ev('app/api/carrito/route.ts', 31, 'stripe.checkout.sessions.create(') },
    ] },
    { id: 'webhook', tipo: 'webhook', nombre: 'Webhook de pago', disparador: 'webhook stripe', confianza: 'alta', pasos: [
      { n: 1, de: 'terceros:stripe', a: 'servidor:api', accion: 'checkout.session.completed', protocolo: 'webhook', evidencia: ev('app/api/webhooks/stripe/route.ts', 8, 'stripe.webhooks.constructEvent(') },
      { n: 2, de: 'servidor:api', a: 'datos:postgres', accion: 'Marca el pedido como pagado', protocolo: 'sql', evidencia: ev('app/api/webhooks/stripe/route.ts', 19, "await prisma.pedido.update({ data: { estado: 'pagado' } })") },
    ] },
  ]
  const notas: Nota[] = [
    { id: 'n1', tipo: 'idempotencia', nivel: 'riesgo', titulo: 'El webhook de pago no revisa si ya lo procesó', detalle: 'Stripe reintenta los webhooks: el mismo pago puede llegar dos veces. Guarda el id del evento y no lo proceses de nuevo.', componentes: ['servidor:api', 'terceros:stripe'], evidencia: [ev('app/api/webhooks/stripe/route.ts', 19, 'await prisma.pedido.update(')], origen: 'codigo' },
    { id: 'n2', tipo: 'indice', nivel: 'aviso', titulo: 'Pedido.clienteId no tiene índice', detalle: 'La lista de pedidos de un cliente recorre toda la tabla: con 10× pedidos se pone lenta. Agrega @@index([clienteId]).', componentes: ['datos:postgres'], evidencia: [ev('prisma/schema.prisma', 14, 'clienteId String')], origen: 'codigo' },
    { id: 'n3', tipo: 'consola', nivel: 'aviso', titulo: 'Puede haber servicios de AWS configurados a mano', detalle: 'El código usa AWS (S3) pero el repo no declara su infraestructura: puede haber más servicios creados en la consola.', componentes: ['aws:s3:fotos'], evidencia: [ev('lib/s3.ts', 6, 'process.env.S3_BUCKET')], origen: 'codigo' },
    { id: 'n4', tipo: 'falla-unica', nivel: 'info', titulo: 'Una sola base de datos', detalle: 'Sin réplica de lectura: si Neon se cae, se cae todo. Para empezar está bien.', componentes: ['datos:postgres'], evidencia: [], origen: 'recomendado' },
  ]
  return {
    ...base('next', 'Tienda'),
    componentes, interacciones, flujos, notas,
    fuentes: [{ proveedor: 'aws', nombre: 'AWS', estado: 'sin-conectar', señales: [ev('lib/s3.ts', 1, "import { S3Client } from '@aws-sdk/client-s3'")] }],
  }
}

/** API + worker con cola (BullMQ en Redis), cron y OpenAI. */
export function worker(): Arquitectura {
  const componentes = [
    comp('cliente:navegador', 'cliente', 'navegador', 'Página web', { tecnologia: 'React · Vite' }, [ev('web/src/main.tsx', 1, 'createRoot(')]),
    comp('cliente:movil', 'cliente', 'movil', 'App móvil', { tecnologia: 'Expo' }, [ev('mobile/app.json', 2, '"expo": {')], 'config'),
    comp('servidor:api', 'servidor', 'api', 'API', { tecnologia: 'Express', detalle: { rutas: Array.from({ length: 12 }, (_, i) => ruta(i % 2 ? 'POST' : 'GET', `/api/v1/r${i}`, 'api/src/rutas.ts', 10 + i * 5)) } }, [ev('api/src/index.ts', 4, 'const app = express()')]),
    comp('servidor:ws', 'servidor', 'tiempo-real', 'Tiempo real', { tecnologia: 'Socket.IO' }, [ev('api/src/ws.ts', 3, 'new Server(httpServer')]),
    comp('servidor:worker:resumenes', 'servidor', 'worker', 'Worker de resúmenes', { tecnologia: 'BullMQ' }, [ev('worker/src/index.ts', 6, "new Worker('resumenes'")]),
    comp('servidor:cron', 'servidor', 'cron', 'Tareas programadas', { detalle: { tareas: [{ nombre: 'limpiar', cada: '0 3 * * *' }] } }, [ev('worker/src/cron.ts', 4, "cron.schedule('0 3 * * *'")]),
    comp('datos:postgres', 'datos', 'base', 'Base de datos', { tecnologia: 'Drizzle → Postgres', proveedor: { id: 'supabase', nombre: 'Supabase', logo: { claro: 'supabase.svg', oscuro: 'supabase.svg' } }, detalle: { tablas: Array.from({ length: 9 }, (_, i) => ({ nombre: `t${i}`, campos: [], relaciones: [], indices: [], evidencia: ev('api/src/db/schema.ts', 5 + i * 8, 'pgTable(') })) } }, [ev('api/src/db/index.ts', 2, "drizzle(postgres(process.env.DATABASE_URL")]),
    comp('datos:cola:resumenes', 'datos', 'cola', 'Cola de trabajos', { tecnologia: 'BullMQ', detalle: { colas: ['resumenes'] } }, [ev('api/src/cola.ts', 3, "new Queue('resumenes'")]),
    comp('datos:cache', 'datos', 'cache', 'Caché', { tecnologia: 'Redis' }, [ev('api/src/redis.ts', 2, 'new IORedis(process.env.REDIS_URL')], 'codigo', 'media'),
    comp('terceros:openai', 'terceros', 'ia', 'IA', { proveedor: { id: 'openai', nombre: 'OpenAI' } }, [ev('worker/src/resumir.ts', 1, "import OpenAI from 'openai'")]),
    comp('terceros:resend', 'terceros', 'correo', 'Correos', { proveedor: { id: 'resend', nombre: 'Resend', logo: { claro: 'resend.svg', oscuro: 'resend-oscuro.svg' } } }, [ev('worker/src/correo.ts', 1, "import { Resend } from 'resend'")]),
  ]
  const interacciones = [
    int('cliente:navegador', 'servidor:api', 'rest', {}, [ev('web/src/api.ts', 4, 'axios.create(')]),
    int('cliente:movil', 'servidor:api', 'rest', {}, [ev('mobile/src/api.ts', 3, 'fetch(`${API}/api/v1')]),
    int('cliente:navegador', 'servidor:ws', 'websocket', {}, [ev('web/src/ws.ts', 2, 'io(API_URL)')]),
    int('servidor:api', 'datos:postgres', 'sql', {}, [ev('api/src/rutas.ts', 14, 'await db.select()')]),
    int('servidor:api', 'datos:cache', 'redis', {}, [ev('api/src/redis.ts', 8, 'redis.get(')]),
    int('servidor:api', 'datos:cola:resumenes', 'cola', { modo: 'asincrona', acceso: 'escritura' }, [ev('api/src/rutas.ts', 40, "cola.add('resumir'")]),
    int('datos:cola:resumenes', 'servidor:worker:resumenes', 'cola', { modo: 'asincrona', acceso: 'lectura' }, [ev('worker/src/index.ts', 6, "new Worker('resumenes'")]),
    int('servidor:worker:resumenes', 'terceros:openai', 'rest', {}, [ev('worker/src/resumir.ts', 9, 'openai.chat.completions.create(')]),
    int('servidor:worker:resumenes', 'datos:postgres', 'sql', { acceso: 'escritura' }, [ev('worker/src/resumir.ts', 20, 'await db.update(')]),
    int('servidor:worker:resumenes', 'servidor:ws', 'redis', { modo: 'asincrona', nota: 'pub/sub' }, [ev('worker/src/resumir.ts', 24, "pub.publish('listo'")]),
    int('servidor:cron', 'datos:postgres', 'sql', { acceso: 'escritura' }, [ev('worker/src/cron.ts', 6, 'await db.delete(')]),
    int('servidor:worker:resumenes', 'terceros:resend', 'sdk', { modo: 'asincrona', estado: 'falta' }, [ev('worker/src/correo.ts', 5, 'resend.emails.send(')]),
  ]
  const flujos: Flujo[] = [
    { id: 'resumir', tipo: 'ia', nombre: 'Pedir un resumen', disparador: 'POST /api/v1/r1', confianza: 'alta', pasos: [
      { n: 1, de: 'cliente:navegador', a: 'servidor:api', accion: 'POST /api/v1/r1', protocolo: 'rest', evidencia: ev('web/src/api.ts', 12, "api.post('/r1'") },
      { n: 2, de: 'servidor:api', a: 'datos:cola:resumenes', accion: 'Encola el trabajo', protocolo: 'cola', evidencia: ev('api/src/rutas.ts', 40, "cola.add('resumir'") },
      { n: 3, de: 'datos:cola:resumenes', a: 'servidor:worker:resumenes', accion: 'El worker lo toma', protocolo: 'cola', evidencia: ev('worker/src/index.ts', 6, "new Worker('resumenes'") },
      { n: 4, de: 'servidor:worker:resumenes', a: 'terceros:openai', accion: 'Pide el resumen', protocolo: 'rest', evidencia: ev('worker/src/resumir.ts', 9, 'openai.chat.completions.create(') },
      { n: 5, de: 'servidor:worker:resumenes', a: 'datos:postgres', accion: 'Guarda el resumen', protocolo: 'sql', evidencia: ev('worker/src/resumir.ts', 20, 'await db.update(') },
      { n: 6, de: 'servidor:worker:resumenes', a: 'servidor:ws', accion: 'Avisa que está listo', protocolo: 'redis', evidencia: ev('worker/src/resumir.ts', 24, "pub.publish('listo'") },
      { n: 7, de: 'servidor:ws', a: 'cliente:navegador', accion: 'Empuja el resultado', protocolo: 'websocket', evidencia: ev('api/src/ws.ts', 18, "io.emit('listo'") },
    ] },
    { id: 'cron', tipo: 'tarea', nombre: 'Limpieza nocturna', disparador: 'cron 0 3 * * *', confianza: 'alta', pasos: [
      { n: 1, de: 'servidor:cron', a: 'datos:postgres', accion: 'Borra lo viejo', protocolo: 'sql', evidencia: ev('worker/src/cron.ts', 6, 'await db.delete(') },
    ] },
  ]
  const notas: Nota[] = [
    { id: 'n1', tipo: 'cola', nivel: 'aviso', titulo: 'La cola no tiene reintentos ni cola de fallidos', detalle: 'Si OpenAI falla, el trabajo se pierde. Configura attempts y backoff, y revisa los fallidos.', componentes: ['datos:cola:resumenes', 'servidor:worker:resumenes'], evidencia: [ev('api/src/cola.ts', 3, "new Queue('resumenes')")], origen: 'codigo' },
    { id: 'n2', tipo: 'falla-unica', nivel: 'riesgo', titulo: 'Redis sostiene la cola, la caché y el tiempo real', detalle: 'Si Redis se cae, se detienen los trabajos, la caché y los avisos en vivo a la vez.', componentes: ['datos:cache', 'datos:cola:resumenes', 'servidor:ws'], evidencia: [ev('api/src/redis.ts', 2, 'new IORedis(process.env.REDIS_URL')], origen: 'codigo' },
    { id: 'n3', tipo: 'escala', nivel: 'info', titulo: 'Socket.IO con varias copias necesita el adaptador de Redis', detalle: 'Con 2 o más copias de la API, los avisos solo llegan a quien está en la misma copia.', componentes: ['servidor:ws'], evidencia: [ev('api/src/ws.ts', 3, 'new Server(httpServer')], origen: 'recomendado' },
  ]
  return { ...base('worker', 'Resúmenes'), componentes, interacciones, flujos, notas }
}

/** Un modelo grande y determinista, para probar que la disposición aguanta: n componentes repartidos en todas las capas. */
export function grande(n = 40): Arquitectura {
  const capas: [Capa, TipoComponente][] = [['cliente', 'navegador'], ['borde', 'cdn'], ['servidor', 'api'], ['servidor', 'worker'], ['datos', 'base'], ['terceros', 'tercero'], ['observabilidad', 'logs']]
  const componentes = Array.from({ length: n }, (_, i) => {
    const [capa, tipo] = capas[(i * 7 + (i % 3)) % capas.length]!
    return comp(`c${String(i).padStart(2, '0')}`, capa, tipo, `Pieza ${i}`, {}, [ev(`src/p${i}.ts`, i + 1, 'export')])
  })
  const interacciones: Interaccion[] = []
  for (let i = 0; i < n; i++) for (const d of [1, 3, 7]) {
    const j = (i * 5 + d) % n
    if (j !== i && (i + d) % 2 === 0) interacciones.push(int(componentes[i]!.id, componentes[j]!.id, (['https', 'sql', 'webhook', 'cola', 'sdk'] as Protocolo[])[(i + d) % 5]!, { modo: d === 7 ? 'asincrona' : 'sincrona', estado: d === 3 && i % 5 === 0 ? 'falta' : 'funciona' }))
  }
  return { ...base('grande', 'Grande'), componentes, interacciones, flujos: [], notas: [] }
}

export const EJEMPLOS = { plantilla, next, worker, grande } as const
export type Ejemplo = keyof typeof EJEMPLOS
