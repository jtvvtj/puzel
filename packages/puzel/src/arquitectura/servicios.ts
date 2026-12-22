/**
 * Terceros (por SDK, variable de entorno y dominio), auth, asincronía (colas, cron, workers, webhooks), tiempo real,
 * caché, archivos, observabilidad, AWS usado por SDK (con nombres de bucket/cola/tabla aunque no haya IaC) y hostnames
 * de plataformas. Cada uno con su evidencia y quién lo llama.
 */
import { AWS } from '../mapa-infra'
import { HOSTS, logo, TERCEROS } from './catalogo'
import { evEnv, type Ctx } from './contexto'
import { buscar, evArchivo, evidencia, tapar, todas, type Archivo } from './leer'
import type { Modelo } from './modelo'
import type { Servir } from './servidor'
import type { Capa, Componente, Evidencia, Proveedor, Protocolo, TipoComponente } from './tipos'
import { t as tr } from '../idioma'

export { logo }

/** A qué componente pertenece un archivo de código: worker, navegador o el servidor. */
export function compDeArchivo(ctx: Ctx, m: Modelo, s: Servir, a: Archivo): string | null {
  if (/(^|\/)supabase\/functions\//.test(a.ruta) && m.hay('servidor:supabase-functions')) return 'servidor:supabase-functions'
  const w = [...m.componentes.values()].find((c) => c.tipo === 'worker' && c.evidencia.some((e) => e.archivo === a.ruta))
  if (w) return w.id
  const cron = m.get('servidor:cron')
  if (cron?.evidencia.some((e) => e.archivo === a.ruta)) return 'servidor:cron'
  if (esCliente(ctx, s, a)) return m.hay('cliente:navegador') ? 'cliente:navegador' : s.servidor
  const deRuta = s.cuerpos.find((c) => c.a.ruta === a.ruta)
  return deRuta?.comp ?? s.servidor ?? (m.hay('cliente:navegador') ? 'cliente:navegador' : null)
}
export function esCliente(ctx: Ctx, s: Servir, a: Archivo): boolean {
  if (/^\s*['"]use client['"]/.test(a.texto)) return true
  if (esServidorClaro(a)) return false
  if (/\.(py|go|rb|php)$/.test(a.ruta)) return false
  if (ctx.tieneDep(/^next$/)) return /(^|\/)(pages)\//.test(a.ruta) && !/(^|\/)pages\/api\//.test(a.ruta) && !/getServerSideProps|getStaticProps/.test(a.texto)
  if (/\.(svelte|vue|astro|tsx|jsx)$/.test(a.ruta)) return true
  if (!s.servidor) return true
  // Vite + API aparte: lo de src/ del front es del navegador
  // backend sin framework de interfaz (NestJS, Express puro…): su src/ es del servidor
  // el atajo «Vite + API» (todo src/ es del navegador) solo vale si hay un front aparte: Vite/CRA/Parcel o una SPA con index.html
  if (/from\s+['"]@nestjs\//.test(a.texto) || !hayInterfaz(ctx) || !frontAparte(ctx)) return false
  const front = /^(src|client|frontend|web|app\/src|resources\/(?:assets\/)?(?:js|ts))\//.test(a.ruta) && !s.cuerpos.some((c) => c.a.ruta === a.ruta) && !/from\s+['"](express|hono|fastify|koa)['"]/.test(a.texto)
  // un módulo de src/lib que solo importan archivos del servidor (+page.server.js, +server.js…) corre en el servidor (BFF)
  return front && !soloDelServidor(ctx, a)
}
/** ¿la app tiene interfaz propia? (React solo para plantillas de correo no cuenta) */
const interfaz = new WeakMap<Ctx, boolean>()
function hayInterfaz(ctx: Ctx): boolean {
  if (!interfaz.has(ctx)) interfaz.set(ctx, !!ctx.tieneDep(/^(react|react-dom|vue|svelte|solid-js|preact|@angular\/core|lit|alpinejs|htmx\.org|@builder\.io\/qwik)$/) && (ctx.codigo.some((f) => /\.(tsx|jsx|vue|svelte|astro)$/.test(f.ruta) && !/(^|\/)(e-?mails?|templates?|correos?)\//.test(f.ruta)) || ctx.archivos.some((f) => /^((src|frontend|client|web)\/)?index\.html$/.test(f.ruta))))
  return interfaz.get(ctx)!
}
const frontAparte = (ctx: Ctx) => !!ctx.tieneDep(/^(vite|react-scripts|parcel|@vitejs\/[\w-]+|@angular\/cli|@vue\/cli-service)$/) || ctx.archivos.some((f) => /^((src|frontend|client|web)\/)?index\.html$/.test(f.ruta))
const esServidorClaro = (a: Archivo) => /(^|\/)(server|servidor|api|backend|functions|worker|workers|jobs|lib\/server)\//.test(a.ruta) || /\+(page|layout)\.server\.|\+server\.|(^|\/)route\.(t|j)s$|\.server\.(t|j)sx?$|(^|\/)(middleware|hooks\.server)\.(t|j)s$/.test(a.ruta) || /['"]use server['"]/.test(a.texto)
const importadores = new WeakMap<Ctx, Map<string, Archivo[]>>()
function soloDelServidor(ctx: Ctx, a: Archivo, prof = 0): boolean {
  let cache = importadores.get(ctx)
  if (!cache) importadores.set(ctx, (cache = new Map()))
  if (!cache.has(a.ruta)) {
    const base = a.ruta.replace(/\.(m?[jt]sx?)$/, '').split('/').pop()!
    if (!base || base === 'index') { cache.set(a.ruta, []); return false }
    const esc = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`(?:from\\s+|import\\s*\\(\\s*|require\\(\\s*)['"\`](?:\\.{1,2}\\/|\\$lib\\/|@\\/|~\\/)[^'"\`]*?\\b${esc}(?:\\.m?[jt]sx?)?['"\`]`)
    cache.set(a.ruta, ctx.codigo.filter((b) => b !== a && re.test(b.texto)))
  }
  const xs = cache.get(a.ruta)!
  return xs.length > 0 && xs.every((x) => esServidorClaro(x) || (prof < 2 && !/\.(svelte|vue|astro|[jt]sx)$/.test(x.ruta) && !/^\s*['"]use client['"]/.test(x.texto) && soloDelServidor(ctx, x, prof + 1)))
}

export interface Servicios { webhooks: { ruta: string; proveedor: string | null; verifica: Evidencia | null; idempotente: Evidencia | null; ev: Evidencia; archivo: string }[]; senalesNube: Map<string, Evidencia[]> }

export function servicios(ctx: Ctx, m: Modelo, s: Servir, o: { deApp: boolean }): Servicios {
  const senalesNube = new Map<string, Evidencia[]>()
  const senal = (p: string, e: Evidencia) => { const xs = senalesNube.get(p) ?? []; if (xs.length < 8 && !xs.some((y) => y.archivo === e.archivo && y.linea === e.linea)) xs.push(e); senalesNube.set(p, xs) }
  const desde = (a: Archivo) => compDeArchivo(ctx, m, s, a)
  funcionesSupabase(ctx, m)

  // ---------------------------------------------------------------- auth
  const AUTH_INTERNA: [RegExp, string, string][] = [
    [/^(next-auth|@auth\/core|@auth\/[\w-]+)$/, 'Auth.js', 'next-auth|@auth\\/[\\w-]+'], [/^better-auth$/, 'Better Auth', 'better-auth'], [/^(lucia|@lucia-auth\/[\w-]+)$/, 'Lucia', 'lucia'], [/^passport$/, 'Passport', 'passport'],
    [/^(express-session|cookie-session|iron-session|@fastify\/session|@fastify\/secure-session|koa-session)$/, tr('motor-arquitectura.sesiones'), 'express-session|cookie-session|iron-session|@fastify\\/session'], [/^(jsonwebtoken|jose|@fastify\/jwt|hono\/jwt|python-jose|pyjwt|flask-jwt-extended|djangorestframework-simplejwt|github\.com\/golang-jwt\/jwt.*)$/, 'JWT', 'jsonwebtoken|jose|@fastify\\/jwt|jwt'],
    [/^(devise)$/, 'Devise', 'devise'], [/^(laravel\/sanctum|laravel\/breeze|laravel\/fortify|laravel\/passport)$/, 'Laravel auth', 'laravel'], [/^(django-allauth|fastapi-users|flask-login)$/, tr('motor-arquitectura.auth_framework'), 'allauth|fastapi_users|flask_login'],
  ]
  const internas: { nombre: string; ev: Evidencia[] }[] = []
  for (const [re, nombre, imp] of AUTH_INTERNA) {
    const ds = ctx.depsQue(re)
    if (!ds.length) continue
    const imps = ctx.importan(new RegExp(imp))
    internas.push({ nombre, ev: [...imps.slice(0, 2).map((x) => x.ev), ds[0]!.ev] })
  }
  if (ctx.porRuta.has('servidor/base/cuentas.ts')) internas.unshift({ nombre: tr('motor-arquitectura.cuentas_puzel'), ev: [evidencia(ctx.porRuta.get('servidor/base/cuentas.ts')!, 0)] })
  const djangoAuth = ctx.codigo.find((a) => /['"]django\.contrib\.auth['"]/.test(a.texto))
  if (djangoAuth) internas.push({ nombre: 'Django auth', ev: [buscar(djangoAuth, /django\.contrib\.auth/)!] })
  const supaAuth = ctx.codigo.filter((a) => /\.auth\.(signIn\w*|signUp|getUser|getSession|exchangeCodeForSession|signOut|onAuthStateChange)\(/.test(a.texto) && /supabase/i.test(a.texto))
  const fbAuth = ctx.codigo.filter((a) => /from\s+['"]firebase\/auth['"]|firebase-admin\/auth|getAuth\(/.test(a.texto) && /firebase/.test(a.texto))
  const cognito = ctx.importan(/@aws-sdk\/client-cognito-identity-provider|aws-amplify|@aws-amplify\/auth|amazon-cognito-identity-js|aws-jwt-verify/)
  if (supaAuth.length) m.comp({ id: 'terceros:supabase-auth', capa: 'terceros', tipo: 'auth', nombre: 'Supabase Auth', proveedor: { id: 'supabase', nombre: 'Supabase', servicio: 'Supabase Auth', logo: logo('supabase') }, evidencia: supaAuth.slice(0, 3).map((a) => buscar(a, /\.auth\.\w+\(/)!), confianza: 'alta', estado: 'desconocido' })
  if (fbAuth.length) m.comp({ id: 'terceros:firebase-auth', capa: 'terceros', tipo: 'auth', nombre: 'Firebase Auth', proveedor: { id: 'firebase', nombre: 'Firebase', servicio: 'Firebase Authentication', logo: null }, evidencia: fbAuth.slice(0, 3).map((a) => buscar(a, /firebase\/auth|getAuth\(/)!), confianza: 'alta', estado: 'desconocido' })
  if (cognito.length) m.comp({ id: 'aws:cognito', capa: 'terceros', tipo: 'auth', nombre: 'Cognito', proveedor: { id: 'aws', nombre: 'AWS', servicio: 'Amazon Cognito', logo: null, aws: { servicio: AWS.cognito!.servicio, archivo: AWS.cognito!.archivo } }, evidencia: cognito.slice(0, 3).map((x) => x.ev), confianza: 'alta', estado: 'desconocido' })
  for (const [a, b] of [['terceros:supabase-auth', supaAuth], ['terceros:firebase-auth', fbAuth], ['aws:cognito', cognito.map((x) => x.a)]] as const) for (const f of b as Archivo[]) { const c = desde(f); if (c) m.unir({ de: c, a, protocolo: 'https', modo: 'sincrona', acceso: 'ambas', evidencia: [buscar(f, /\.auth\.\w+\(|getAuth\(|CognitoJwtVerifier\.create\(|\.verify\(|Cognito|Auth\./) ?? evArchivo(f.ruta)], confianza: 'alta', nota: tr('motor-arquitectura.nota.sesion') }) }
  if (internas.length && s.servidor) {
    m.comp({ id: 'servidor:auth', capa: 'servidor', tipo: 'auth', nombre: internas[0]!.nombre, tecnologia: internas.map((x) => x.nombre).join(' + '), padre: s.servidor, evidencia: internas.flatMap((x) => x.ev), confianza: 'alta' })
    m.unir({ de: s.servidor, a: 'servidor:auth', protocolo: 'interno', modo: 'sincrona', acceso: 'ambas', evidencia: internas[0]!.ev, confianza: 'alta' })
  }
  for (const id of ['terceros:clerk', 'terceros:auth0', 'terceros:kinde', 'terceros:workos', 'terceros:stack-auth']) if (m.hay(id) && m.hay('borde:middleware') && /clerk|auth0|kinde|withAuth|authMiddleware/i.test(m.get('borde:middleware')!.evidencia.map((e) => e.extracto).join(' ') + (ctx.codigo.find((a) => a.ruta.endsWith(m.get('borde:middleware')!.evidencia[0]!.archivo))?.texto ?? ''))) m.unir({ de: 'borde:middleware', a: id, protocolo: 'https', modo: 'sincrona', acceso: 'lectura', evidencia: m.get('borde:middleware')!.evidencia, confianza: 'media', nota: tr('motor-arquitectura.nota.verifica') })

  // ---------------------------------------------------------------- caché
  const redisDep = ctx.tieneDep(/^(redis|ioredis|@upstash\/redis|@vercel\/kv|redis-py|aioredis|github\.com\/redis\/go-redis.*|github\.com\/go-redis\/redis.*|predis\/predis|django-redis)$/)
  const redisImp = ctx.importan(/redis|ioredis|@upstash\/redis|@vercel\/kv/)
  const redisEnv = ['REDIS_URL', 'UPSTASH_REDIS_REST_URL', 'KV_URL', 'KV_REST_API_URL', 'REDIS_HOST', 'CACHE_URL'].filter((k) => ctx.envCodigo.has(k) || ctx.envEjemplo.has(k))
  if (redisDep || redisEnv.length) {
    const upstash = /upstash|vercel\/kv/.test(redisDep?.nombre ?? '') || redisEnv.some((k) => /UPSTASH|KV_/.test(k))
    m.comp({ id: 'datos:redis', capa: 'datos', tipo: 'cache', nombre: upstash ? 'Upstash Redis' : 'Redis', tecnologia: redisDep?.nombre, ...(upstash ? { proveedor: { id: 'upstash', nombre: 'Upstash', logo: null } } : {}), evidencia: [...redisImp.slice(0, 2).map((x) => x.ev), ...(redisDep ? [redisDep.ev] : []), ...redisEnv.flatMap((k) => evEnv(ctx, k).slice(0, 1))], confianza: redisImp.length ? 'alta' : 'media', secretos: redisEnv })
    for (const x of redisImp) { const c = desde(x.a); if (c) m.unir({ de: c, a: 'datos:redis', protocolo: upstash ? 'rest' : 'redis', modo: 'sincrona', acceso: 'ambas', evidencia: [buscar(x.a, /\.(get|set|setex|incr|expire|hget|hset|del|lpush|publish)\(/) ?? x.ev], confianza: 'alta' }) }
  }
  const memoria = ctx.tieneDep(/^(lru-cache|node-cache|keyv|cache-manager|quick-lru|@isaacs\/ttlcache|cachetools)$/)
  const nextCache = ctx.codigo.find((a) => /unstable_cache\(|['"]use cache['"]|export\s+const\s+revalidate\s*=|revalidateTag\(|next:\s*\{\s*revalidate/.test(a.texto))
  if (memoria || nextCache) {
    const ev = [...(memoria ? [memoria.ev] : []), ...(nextCache ? [buscar(nextCache, /unstable_cache\(|['"]use cache['"]|revalidate|revalidateTag\(/)!] : [])]
    m.comp({ id: 'datos:cache-memoria', capa: 'datos', tipo: 'cache', nombre: nextCache && !memoria ? tr('motor-arquitectura.cache_next') : tr('motor-arquitectura.cache_memoria'), tecnologia: memoria?.nombre ?? 'Data Cache / ISR', padre: s.servidor ?? undefined, evidencia: ev, confianza: 'alta' })
    if (s.servidor) m.unir({ de: s.servidor, a: 'datos:cache-memoria', protocolo: 'interno', modo: 'sincrona', acceso: 'ambas', evidencia: ev, confianza: 'alta' })
  }

  // ---------------------------------------------------------------- colas, workers y cron
  const colas: { nombre: string; ev: Evidencia }[] = []
  const workers: { nombre: string; ev: Evidencia; a: Archivo }[] = []
  for (const a of ctx.codigo) {
    for (const x of todas(a, /new\s+(Queue|Worker|QueueScheduler|FlowProducer)\s*(?:<[^>]*>)?\(\s*['"`]([\w:.-]+)['"`]/)) (x[1] === 'Worker' ? workers.push({ nombre: x[2]!, ev: evidencia(a, x.index!), a }) : colas.push({ nombre: x[2]!, ev: evidencia(a, x.index!) }))
    // BullMQ con el nombre en una variable (`new Worker<Payload>(name, handler, …)`), solo si el archivo importa bullmq/bull
    if (/from\s+['"](bullmq|bull)['"]|require\(\s*['"](bullmq|bull)['"]\)/.test(a.texto)) for (const x of todas(a, /new\s+(Worker|BullQueue|Queue)\s*(?:<[^>]*>)?\(\s*([a-zA-Z_$][\w$.]*)\s*,/)) (x[1] === 'Worker' ? workers.push({ nombre: x[2]!, ev: evidencia(a, x.index!), a }) : colas.push({ nombre: x[2]!, ev: evidencia(a, x.index!) }))
    for (const x of todas(a, /new\s+(?:Bull|BeeQueue|Queue)\(\s*['"`]([\w:.-]+)['"`]/)) colas.push({ nombre: x[1]!, ev: evidencia(a, x.index!) })
    for (const x of todas(a, /\b(\w+)\.process\(\s*(?:['"`]([\w:.-]+)['"`]\s*,)?\s*(?:\d+\s*,\s*)?(?:async\s*)?(?:\(|function|\w+\s*=>)/)) if (/queue|cola|bull/i.test(x[1]!)) workers.push({ nombre: x[2] ?? x[1]!, ev: evidencia(a, x.index!), a })
    // Celery, RQ, Dramatiq, Sidekiq, Laravel, pg-boss, graphile
    for (const x of todas(a, /^\s*@(?:\w+\.)?(task|shared_task|actor|job)\b(?:\([^)]*\))?\s*\n\s*(?:async\s+)?def\s+(\w+)/m)) workers.push({ nombre: x[2]!, ev: evidencia(a, x.index!), a })
    for (const x of todas(a, /include\s+Sidekiq::(?:Job|Worker)|class\s+(\w+)\s*<\s*ApplicationJob|class\s+(\w+)\s+implements\s+ShouldQueue/)) workers.push({ nombre: x[1] ?? x[2] ?? 'job', ev: evidencia(a, x.index!), a })
    for (const x of todas(a, /\b(?:boss|pgBoss)\.(?:work|send)\(\s*['"`]([\w:.-]+)['"`]/)) colas.push({ nombre: x[1]!, ev: evidencia(a, x.index!) })
  }
  const colaLib = ctx.tieneDep(/^(bullmq|bull|bee-queue|agenda|pg-boss|graphile-worker|celery|rq|dramatiq|huey|arq|sidekiq|good_job|solid_queue|resque|github\.com\/hibiken\/asynq)$/)
  const rabbit = ctx.tieneDep(/^(amqplib|amqp-connection-manager|pika|aio-pika|kombu|kafkajs|@confluentinc\/kafka-javascript|confluent-kafka|nats|github\.com\/rabbitmq\/amqp091-go)$/)
  const puzelCola = ctx.porRuta.get('servidor/base/cola.ts')
  if (colaLib || colas.length || workers.length || rabbit || puzelCola) {
    const broker = /^(bullmq|bull|bee-queue|sidekiq|rq|arq|github\.com\/hibiken\/asynq)$/.test(colaLib?.nombre ?? '') ? 'datos:redis' : /celery|dramatiq|kombu/.test(colaLib?.nombre ?? '') ? (rabbit || ctx.envEjemplo.has('CELERY_BROKER_URL') && /amqp/.test(ctx.envEjemplo.get('CELERY_BROKER_URL')!.extracto) ? 'datos:rabbitmq' : 'datos:redis') : /pg-boss|graphile|good_job|solid_queue/.test(colaLib?.nombre ?? '') || puzelCola ? 'base' : rabbit ? (/kafka/.test(rabbit.nombre) ? 'datos:kafka' : /nats/.test(rabbit.nombre) ? 'datos:nats' : 'datos:rabbitmq') : null
    if (broker && broker.startsWith('datos:') && broker !== 'datos:redis') m.comp({ id: broker, capa: 'datos', tipo: 'cola', nombre: broker === 'datos:kafka' ? 'Kafka' : broker === 'datos:nats' ? 'NATS' : 'RabbitMQ', tecnologia: rabbit?.nombre, evidencia: rabbit ? [rabbit.ev] : [], confianza: rabbit ? 'alta' : 'media' })
    if (broker === 'datos:redis' && !m.hay('datos:redis')) m.comp({ id: 'datos:redis', capa: 'datos', tipo: 'cola', nombre: 'Redis', tecnologia: tr('motor-arquitectura.broker', { nombre: colaLib?.nombre }), evidencia: colaLib ? [colaLib.ev] : [], confianza: 'media' })
    const nombre = puzelCola && !colaLib ? tr('motor-arquitectura.cola_puzel') : colaLib?.nombre ?? rabbit?.nombre ?? tr('motor-arquitectura.cola_sola')
    const idCola = 'datos:cola'
    if (!(broker && broker.startsWith('datos:') && broker !== 'datos:redis' && !colaLib)) m.comp({ id: idCola, capa: 'datos', tipo: 'cola', nombre: tr('motor-arquitectura.cola'), tecnologia: [nombre, broker === 'datos:redis' ? tr('motor-arquitectura.sobre_redis') : broker === 'base' ? tr('motor-arquitectura.sobre_base') : ''].filter(Boolean).join(' '), evidencia: [...colas.slice(0, 3).map((x) => x.ev), ...(colaLib ? [colaLib.ev] : []), ...(puzelCola ? [evidencia(puzelCola, 0)] : []), ...(!colas.length && !colaLib && !puzelCola ? workers.slice(0, 2).map((w) => w.ev) : [])], confianza: colas.length || colaLib || puzelCola ? 'alta' : 'media', detalle: { colas: [...new Set(colas.map((x) => x.nombre))] } })
    const destinoCola = m.hay(idCola) ? idCola : broker!
    if (broker && m.hay(broker) && destinoCola !== broker) m.unir({ de: idCola, a: broker, protocolo: broker === 'datos:redis' ? 'redis' : 'cola', modo: 'asincrona', acceso: 'ambas', evidencia: colaLib ? [colaLib.ev] : [], confianza: 'media' })
    // quién encola
    for (const a of ctx.codigo) {
      const enc = todas(a, /\b(\w*[qQ]ueue\w*|cola\w*|\w+_task|\w+)\.(add|addBulk|enqueue|delay|apply_async|send|perform_async|perform_later|dispatch|encolar|publish|sendToQueue)\s*\(/).find((x) => /queue|cola|task|job|delay|apply_async|perform|dispatch|sendToQueue|encolar/i.test(x[0]) && !(/\.(send|add|publish)\(/.test(x[0]) && !/queue|cola/i.test(x[1]!)))
      if (!enc) continue
      const c = desde(a)
      if (c && c !== destinoCola) m.unir({ de: c, a: destinoCola, protocolo: 'cola', modo: 'asincrona', acceso: 'escritura', evidencia: [evidencia(a, enc.index!)], confianza: 'alta', nota: enc[2] })
    }
    // los workers (en archivo/proceso aparte)
    const porArchivo = new Map<string, typeof workers>()
    for (const w of workers) porArchivo.set(w.a.ruta, [...(porArchivo.get(w.a.ruta) ?? []), w])
    const procesoWorker = workers.length || ctx.archivos.some((a) => /(^|\/)Procfile$/.test(a.ruta) && /^worker:/m.test(a.texto))
    if (procesoWorker || puzelCola) {
      const evW = [...workers.slice(0, 4).map((w) => w.ev), ...(puzelCola && !workers.length ? [buscar(puzelCola, /setInterval|setTimeout|export\s+(async\s+)?function/) ?? evidencia(puzelCola, 0)] : [])]
      const id = puzelCola && !workers.length ? 'servidor:worker' : 'servidor:worker'
      m.comp({ id, capa: 'servidor', tipo: 'worker', nombre: puzelCola && !workers.length ? tr('motor-arquitectura.trabajos_fondo') : 'Worker', tecnologia: colaLib?.nombre ?? (puzelCola ? tr('motor-arquitectura.cola_puzel_mismo') : undefined), ...(puzelCola && !workers.length ? { padre: s.servidor ?? undefined } : {}), evidencia: evW, confianza: 'alta', detalle: { tareas: workers.slice(0, 30).map((w) => ({ nombre: w.nombre })) } })
      m.unir({ de: destinoCola, a: id, protocolo: 'cola', modo: 'asincrona', acceso: 'lectura', evidencia: evW.slice(0, 2), confianza: 'alta', nota: tr('motor-arquitectura.nota.consume') })
      // el worker se conecta al broker (Redis de BullMQ/Sidekiq/RQ, RabbitMQ…) para sacar trabajos
      // (si un docker compose declara el worker, su depends_on ya dibuja esa línea con origen config)
      const composeWorker = ctx.archivos.some((f) => /(^|\/)(docker-)?compose[\w.-]*\.ya?ml$/.test(f.ruta) && /^\s{2,4}[\w-]*worker[\w-]*:\s*$/m.test(f.texto))
      if (broker && broker.startsWith('datos:') && m.hay(broker) && workers.length && !composeWorker) m.unir({ de: id, a: broker, protocolo: broker === 'datos:redis' ? 'redis' : 'cola', modo: 'asincrona', acceso: 'lectura', evidencia: evW.slice(0, 2), confianza: 'alta', nota: tr('motor-arquitectura.nota.saca') })
    }
  }
  // cron: node-cron, croner, APScheduler, celery beat, whenever, Laravel schedule, setInterval de servidor, vercel crons y GitHub Actions (en despliegue.ts)
  const tareas: { nombre: string; cada?: string; ev: Evidencia; a: Archivo }[] = []
  for (const a of ctx.codigo) {
    for (const x of todas(a, /\b(?:cron|nodeCron|schedule)\.schedule\(\s*['"`]([^'"`]+)['"`]|new\s+(?:Cron|CronJob)\(\s*['"`]([^'"`]+)['"`]|\bCron\(\s*['"`]([^'"`]+)['"`]|add_job\([^)]*trigger\s*=\s*['"](\w+)['"]|crontab\(([^)]*)\)|\$schedule->(\w+)\(|\bSchedule::(?:command|job|call|exec)\(\s*['"]?([^'",)]*)|schedules\.task\(\s*\{[^}]*cron\s*:\s*['"`]([^'"`]+)['"`]|\{\s*cron\s*:\s*['"`]([^'"`]+)['"`]\s*\}/)) {
      // Schedule::command('koel:scan')->daily(): la frecuencia es el método que sigue
      const laravelCada = x[7] !== undefined ? /->\s*(\w+)\(\s*(?:['"]([^'"]*)['"])?/.exec(a.texto.slice(x.index!, x.index! + 300)) : null
      const cada = [x[1], x[2], x[3], x[4], x[5] && `crontab(${x[5]})`, x[6], laravelCada ? laravelCada[2] ?? laravelCada[1] : undefined, x[8], x[9]].find(Boolean)
      if (x[7] !== undefined) { tareas.push({ nombre: /['"]([\w:.-]+)['"]/.exec(a.texto.slice(x.index!, x.index! + 160))?.[1] ?? 'schedule', cada, ev: evidencia(a, x.index!), a }); continue }
      tareas.push({ nombre: /def\s+(\w+)|const\s+(\w+)/.exec(a.texto.slice(x.index!, x.index! + 300))?.slice(1).find(Boolean) ?? a.ruta.split('/').pop()!.replace(/\.\w+$/, ''), cada, ev: evidencia(a, x.index!), a })
    }
    if (!esCliente(ctx, s, a)) for (const x of todas(a, /\bsetInterval\(\s*(?:async\s*)?(?:\([^)]*\)\s*=>|function|\w+)\s*[\s\S]{0,400}?,\s*([\d_]+(?:\s*\*\s*[\d_]+)*|[A-Z_]+)\s*\)/)) {
      if (/(^|\/)(components?|hooks?|ui)\//.test(a.ruta)) continue
      const ms = /^[\d_\s*]+$/.test(x[1]!) ? Function(`return ${x[1]!.replace(/_/g, '')}`)() as number : NaN
      tareas.push({ nombre: `setInterval · ${a.ruta.split('/').pop()}`, cada: Number.isFinite(ms) ? (ms >= 60000 ? `${Math.round(ms / 60000)} min` : `${Math.round(ms / 1000)} s`) : x[1], ev: evidencia(a, x.index!), a })
    }
  }
  const beat = ctx.codigo.find((a) => /beat_schedule\s*=|CELERY_BEAT_SCHEDULE/.test(a.texto))
  if (beat) tareas.push({ nombre: 'celery beat', ev: buscar(beat, /beat_schedule|CELERY_BEAT_SCHEDULE/)!, a: beat })
  if (tareas.length) {
    m.comp({ id: 'servidor:cron', capa: 'servidor', tipo: 'cron', nombre: tr('motor-arquitectura.tareas'), tecnologia: [...new Set(tareas.map((t) => (/setInterval/.test(t.nombre) ? 'setInterval' : t.ev.extracto.match(/cron|Cron|schedule|crontab|beat|add_job/)?.[0] ?? 'cron')))].join(' + '), ...(tareas.every((t) => /setInterval/.test(t.nombre)) && s.servidor ? { padre: s.servidor } : {}), evidencia: tareas.slice(0, 6).map((t) => t.ev), confianza: 'alta', detalle: { tareas: tareas.slice(0, 30).map((t) => ({ nombre: t.nombre, ...(t.cada ? { cada: t.cada } : {}) })) } })
  }

  // ---------------------------------------------------------------- terceros del catálogo
  const envLee = envDelCodigo(ctx)
  const laravel = !!ctx.tieneDep(/^laravel\/framework$/)
  for (const d of TERCEROS) {
    const deps = d.paquetes ? ctx.depsQue(d.paquetes) : []
    const imps = deps.flatMap((x) => ctx.importan(new RegExp(nombreImport(x.nombre).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'))))
    const envs = d.env ? [...new Set([...envLee.keys(), ...ctx.envEjemplo.keys()])].filter((k) => d.env!.test(k)) : []
    const doms = d.dominios ? ctx.codigo.flatMap((a) => { const x = buscar(a, d.dominios!); return x ? [{ a, ev: x }] : [] }) : []
    // uso por patrón de código (SMTP por la librería estándar, `new ChatGoogleGenerativeAI(`…)
    const usos = d.codigo ? ctx.codigo.flatMap((a) => { const x = buscar(a, d.codigo!); return x ? [{ a, ev: x }] : [] }) : []
    if (!deps.length && !envs.length && !doms.length && !usos.length) continue
    // Laravel: config/*.php trae env() de todos los drivers posibles (Stripe en services.php, Algolia en scout.php, los
    // proveedores de IA en ai.php…). Con solo eso —sin paquete, dominio ni uso fuera de config/, y con la variable vacía
    // en .env.example— no es un servicio de la app, salvo que .env.example lo elija (MAIL_MAILER=smtp, SCOUT_DRIVER=algolia…)
    if (laravel && !deps.length && !doms.length && !usos.length && !driverLaravel(ctx, d.id) && envs.every((k) => (envLee.get(k) ?? []).every((e) => /^config\/[\w-]+\.php$/.test(e.archivo)) && !/=\s*(?!null\b|""|'')\S/.test(ctx.envEjemplo.get(k)?.extracto ?? ''))) continue
    // un paquete solo instalado (sin import, sin variable, sin dominio) es señal débil
    const conf = imps.length || doms.length || usos.length ? 'alta' : envs.some((k) => envLee.has(k)) ? 'media' : 'baja'
    if (conf === 'baja' && !envs.length && deps.length && !d.capa?.startsWith('obs')) {
      // ej.: «googleapis» instalado sin usar Sheets: no se dibuja
      if (['google-sheets', 'smtp', 'github-api'].includes(d.id)) continue
    }
    const capa: Capa = d.capa ?? (d.tipo === 'auth' ? 'terceros' : 'terceros')
    const id = capa === 'observabilidad' ? `obs:${d.id}` : capa === 'datos' ? `datos:${d.id}` : `terceros:${d.id}`
    const secretos = envs.filter((k) => !/^(NEXT_PUBLIC|VITE|PUBLIC|EXPO_PUBLIC)_/.test(k) || /SECRET|PRIVATE|SERVICE_ROLE/.test(k))
    const estado: Componente['estado'] = o.deApp && ['resend', 'mercadopago'].includes(d.id) && !imps.length ? 'prueba' : envs.length || !d.env ? 'desconocido' : 'falta'
    const evEnvs = envs.slice(0, 3).flatMap((k) => [...(envLee.get(k) ?? []).slice(0, 1), ...(ctx.envEjemplo.has(k) && !envLee.has(k) ? [ctx.envEjemplo.get(k)!] : [])])
    m.comp({ id, capa, tipo: d.tipo, nombre: d.nombre, tecnologia: deps[0]?.nombre, proveedor: { id: d.proveedor ?? d.id, nombre: d.proveedor ? d.proveedor[0]!.toUpperCase() + d.proveedor.slice(1) : d.nombre, ...(d.servicio ? { servicio: d.servicio } : {}), logo: logo(d.logo ?? d.proveedor), ...(d.conexion ? { conexion: d.conexion } : {}) }, estado, evidencia: [...usos.slice(0, 2).map((x) => x.ev), ...imps.slice(0, 3).map((x) => x.ev), ...doms.slice(0, 2).map((x) => x.ev), ...evEnvs, ...deps.slice(0, 1).map((x) => x.ev)], confianza: conf, ...(secretos.length ? { secretos } : {}) })
    // quién lo llama
    const llamadores = new Map<string, Evidencia[]>()
    for (const x of [...imps.map((y) => ({ a: y.a, ev: y.ev })), ...doms, ...usos]) {
      const ll = d.llamadas ? buscar(x.a, d.llamadas) : null
      // la llamada está dentro de un trabajo de la cola (alTrabajar/Worker/process): la hace el worker, no la petición
      const c = (m.hay('servidor:worker') && dentroDeTrabajo(x.a, (ll ?? x.ev).linea) ? 'servidor:worker' : null) ?? desde(x.a)
      if (!c) continue
      llamadores.set(c, [...(llamadores.get(c) ?? []), ll ?? x.ev])
    }
    if (!llamadores.size && envs.some((k) => envLee.has(k))) {
      // lo llama quien lee la variable (una Edge Function, el worker…) o, si no se sabe, el servidor
      for (const e of envs.filter((k) => !/WEBHOOK|SIGNING|INBOUND/.test(k)).flatMap((k) => envLee.get(k) ?? []).slice(0, 4)) {
        const a = ctx.porRuta.get(e.archivo)
        const c = (a && desde(a)) ?? s.servidor
        if (c) llamadores.set(c, [...(llamadores.get(c) ?? []), e])
      }
    }
    for (const [c, evs] of llamadores) {
      const nota = evs.map((e) => d.llamadas?.exec(e.extracto)?.[0]?.replace(/\s*\($/, '')).find(Boolean)
      // por `fetch` a su dominio es HTTPS, no el SDK
      const porFetch = !imps.length && evs.every((e) => !d.llamadas?.test(e.extracto))
      m.unir({ de: c, a: id, protocolo: d.protocolo ?? (porFetch && doms.length ? 'https' : 'sdk'), modo: d.tipo === 'analitica' || d.tipo === 'errores' || d.tipo === 'metricas' || d.tipo === 'logs' || d.tipo === 'cola' ? 'asincrona' : 'sincrona', acceso: d.escribe ? 'escritura' : d.tipo === 'busqueda' || d.tipo === 'mapas' ? 'lectura' : 'ambas', evidencia: evs, confianza: 'alta', ...(nota ? { nota } : {}) })
    }
  }

  oauth(ctx, m, desde)
  firebase(ctx, m, desde)
  s3Compatible(ctx, m, desde)
  discoPorVariable(ctx, m, s, desde)
  apisExternas(ctx, m, desde)
  invocarFunciones(ctx, m, desde)

  // ---------------------------------------------------------------- tiempo real
  const ws = ctx.tieneDep(/^(ws|socket\.io|@fastify\/websocket|@hono\/node-ws|uWebSockets\.js|websockets|channels|python-socketio|flask-socketio|github\.com\/gorilla\/websocket|nhooyr\.io\/websocket|github\.com\/coder\/websocket|partykit|y-websocket|@hocuspocus\/server)$/)
  const wsCod = ctx.codigo.find((a) => !esCliente(ctx, s, a) && /new\s+WebSocketServer\(|new\s+Server\([^)]*\)[\s\S]{0,200}io\.on\(|\bio\.on\(\s*['"]connection|upgradeWebSocket\(|@app\.websocket\(|websocket\.Upgrader|\.ws\(\s*['"`]\/|Deno\.upgradeWebSocket|WebSocketPair|text\/event-stream|EventSourceResponse|StreamingResponse\([^)]*event-stream|ReadableStream\([\s\S]{0,300}?enqueue/.test(a.texto))
  if (ws || wsCod) {
    const sse = !!wsCod && /text\/event-stream|EventSourceResponse|event-stream/.test(wsCod.texto) && !ws
    const ev = [...(wsCod ? [buscar(wsCod, /new\s+WebSocketServer\(|io\.on\(|upgradeWebSocket\(|@app\.websocket\(|Upgrader|\.ws\(|WebSocketPair|text\/event-stream|EventSourceResponse|event-stream/)!] : []), ...(ws ? [ws.ev] : [])]
    m.comp({ id: 'servidor:ws', capa: 'servidor', tipo: 'tiempo-real', nombre: sse ? tr('motor-arquitectura.eventos') : tr('motor-arquitectura.tiempo_real'), tecnologia: sse ? 'Server-Sent Events' : ws?.nombre ?? 'WebSocket', padre: s.servidor ?? undefined, evidencia: ev, confianza: wsCod ? 'alta' : 'media' })
    if (m.hay('cliente:navegador')) m.unir({ de: 'cliente:navegador', a: 'servidor:ws', protocolo: sse ? 'sse' : 'websocket', modo: 'asincrona', acceso: sse ? 'lectura' : 'ambas', evidencia: ev, confianza: 'alta' })
  }
  const realtimeSupa = ctx.codigo.find((a) => /\.channel\(\s*['"`][^'"`]+['"`]\s*\)[\s\S]{0,200}\.on\(\s*['"`](postgres_changes|broadcast|presence)/.test(a.texto))
  if (realtimeSupa) {
    m.comp({ id: 'terceros:supabase-realtime', capa: 'terceros', tipo: 'tiempo-real', nombre: 'Supabase Realtime', proveedor: { id: 'supabase', nombre: 'Supabase', servicio: 'Realtime', logo: logo('supabase') }, evidencia: [buscar(realtimeSupa, /\.channel\(/)!], confianza: 'alta', estado: 'desconocido' })
    const c = desde(realtimeSupa)
    if (c) m.unir({ de: c, a: 'terceros:supabase-realtime', protocolo: 'websocket', modo: 'asincrona', acceso: 'lectura', evidencia: m.get('terceros:supabase-realtime')!.evidencia, confianza: 'alta' })
  }
  for (const id of ['terceros:pusher', 'terceros:ably', 'terceros:liveblocks']) if (m.hay(id) && m.hay('cliente:navegador')) m.unir({ de: 'cliente:navegador', a: id, protocolo: 'websocket', modo: 'asincrona', acceso: 'ambas', evidencia: m.get(id)!.evidencia.slice(0, 2), confianza: 'media' })

  // ---------------------------------------------------------------- archivos en disco del servidor
  const disco = ctx.codigo.filter((a) => !esCliente(ctx, s, a) && (/multer\(\s*\{[^}]*dest|diskStorage\(|createWriteStream\([^)]*(uploads?|subidas|archivos|media|files)|writeFile(Sync)?\([^)]*(uploads?|subidas|archivos|media|files)|MEDIA_ROOT\s*=|FileSystemStorage|move_uploaded_file|->store\(|has_one_attached|has_many_attached|UploadFile\b[\s\S]{0,300}(open|write)\(/.test(a.texto)))
  if (disco.length) {
    const ev = disco.slice(0, 3).map((a) => buscar(a, /multer|diskStorage|createWriteStream|writeFile|MEDIA_ROOT|FileSystemStorage|move_uploaded_file|->store\(|has_\w+_attached|UploadFile/)!)
    m.comp({ id: 'datos:disco', capa: 'datos', tipo: 'archivos', nombre: tr('motor-arquitectura.disco'), tecnologia: tr('motor-arquitectura.archivos_subidos'), evidencia: ev, confianza: 'alta' })
    for (const a of disco) { const c = desde(a); if (c) m.unir({ de: c, a: 'datos:disco', protocolo: 'archivo', modo: 'sincrona', acceso: 'ambas', evidencia: [buscar(a, /multer|diskStorage|createWriteStream|writeFile|MEDIA_ROOT|FileSystemStorage|move_uploaded_file|->store\(|has_\w+_attached|UploadFile/)!], confianza: 'alta' }) }
  }
  const supaStorage = ctx.codigo.filter((a) => /\.storage\s*\.\s*from\(\s*['"`]([\w-]+)['"`]\s*\)/.test(a.texto))
  if (supaStorage.length) {
    const buckets = [...new Set(supaStorage.flatMap((a) => todas(a, /\.storage\s*\.\s*from\(\s*['"`]([\w-]+)['"`]\s*\)/).map((x) => x[1]!)))]
    m.comp({ id: 'datos:supabase-storage', capa: 'datos', tipo: 'archivos', nombre: 'Supabase Storage', proveedor: { id: 'supabase', nombre: 'Supabase', servicio: 'Storage', logo: logo('supabase') }, evidencia: supaStorage.slice(0, 3).map((a) => buscar(a, /\.storage\s*\.\s*from\(/)!), confianza: 'alta', detalle: { recursos: buckets }, estado: 'desconocido' })
    for (const a of supaStorage) { const c = desde(a); if (c) m.unir({ de: c, a: 'datos:supabase-storage', protocolo: 'https', modo: 'sincrona', acceso: /\.(upload|remove|move)\(/.test(a.texto) ? 'escritura' : 'lectura', evidencia: [buscar(a, /\.storage\s*\.\s*from\(/)!], confianza: 'alta' }) }
  }
  const fbStorage = ctx.codigo.filter((a) => /from\s+['"]firebase\/storage['"]|getStorage\(/.test(a.texto))
  if (fbStorage.length) {
    m.comp({ id: 'datos:firebase-storage', capa: 'datos', tipo: 'archivos', nombre: 'Firebase Storage', proveedor: { id: 'firebase', nombre: 'Firebase', servicio: 'Cloud Storage for Firebase', logo: null }, evidencia: fbStorage.slice(0, 3).map((a) => buscar(a, /firebase\/storage|getStorage\(/)!), confianza: 'alta', estado: 'desconocido' })
    for (const a of fbStorage) { const c = desde(a); if (c) m.unir({ de: c, a: 'datos:firebase-storage', protocolo: 'https', modo: 'sincrona', acceso: 'ambas', evidencia: [buscar(a, /firebase\/storage|getStorage\(/)!], confianza: 'alta' }) }
  }

  // ---------------------------------------------------------------- observabilidad propia
  const logs = ctx.tieneDep(/^(pino|winston|bunyan|loguru|structlog|github\.com\/sirupsen\/logrus|go\.uber\.org\/zap|lograge)$/)
  const puzelMedir = ctx.porRuta.get('servidor/base/medir.ts') ?? ctx.porRuta.get('servidor/base/registro.ts')
  if ((logs || puzelMedir) && s.servidor) {
    const ev = [...(logs ? [logs.ev] : []), ...(puzelMedir ? [evidencia(puzelMedir, 0)] : [])]
    m.comp({ id: 'obs:logs', capa: 'observabilidad', tipo: 'logs', nombre: tr('motor-arquitectura.registros'), tecnologia: logs?.nombre ?? tr('motor-arquitectura.registro_puzel'), evidencia: ev, confianza: 'alta' })
    m.unir({ de: s.servidor, a: 'obs:logs', protocolo: 'interno', modo: 'asincrona', acceso: 'escritura', evidencia: ev, confianza: 'alta' })
  }

  // ---------------------------------------------------------------- AWS por SDK (con o sin IaC)
  aws(ctx, m, s, desde, senal)

  // ---------------------------------------------------------------- hostnames y ARNs de nubes/plataformas
  const fuentes = [...ctx.codigo, ...ctx.archivos.filter((a) => /(^|\/)\.env\.[\w.]+$|\.(ya?ml|toml|json)$/.test(a.ruta) && !/(^|\/)(package|tsconfig|composer)\.json$/.test(a.ruta))]
  for (const h of HOSTS) {
    for (const a of fuentes) {
      const x = buscar(a, h.re, /\.env\.|\.(ya?ml|toml|json)$/.test(a.ruta) ? 'config' : 'codigo')
      if (!x) continue
      senal(h.proveedor, x)
      const host = tapar(new RegExp(h.re.source).exec(a.texto)?.[0] ?? '')
      if (h.aws) {
        const def = AWS[h.aws]!
        const id = `aws:${h.aws}`
        m.comp({ id, capa: h.capa, tipo: h.tipo, nombre: h.nombre, proveedor: { id: 'aws', nombre: 'AWS', servicio: h.servicio, logo: null, aws: { servicio: def.servicio, archivo: def.archivo } }, evidencia: [x], confianza: 'media', origen: x.origen, estado: 'desconocido', detalle: { recursos: [host] } })
        const c = /\.env\.|\.(ya?ml|toml|json)$/.test(a.ruta) ? s.servidor : desde(a)
        if (c) m.unir({ de: c, a: id, protocolo: h.tipo === 'base' ? 'sql' : 'https', modo: 'sincrona', acceso: 'ambas', evidencia: [x], confianza: 'media', origen: x.origen })
      } else if (h.tipo === 'base' || h.tipo === 'cache' || h.tipo === 'archivos') {
        // la base/caché/archivos ya detectados se marcan con su proveedor real, solo si es el mismo motor (Firebase nunca es Postgres)
        const idPropio = h.motor === 'firestore' ? 'datos:firestore' : `datos:${h.proveedor}`
        const mismo = m.get(idPropio) ?? (h.motor === 'firebase' || h.motor === 'firestore' ? undefined : [...m.componentes.values()].find((c) => c.capa === 'datos' && c.tipo === h.tipo && (c.proveedor ? c.proveedor.id === h.proveedor : mismoMotor(c, h.motor))))
        let destino: string
        if (mismo) {
          mismo.proveedor ??= { id: h.proveedor, nombre: h.nombre, servicio: h.servicio, logo: logo(h.proveedor) }
          m.comp({ ...mismo, evidencia: [x], origen: x.origen })
          destino = mismo.id
        } else destino = m.comp({ id: idPropio, capa: 'datos', tipo: h.tipo, nombre: h.nombre, ...(h.motor === 'firebase' || h.motor === 'firestore' ? { tecnologia: `${h.servicio} (NoSQL)` } : {}), proveedor: { id: h.proveedor, nombre: h.nombre, servicio: h.servicio, logo: logo(h.proveedor) }, evidencia: [x], confianza: 'baja', origen: x.origen, estado: 'desconocido', detalle: { recursos: [host] } }).id
        // quién lo usa: en el código, el componente de ese archivo por HTTPS (REST de Supabase/Firebase); en un .env, el servidor por su protocolo
        const enConfig = /\.env\.|\.(ya?ml|toml|json)$/.test(a.ruta)
        const c = enConfig ? s.servidor : desde(a)
        const usoFetch = enConfig ? null : buscar(a, /\bfetch\(|\baxios\b|\$fetch\(|createClient\(|initializeApp\(/)
        const proto: Protocolo = enConfig ? (h.tipo === 'base' ? (/https?:\/\//.test(x.extracto) ? 'https' : 'sql') : h.tipo === 'cache' ? (/https:\/\//.test(x.extracto) ? 'rest' : 'redis') : 'https') : 'https'
        if (c && (enConfig || usoFetch)) m.unir({ de: c, a: destino, protocolo: proto, modo: 'sincrona', acceso: 'ambas', evidencia: [usoFetch && !enConfig ? (lineaUso(a, h.re) ?? x) : x], confianza: 'media', origen: x.origen })
      }
      break
    }
  }
  for (const a of fuentes) { const x = buscar(a, /\b[\w-]+\.firebaseapp\.com\b/); if (x) { senal('firebase', x); break } }
  for (const a of fuentes) for (const x of todas(a, /\barn:aws[\w-]*:([\w-]+):[\w-]*:(?:\d{12})?:[\w\-/:.*]+/)) {
    senal('aws', evidencia(a, x.index!, 'codigo'))
    const svc = ({ s3: 's3', sqs: 'sqs', sns: 'sns', lambda: 'lambda', dynamodb: 'dynamodb', rds: 'rds', events: 'eventbridge', states: 'stepfunctions', 'cognito-idp': 'cognito', secretsmanager: 'secretsmanager', ses: 'ses' } as Record<string, string>)[x[1]!]
    if (svc && AWS[svc]) awsComp(m, svc, recursoDeArn(x[0]), [evidencia(a, x.index!)], 'media')
  }

  // ---------------------------------------------------------------- webhooks entrantes
  const webhooks: Servicios['webhooks'] = []
  for (const c of s.cuerpos) {
    const cuerpo = c.a.texto.slice(c.ini, c.fin)
    const firma = /constructEvent(Async)?\(|webhooks\.(verify|unwrap|constructEvent)|verifyWebhook|validateWebhook|svix|Webhook\(\s*\w+\s*\)\.verify|x-signature|x-hub-signature|stripe-signature|createHmac\(|hmac\.(new|compare_digest)|timingSafeEqual|verify_webhook|validate_signature|X-Shopify-Hmac/i
    if (!/webhook|hook|notificacion|notifications?|ipn|callback\/pago|\/pagos?\/aviso/i.test(c.ruta.ruta) && !firma.test(cuerpo)) continue
    if (c.ruta.metodo === 'GET' || c.ruta.metodo === 'PAGE') continue
    const prov = TERCEROS.find((d) => new RegExp(d.id, 'i').test(c.ruta.ruta) || (d.llamadas && /webhooks/.test(d.llamadas.source) && new RegExp(`\\b${d.id}\\b`, 'i').test(cuerpo)))?.id ?? (/mercadopago|mp_|merchant_order/i.test(cuerpo + c.ruta.ruta) ? 'mercadopago' : /stripe/i.test(cuerpo) ? 'stripe' : null)
    const ver = firma.exec(cuerpo)
    const idem = /idempot|processed_?events?|eventos_procesados|event\.id[\s\S]{0,120}(findUnique|findFirst|exists|SELECT|upsert|ON CONFLICT|INSERT OR IGNORE)|(upsert|ON CONFLICT|INSERT OR IGNORE)[\s\S]{0,200}event\.?id|unique.*event_?id|yaProcesado|ya_procesado/i.exec(cuerpo)
    webhooks.push({ ruta: `${c.ruta.metodo} ${c.ruta.ruta}`, proveedor: prov, verifica: ver ? evidencia(c.a, c.ini + ver.index) : null, idempotente: idem ? evidencia(c.a, c.ini + idem.index) : null, ev: evidencia(c.a, c.ini), archivo: c.a.ruta })
    const idP = prov ? (m.hay(`terceros:${prov}`) ? `terceros:${prov}` : null) : null
    if (idP) m.unir({ de: idP, a: c.comp, protocolo: 'webhook', modo: 'asincrona', acceso: 'escritura', evidencia: [evidencia(c.a, c.ini)], confianza: 'alta', nota: `${c.ruta.metodo} ${c.ruta.ruta}` })
  }
  // la plantilla de Puzel recibe avisos de Mercado Pago en su base
  const mpBase = ctx.porRuta.get('servidor/base/mercadopago.ts')
  if (mpBase && m.hay('terceros:mercadopago') && s.servidor) {
    const x = buscar(mpBase, /webhook|notificacion|aviso/i)
    if (x) m.unir({ de: 'terceros:mercadopago', a: s.servidor, protocolo: 'webhook', modo: 'asincrona', acceso: 'escritura', evidencia: [x], confianza: 'media' })
  }
  return { webhooks, senalesNube }
}

// ---------------------------------------------------------------- AWS
const AWS_SDK: { svc: string; paquete: RegExp; cliente: RegExp; llamadas: RegExp; recurso: RegExp; env: RegExp; escribe: RegExp }[] = [
  { svc: 's3', paquete: /@aws-sdk\/client-s3|@aws-sdk\/lib-storage|@aws-sdk\/s3-request-presigner/, cliente: /new\s+S3Client\(|new\s+(?:AWS\.)?S3\(|boto3\.(client|resource)\(\s*['"]s3['"]|s3\.NewFromConfig/, llamadas: /(PutObject|GetObject|DeleteObject|ListObjectsV2|HeadObject|CopyObject|CreateMultipartUpload)Command|\.(upload_file|download_file|put_object|get_object|generate_presigned_url|upload_fileobj)\(|getSignedUrl\(|new\s+Upload\(/, recurso: /\bBucket\s*[:=]\s*(?:['"`]([\w.-]+)['"`]|(?:process\.env\.|env\.|os\.environ\[['"]|os\.getenv\(['"])([A-Z0-9_]+))/, env: /^(AWS_)?(S3_)?\w*BUCKET\w*$/, escribe: /Put|Delete|Copy|Multipart|upload|put_object/ },
  { svc: 'sqs', paquete: /@aws-sdk\/client-sqs|sqs-consumer|sqs-producer/, cliente: /new\s+SQSClient\(|new\s+(?:AWS\.)?SQS\(|boto3\.(client|resource)\(\s*['"]sqs['"]|sqs\.NewFromConfig|Consumer\.create\(/, llamadas: /(SendMessage|SendMessageBatch|ReceiveMessage|DeleteMessage)Command|\.(send_message|receive_message|delete_message)\(|Consumer\.create\(/, recurso: /\bQueueUrl\s*[:=]\s*(?:['"`]([^'"`]+)['"`]|(?:process\.env\.|env\.|os\.environ\[['"]|os\.getenv\(['"])([A-Z0-9_]+))|queueUrl\s*:\s*(?:['"`]([^'"`]+)['"`]|process\.env\.([A-Z0-9_]+))/, env: /^\w*QUEUE_URL\w*$|^\w*SQS\w*$/, escribe: /Send|send_message/ },
  { svc: 'lambda', paquete: /@aws-sdk\/client-lambda/, cliente: /new\s+LambdaClient\(|boto3\.client\(\s*['"]lambda['"]|\blambda\.NewFromConfig\(/, llamadas: /InvokeCommand|\.invoke\(/, recurso: /\bFunctionName\s*[:=]\s*(?:['"`]([\w:.-]+)['"`]|(?:process\.env\.|os\.environ\[['"])([A-Z0-9_]+))/, env: /^\w*(LAMBDA|FUNCTION)_(NAME|ARN)\w*$/, escribe: /Invoke|invoke/ },
  { svc: 'dynamodb', paquete: /@aws-sdk\/client-dynamodb|@aws-sdk\/lib-dynamodb|dynamoose|electrodb/, cliente: /new\s+DynamoDBClient\(|DynamoDBDocumentClient\.from\(|new\s+(?:AWS\.)?DynamoDB(\.DocumentClient)?\(|boto3\.(client|resource)\(\s*['"]dynamodb['"]|dynamodb\.NewFromConfig/, llamadas: /(PutItem|GetItem|Query|Scan|UpdateItem|DeleteItem|Put|Get|Update|Delete|BatchWrite|TransactWrite)(Item)?Command|\.(put_item|get_item|query|scan|update_item)\(/, recurso: /\bTableName\s*[:=]\s*(?:['"`]([\w.-]+)['"`]|(?:process\.env\.|env\.|os\.environ\[['"]|os\.getenv\(['"])([A-Z0-9_]+))|\.Table\(\s*['"]([\w.-]+)['"]/, env: /^\w*(DYNAMO\w*TABLE|TABLE_NAME)\w*$/, escribe: /Put|Update|Delete|BatchWrite|TransactWrite|put_item|update_item/ },
  { svc: 'ses', paquete: /@aws-sdk\/client-ses|@aws-sdk\/client-sesv2/, cliente: /new\s+SES(v2)?Client\(|new\s+(?:AWS\.)?SES\(|boto3\.client\(\s*['"]ses(v2)?['"]|\bsesv2?\.NewFromConfig\(|&sesv2?\.SendEmailInput\{/, llamadas: /Send(Raw|Templated)?EmailCommand|\.send_email\(|&sesv2?\.SendEmailInput\{|\.SendEmail\(\s*ctx/, recurso: /\bSource\s*:\s*['"`]([^'"`]+)['"`]|FromEmailAddress\s*:\s*['"`]([^'"`]+)['"`]/, env: /^\w*SES\w*$/, escribe: /Send|send_email/ },
  { svc: 'sns', paquete: /@aws-sdk\/client-sns/, cliente: /new\s+SNSClient\(|boto3\.client\(\s*['"]sns['"]|\bsns\.NewFromConfig\(/, llamadas: /PublishCommand|\.publish\(/, recurso: /\bTopicArn\s*[:=]\s*(?:['"`]([^'"`]+)['"`]|(?:process\.env\.|os\.environ\[['"])([A-Z0-9_]+))/, env: /^\w*TOPIC_ARN\w*$|^\w*SNS\w*$/, escribe: /Publish|publish/ },
  { svc: 'eventbridge', paquete: /@aws-sdk\/client-eventbridge/, cliente: /new\s+EventBridgeClient\(|boto3\.client\(\s*['"]events['"]/, llamadas: /PutEventsCommand|\.put_events\(/, recurso: /\bEventBusName\s*[:=]\s*(?:['"`]([^'"`]+)['"`]|process\.env\.([A-Z0-9_]+))/, env: /^\w*EVENT_BUS\w*$/, escribe: /Put|put_events/ },
  { svc: 'stepfunctions', paquete: /@aws-sdk\/client-sfn/, cliente: /new\s+SFNClient\(|boto3\.client\(\s*['"]stepfunctions['"]/, llamadas: /StartExecutionCommand|\.start_execution\(/, recurso: /\bstateMachineArn\s*[:=]\s*(?:['"`]([^'"`]+)['"`]|process\.env\.([A-Z0-9_]+))/, env: /^\w*STATE_MACHINE\w*$/, escribe: /Start|start_execution/ },
  { svc: 'cognito', paquete: /@aws-sdk\/client-cognito-identity-provider/, cliente: /new\s+CognitoIdentityProviderClient\(|boto3\.client\(\s*['"]cognito-idp['"]|\bcognitoidentityprovider\.NewFromConfig\(|CognitoJwtVerifier\.create\(/, llamadas: /(InitiateAuth|SignUp|AdminCreateUser|GetUser)Command|\.(initiate_auth|sign_up|admin_get_user)\(/, recurso: /\b[Uu]serPoolId\s*[:=]\s*(?:['"`]([^'"`]+)['"`]|(?:process\.env\.|os\.environ\[['"])([A-Z0-9_]+))/, env: /^\w*(USER_POOL|COGNITO)\w*$/, escribe: /SignUp|Create/ },
  { svc: 'secretsmanager', paquete: /@aws-sdk\/client-secrets-manager/, cliente: /new\s+SecretsManagerClient\(|boto3\.client\(\s*['"]secretsmanager['"]|\bsecretsmanager\.NewFromConfig\(/, llamadas: /GetSecretValueCommand|\.get_secret_value\(/, recurso: /\bSecretId\s*[:=]\s*(?:['"`]([^'"`]+)['"`]|process\.env\.([A-Z0-9_]+))/, env: /^\w*SECRET_(ID|NAME|ARN)$/, escribe: /^$/ },
  { svc: 'bedrock', paquete: /@aws-sdk\/client-bedrock-runtime|@ai-sdk\/amazon-bedrock/, cliente: /new\s+BedrockRuntimeClient\(|boto3\.client\(\s*['"]bedrock-runtime['"]|createAmazonBedrock|bedrock\(/, llamadas: /(InvokeModel|Converse)(WithResponseStream)?Command|\.(invoke_model|converse)\(/, recurso: /\bmodelId\s*[:=]\s*['"`]([^'"`]+)['"`]/, env: /^\w*BEDROCK\w*$/, escribe: /^$/ },
  { svc: 'rds', paquete: /@aws-sdk\/client-rds-data|@aws-sdk\/rds-signer/, cliente: /new\s+RDSDataClient\(|new\s+Signer\(/, llamadas: /ExecuteStatementCommand|getAuthToken\(/, recurso: /\b(?:resourceArn|database)\s*:\s*(?:['"`]([^'"`]+)['"`]|process\.env\.([A-Z0-9_]+))/, env: /^\w*(RDS|DB_CLUSTER)\w*$/, escribe: /Execute/ },
  { svc: 'elasticache', paquete: /@aws-sdk\/client-elasticache/, cliente: /new\s+ElastiCacheClient\(/, llamadas: /Command/, recurso: /CacheClusterId\s*:\s*['"`]([^'"`]+)['"`]/, env: /^\w*ELASTICACHE\w*$/, escribe: /^$/ },
]
/** ¿la línea cae dentro del cuerpo de un manejador de trabajos (`alTrabajar('x', async () => {…})`, `new Worker(n, async (job) => {…})`, `queue.process(…)`)? */
export function dentroDeTrabajo(a: Archivo, linea: number): boolean {
  if (!linea) return false
  const lineas = a.texto.split('\n')
  const pos = lineas.slice(0, linea - 1).reduce((n, l) => n + l.length + 1, 0)
  let ini = -1
  for (const x of todas(a, /\balTrabajar\(|\bnew\s+Worker\s*(?:<[^>]*>)?\(|\.process\(\s*(?:['"`][^'"`]*['"`]\s*,\s*)?(?:\d+\s*,\s*)?(?:async\s*)?\(|\bperform(?:_later|_async)?\s*\(|\bhandle\(\s*\)\s*(?::\s*\w+)?\s*\{/)) if (x.index! < pos) ini = x.index!
  if (ini < 0) return false
  // profundidad de paréntesis/llaves desde el inicio del manejador hasta la línea: si sigue abierto, está dentro
  let prof = 0
  for (let i = ini; i < pos; i++) { const ch = a.texto[i]; if (ch === '(' || ch === '{') prof++; else if (ch === ')' || ch === '}') prof-- }
  return prof > 0
}
/** ¿la base ya detectada es del motor de este hostname? (sin motor conocido en ninguno de los dos, sí) */
function mismoMotor(c: Componente, motor: string | undefined): boolean {
  if (!motor) return true
  const t = `${c.id} ${c.nombre} ${c.tecnologia ?? ''}`.toLowerCase()
  const MOTORES: Record<string, RegExp> = { postgres: /postgres|\bpg\b|psql|supabase|neon/, mysql: /mysql|mariadb|planetscale/, sqlite: /sqlite|libsql|turso|\bd1\b/, mongo: /mongo/ }
  const suyo = MOTORES[motor]
  if (suyo?.test(t)) return true
  return !Object.entries(MOTORES).some(([k, re]) => k !== motor && re.test(t)) && !/firebase|firestore|dynamo|redis/.test(t)
}
/** la línea donde se USA la constante con el hostname (fetch(`${API}/…`)), si se ve en el mismo archivo */
function lineaUso(a: Archivo, re: RegExp): Evidencia | null {
  const def = new RegExp(`\\b(?:const|let|var)\\s+(\\w+)\\s*=\\s*['"\`][^'"\`]*(?:${re.source})`).exec(a.texto)
  if (!def) return null
  return buscar(a, new RegExp(`\\b(?:fetch|\\$fetch|axios(?:\\.\\w+)?)\\(\\s*[^;\\n]{0,80}?\\b${def[1]}\\b`))
}
const recursoDeArn = (arn: string) => arn.split(/[:/]/).filter(Boolean).pop()!.replace(/\*$/, '') || null
function awsComp(m: Modelo, svc: string, recurso: string | null, ev: Evidencia[], conf: 'alta' | 'media' | 'baja', origen: 'codigo' | 'config' = 'codigo') {
  const def = AWS[svc]!
  const TIPO: Record<string, [TipoComponente, Capa]> = { s3: ['archivos', 'datos'], sqs: ['cola', 'datos'], lambda: ['funcion', 'servidor'], dynamodb: ['base', 'datos'], ses: ['correo', 'terceros'], sns: ['cola', 'datos'], eventbridge: ['cola', 'datos'], stepfunctions: ['worker', 'servidor'], cognito: ['auth', 'terceros'], secretsmanager: ['tercero', 'nube'] as unknown as [TipoComponente, Capa], bedrock: ['ia', 'terceros'], rds: ['base', 'datos'], elasticache: ['cache', 'datos'], apigateway: ['api', 'borde'], cloudfront: ['cdn', 'borde'], ecs: ['api', 'servidor'], ec2: ['api', 'servidor'], opensearch: ['busqueda', 'datos'] }
  const [tipo, capa] = TIPO[svc] ?? ['nube', 'terceros']
  const id = recurso && !/^[A-Z0-9_]+$/.test(recurso) ? `aws:${svc}:${recurso.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').slice(0, 60)}` : `aws:${svc}`
  return m.comp({ id, capa: capa === ('nube' as Capa) ? 'terceros' : capa, tipo, nombre: recurso && !/^[A-Z0-9_]+$/.test(recurso) ? `${def.servicio.replace(/^(Amazon|AWS) /, '')} · ${recurso}` : def.servicio.replace(/^(Amazon|AWS) /, ''), proveedor: { id: 'aws', nombre: 'AWS', servicio: def.servicio, logo: null, aws: { servicio: def.servicio, archivo: def.archivo } }, evidencia: ev, confianza: conf, origen, estado: 'desconocido', ...(recurso ? { detalle: { recursos: [recurso] } } : {}) })
}
function aws(ctx: Ctx, m: Modelo, s: Servir, desde: (a: Archivo) => string | null, senal: (p: string, e: Evidencia) => void) {
  const region = ['AWS_REGION', 'AWS_DEFAULT_REGION', 'REGION'].find((k) => ctx.envCodigo.has(k) || ctx.envEjemplo.has(k))
  for (const d of AWS_SDK) {
    const usan = ctx.codigo.filter((a) => d.cliente.test(a.texto) || (d.paquete.test(a.texto) && d.llamadas.test(a.texto)))
    for (const a of usan) {
      const ev = buscar(a, d.cliente) ?? buscar(a, d.llamadas)!
      senal('aws', ev)
      const recursos = todas(a, d.recurso).map((x) => ({ nombre: x.slice(1).find(Boolean)!, ev: evidencia(a, x.index!) }))
      const c = desde(a)
      const lista = recursos.length ? recursos : [{ nombre: null as string | null, ev }]
      for (const r of lista) {
        // nombre por variable de entorno: BUCKET_NAME → se muestra la variable (el valor no se lee)
        const comp = awsComp(m, d.svc, r.nombre, [r.ev, ev, ...(r.nombre && /^[A-Z0-9_]+$/.test(r.nombre) ? evEnv(ctx, r.nombre) : []), ...(region ? evEnv(ctx, region).slice(0, 1) : [])], 'alta')
        if (r.nombre && /^[A-Z0-9_]+$/.test(r.nombre)) comp.secretos = [...new Set([...(comp.secretos ?? []), r.nombre])]
        const ll = buscar(a, d.llamadas)
        if (c) m.unir({ de: c, a: comp.id, protocolo: 'sdk', modo: d.svc === 'sqs' || d.svc === 'sns' || d.svc === 'eventbridge' ? 'asincrona' : 'sincrona', acceso: ll && d.escribe.test(ll.extracto) ? (/Get|Receive|get_|receive_|Query|Scan/.test(ll.extracto) ? 'ambas' : 'escritura') : 'lectura', evidencia: [ll ?? ev], confianza: 'alta', nota: ll ? (new RegExp(d.llamadas.source).exec(ll.extracto)?.[0] ?? undefined) : undefined })
      }
    }
    // variables tipo *_BUCKET / *_QUEUE_URL sin SDK a la vista
    if (!usan.length) for (const k of [...ctx.envEjemplo.keys(), ...ctx.envCodigo.keys()].filter((k) => d.env.test(k) && !/^(NEXT_PUBLIC|VITE)_/.test(k))) {
      if (d.svc === 'ses' || d.svc === 'sns' || d.svc === 'rds' || d.svc === 'elasticache') continue
      if (!ctx.deps.has('@aws-sdk/client-s3') && d.svc === 's3' && !ctx.envEjemplo.has('AWS_REGION') && !ctx.envCodigo.has('AWS_REGION') && !ctx.tieneDep(/aws|boto3/)) continue
      senal('aws', evEnv(ctx, k)[0]!)
    }
  }
  // AWS v2 (aws-sdk) y boto3 sin cliente reconocido
  for (const d of ctx.depsQue(/^(aws-sdk|boto3|github\.com\/aws\/aws-sdk-go(-v2)?.*|aws\/aws-sdk-php|aws-sdk-\w+)$/)) senal('aws', d.ev)
  for (const k of ['AWS_ACCESS_KEY_ID', 'AWS_REGION', 'AWS_DEFAULT_REGION', 'AWS_PROFILE']) for (const e of evEnv(ctx, k).slice(0, 1)) senal('aws', e)
  void s
}

const IMPORT_PY: Record<string, string> = { 'python-telegram-bot': 'telegram', 'google-generativeai': 'google.generativeai', 'google-genai': 'google.genai', 'psycopg2-binary': 'psycopg2', 'sentry-sdk': 'sentry_sdk' }
/** cómo se importa un paquete (Go: la ruta del módulo; Python: con _ en vez de -) */
const nombreImport = (n: string) => IMPORT_PY[n] ?? n

// ---------------------------------------------------------------- variables de entorno que lee el código (también `Deno.env.get("X")`, que contexto no ve)
const envCache = new WeakMap<Ctx, Map<string, Evidencia[]>>()
export function envDelCodigo(ctx: Ctx): Map<string, Evidencia[]> {
  const ya = envCache.get(ctx)
  if (ya) return ya
  const out = new Map([...ctx.envCodigo].map(([k, v]) => [k, [...v]]))
  for (const a of ctx.codigo) for (const x of todas(a, /\bDeno\.env\.get\(\s*['"`]([A-Z][A-Z0-9_]{1,80})['"`]/)) {
    const xs = out.get(x[1]!) ?? []
    if (xs.length < 6 && !xs.some((e) => e.archivo === a.ruta && e.linea === evidencia(a, x.index!).linea)) xs.push(evidencia(a, x.index!))
    out.set(x[1]!, xs)
  }
  envCache.set(ctx, out)
  return out
}

// ---------------------------------------------------------------- Edge Functions de Supabase (supabase/functions/<nombre>/index.ts)
const RE_FN_SUPA = /^(?:.*\/)?supabase\/functions\/([\w-]+)\/index\.(?:ts|js|mts|tsx)$/
export function funcionesSupabase(ctx: Ctx, m: Modelo): void {
  const fns = ctx.codigo.flatMap((a) => { const n = RE_FN_SUPA.exec(a.ruta)?.[1]; return n && !n.startsWith('_') ? [{ n, a }] : [] })
  if (!fns.length) return
  const conf = ctx.archivos.find((a) => /(^|\/)supabase\/config\.toml$/.test(a.ruta))
  const ev = [
    ...fns.slice(0, 3).map(({ a }) => buscar(a, /\bDeno\.serve\(|\bserve\(|export\s+default/) ?? evArchivo(a.ruta)),
    ...(conf ? todas(conf, /^\[functions\.([\w-]+)\]/m).slice(0, 2).map((x) => evidencia(conf, x.index!, 'config')) : []),
  ]
  m.comp({ id: 'servidor:supabase-functions', capa: 'servidor', tipo: 'funcion', nombre: 'Edge Functions', tecnologia: 'Supabase Edge Functions (Deno)', proveedor: { id: 'supabase', nombre: 'Supabase', servicio: 'Edge Functions', logo: logo('supabase') }, evidencia: ev, confianza: 'alta', estado: 'desconocido', detalle: { recursos: fns.map((x) => x.n) } })
}
/** Laravel: ¿.env.example elige este servicio como driver? (MAIL_MAILER=smtp, BROADCAST_CONNECTION=pusher, SCOUT_DRIVER=algolia…) */
function driverLaravel(ctx: Ctx, id: string): boolean {
  for (const k of ['MAIL_MAILER', 'MAIL_DRIVER', 'BROADCAST_CONNECTION', 'BROADCAST_DRIVER', 'SCOUT_DRIVER', 'QUEUE_CONNECTION', 'CACHE_STORE', 'CACHE_DRIVER', 'FILESYSTEM_DISK', 'FILESYSTEM_DRIVER', 'SESSION_DRIVER', 'LOG_CHANNEL']) {
    const v = /=\s*['"]?([\w-]+)/.exec(ctx.envEjemplo.get(k)?.extracto ?? '')?.[1]?.toLowerCase()
    if (v && (v === id || id.startsWith(`${v}-`))) return true
  }
  return false
}
/** quién invoca las Edge Functions (`supabase.functions.invoke('x')` o `/functions/v1/x`) y qué webhooks entran por ellas */
function invocarFunciones(ctx: Ctx, m: Modelo, desde: (a: Archivo) => string | null): void {
  const id = 'servidor:supabase-functions'
  if (!m.hay(id)) return
  for (const a of ctx.codigo) {
    if (RE_FN_SUPA.test(a.ruta) || /(^|\/)supabase\/functions\//.test(a.ruta)) continue
    const x = buscar(a, /\.functions\s*\.\s*invoke\s*(?:<[^>]*>)?\(|\/functions\/v1\/[\w-]+['"`]?\s*,|fetch\([^)]*\/functions\/v1\//)
    if (!x) continue
    const c = desde(a)
    if (c) m.unir({ de: c, a: id, protocolo: 'https', modo: 'sincrona', acceso: 'ambas', evidencia: [x], confianza: 'alta', nota: 'functions.invoke' })
  }
  // una función que se llama como un tercero (supabase/functions/postmark) y lee su firma/credencial: webhook ENTRANTE
  for (const a of ctx.codigo) {
    const n = RE_FN_SUPA.exec(a.ruta)?.[1]
    if (!n) continue
    const d = TERCEROS.find((t) => t.id === n.toLowerCase() || n.toLowerCase().startsWith(`${t.id}-`) || n.toLowerCase().startsWith(`${t.id}_`) || n.toLowerCase().endsWith(`-${t.id}`) || n.toLowerCase().endsWith(`_${t.id}`))
    if (!d) continue
    const serve = buscar(a, /\bDeno\.serve\(|\bserve\(/)
    const huella = buscar(a, new RegExp(`${d.id}[\\w-]*(?:webhook|WEBHOOK)|(?:webhook|WEBHOOK)[\\w-]*${d.id}|${d.env?.source.replace(/^\^\(?|\)?\$$/g, '') ?? d.id}`, 'i')) ?? buscar(a, new RegExp(d.id, 'i'))
    if (!serve || !huella) continue
    const idT = `terceros:${d.id}`
    m.comp({ id: idT, capa: d.capa ?? 'terceros', tipo: d.tipo, nombre: d.nombre, proveedor: { id: d.proveedor ?? d.id, nombre: d.nombre, logo: logo(d.logo), ...(d.conexion ? { conexion: d.conexion } : {}) }, evidencia: [huella], confianza: 'alta', estado: 'desconocido' })
    m.unir({ de: idT, a: id, protocolo: 'webhook', modo: 'asincrona', acceso: 'escritura', evidencia: [serve, huella], confianza: 'alta', nota: `webhook entrante → ${n}` })
  }
}

// ---------------------------------------------------------------- «Entrar con Google/GitHub…» (OAuth externo), por librería, patrón o dominio
const OAUTH = ['google', 'github', 'discord', 'apple', 'facebook', 'twitter', 'microsoft', 'gitlab', 'linkedin', 'slack', 'spotify', 'twitch', 'auth0'] as const
const NOMBRE_OAUTH: Record<string, string> = { google: 'Google', github: 'GitHub', gitlab: 'GitLab', linkedin: 'LinkedIn' }
export const RE_OAUTH: [RegExp, string | null][] = [
  [/(?:next-auth|@auth\/core|@auth\/[\w-]+)\/providers\/(\w+)/, null],
  [/providers\s*:\s*\[[^\]]*?\b(Google|GitHub|Github|Discord|Apple|Facebook|Twitter|Auth0|GitLab|Gitlab|LinkedIn|Slack|Spotify|Twitch|AzureAD|MicrosoftEntraID)(?:Provider)?\s*\(/, null],
  [/['"]passport-(google|github|facebook|twitter|discord|apple|microsoft|gitlab|linkedin)[\w-]*['"]/, null],
  [/['"](?:@coji\/)?remix-auth-(google|github|discord|facebook|microsoft|gitlab)['"]/, null],
  [/\bdefineOAuth(\w+?)EventHandler\(/, null],
  [/\bsocialProviders\s*:\s*\{[\s\S]{0,400}?\b(google|github|discord|apple|facebook|twitter|microsoft|gitlab)\s*:\s*\{/, null],
  [/\bsignInWithOAuth\(\s*\{\s*provider\s*:\s*['"](\w+)['"]/, null],
  [/\boauth\.register\(\s*(?:name\s*=\s*)?['"](\w+)['"]/, null],
  [/social_core\.backends\.(google|github|facebook|twitter|apple|gitlab)/, null],
  [/allauth\.socialaccount\.providers\.(google|github|facebook|twitter|apple|gitlab|discord|microsoft)/, null],
  [/Socialite::driver\(\s*['"](\w+)['"]/, null],
  [/markbates\/goth\/providers\/(\w+)/, null],
  [/golang\.org\/x\/oauth2\/(google|github|facebook|microsoft|gitlab)/, null],
  [/^\s*provider\s+:(google_oauth2|github|facebook|twitter|apple)/m, null],
  [/['"]google-auth-library['"]|\bfrom\s+google\.oauth2\s+import|\bgoogle_auth_oauthlib\b/, 'google'],
  [/oauth2\.googleapis\.com|accounts\.google\.com\/o\/oauth2|www\.googleapis\.com\/oauth2/, 'google'],
  [/github\.com\/login\/oauth/, 'github'],
  [/['"]apple-signin-auth['"]|appleid\.apple\.com\/auth/, 'apple'],
  [/graph\.facebook\.com\/(?:v[\d.]+\/)?me\b/, 'facebook'],
]
export const normOAuth = (p: string): string | null => {
  const x = p.toLowerCase().replace(/_oauth2$|oauth20?$/, '')
  const y = x === 'azuread' || x === 'microsoftentraid' || x === 'azure' ? 'microsoft' : x
  return (OAUTH as readonly string[]).includes(y) ? y : null
}
function oauth(ctx: Ctx, m: Modelo, desde: (a: Archivo) => string | null): void {
  const vistos = new Map<string, { a: Archivo; ev: Evidencia; supa: boolean }[]>()
  for (const a of ctx.codigo) for (const [re, fijo] of RE_OAUTH) for (const x of todas(a, re)) {
    const p = fijo ?? normOAuth(x[1] ?? '')
    if (!p) continue
    const xs = vistos.get(p) ?? []
    const ev = evidencia(a, x.index! + (x[0].length - x[0].trimStart().length))
    if (xs.length < 8 && !xs.some((y) => y.ev.archivo === ev.archivo && y.ev.linea === ev.linea)) xs.push({ a, ev, supa: /signInWithOAuth/.test(x[0]) })
    vistos.set(p, xs)
  }
  for (const [p, xs] of vistos) {
    const nombre = NOMBRE_OAUTH[p] ?? p[0]!.toUpperCase() + p.slice(1)
    const id = `terceros:oauth-${p}`
    const def = TERCEROS.find((d) => d.id === `oauth-${p}`)
    m.comp({ id, capa: 'terceros', tipo: 'auth', nombre: def?.nombre ?? `OAuth ${nombre}`, proveedor: { id: p, nombre, servicio: def?.servicio ?? `${nombre} OAuth 2.0`, logo: logo(p) }, evidencia: xs.slice(0, 3).map((x) => x.ev), confianza: 'alta', estado: 'desconocido' })
    for (const x of xs) {
      const de = x.supa && m.hay('terceros:supabase-auth') ? 'terceros:supabase-auth' : desde(x.a)
      if (de) m.unir({ de, a: id, protocolo: 'https', modo: 'sincrona', acceso: 'lectura', evidencia: [x.ev], confianza: 'alta', nota: 'OAuth 2.0' })
    }
  }
}

// ---------------------------------------------------------------- Firebase: Firestore y Realtime Database son bases propias (no Postgres)
function firebase(ctx: Ctx, m: Modelo, desde: (a: Archivo) => string | null): void {
  const casos: [string, string, string, RegExp][] = [
    ['datos:firestore', 'Cloud Firestore', 'Cloud Firestore', /from\s+['"]firebase\/firestore(?:\/lite)?['"]|['"]firebase-admin\/firestore['"]|\bgetFirestore\(|\badmin\.firestore\(\)|from\s+google\.cloud\s+import\s+firestore|cloud\.google\.com\/go\/firestore|\bfirebase_admin\s+import\s+firestore/],
    ['datos:firebase', 'Firebase Realtime Database', 'Firebase Realtime Database', /from\s+['"]firebase\/database['"]|['"]firebase-admin\/database['"]|\badmin\.database\(\)|\bfirebase_admin\s+import\s+db\b/],
  ]
  for (const [id, nombre, servicio, re] of casos) {
    const usan = ctx.codigo.filter((a) => re.test(a.texto))
    if (!usan.length) continue
    m.comp({ id, capa: 'datos', tipo: 'base', nombre, tecnologia: `${servicio} (NoSQL)`, proveedor: { id: 'firebase', nombre: 'Firebase', servicio, logo: logo('firebase') }, evidencia: usan.slice(0, 3).map((a) => buscar(a, re)!), confianza: 'alta', estado: 'desconocido' })
    for (const a of usan) {
      const c = desde(a)
      const esc = /\b(setDoc|addDoc|updateDoc|deleteDoc|set|push|update|remove)\(/.test(a.texto)
      if (c) m.unir({ de: c, a: id, protocolo: 'sdk', modo: 'sincrona', acceso: esc ? 'ambas' : 'lectura', evidencia: [buscar(a, re)!], confianza: 'alta' })
    }
  }
}

// ---------------------------------------------------------------- almacenamiento S3-compatible por `fetch` firmado (SigV4 a mano: Tigris, R2, Spaces…)
const S3_COMPAT: [RegExp, string, string][] = [
  [/tigris\.dev|t3\.storage\.dev/, 'tigris', 'Tigris'],
  [/r2\.cloudflarestorage\.com/, 'cloudflare', 'Cloudflare R2'],
  [/digitaloceanspaces\.com/, 'digitalocean', 'DigitalOcean Spaces'],
  [/backblazeb2\.com/, 'backblaze', 'Backblaze B2'],
  [/wasabisys\.com/, 'wasabi', 'Wasabi'],
  [/storage\.googleapis\.com/, 'gcp', 'Google Cloud Storage'],
  [/minio|localhost|127\.0\.0\.1/, 'minio', 'MinIO'],
]
function s3Compatible(ctx: Ctx, m: Modelo, desde: (a: Archivo) => string | null): void {
  const envLee = envDelCodigo(ctx)
  const ENDPOINT = /^(AWS_ENDPOINT_URL_S3|AWS_ENDPOINT_URL|S3_ENDPOINT(_URL)?|STORAGE_ENDPOINT|R2_ENDPOINT|BUCKET_ENDPOINT|SPACES_ENDPOINT)$/
  for (const a of ctx.codigo) {
    if (/@aws-sdk\/client-s3|boto3|aws-sdk/.test(a.texto)) continue // el SDK va por aws()
    const lee = todas(a, /\b(?:process\.env|import\.meta\.env|Deno\.env\.get\(|env)\s*(?:\.\s*|\[\s*['"`]|\(\s*['"`])([A-Z][A-Z0-9_]+)/).find((x) => ENDPOINT.test(x[1]!))
    if (!lee) continue
    const firma = buscar(a, /AWS4-HMAC-SHA256|createHmac\(|aws4fetch|new\s+AwsClient\(|\bsignV4\b|x-amz-content-sha256/i)
    const sube = buscar(a, /fetch\([\s\S]{0,200}?method\s*:\s*['"`](?:PUT|POST|DELETE)['"`]|method\s*:\s*['"`]PUT['"`]/)
    if (!firma && !sube) continue
    const k = lee[1]!
    const valor = ctx.envEjemplo.get(k)?.extracto ?? ''
    const [, prov, nombre] = S3_COMPAT.find(([re]) => re.test(valor)) ?? [null, 's3-compatible', tr('motor-arquitectura.almacen_s3')]
    const id = `datos:${prov}`
    const ev = [evidencia(a, lee.index!), ...(sube ? [sube] : []), ...(firma ? [firma] : []), ...(ctx.envEjemplo.has(k) ? [ctx.envEjemplo.get(k)!] : [])]
    const bucket = todas(a, /\b(?:process\.env|env)\.([A-Z0-9_]*BUCKET[A-Z0-9_]*)/)[0]?.[1]
    m.comp({ id, capa: 'datos', tipo: 'archivos', nombre, tecnologia: 'S3-compatible · fetch firmado (SigV4)', proveedor: { id: prov, nombre, servicio: nombre, logo: logo(prov) }, evidencia: ev, confianza: valor ? 'alta' : 'media', estado: 'desconocido', secretos: [k, ...(bucket ? [bucket] : [])], ...(bucket ? { detalle: { recursos: [bucket] } } : {}) })
    const c = desde(a)
    if (c) m.unir({ de: c, a: id, protocolo: 'https', modo: 'sincrona', acceso: sube && /GET|getSigned/i.test(a.texto) ? 'ambas' : sube ? 'escritura' : 'ambas', evidencia: [sube ?? firma ?? ev[0]!], confianza: 'alta', nota: 'PUT/GET firmado' })
  }
}

// ---------------------------------------------------------------- archivos en una carpeta del servidor indicada por variable (UPLOAD_PATH…)
function discoPorVariable(ctx: Ctx, m: Modelo, s: Servir, desde: (a: Archivo) => string | null): void {
  const RE = /\b(?:process\.env|import\.meta\.env|os\.environ(?:\.get\(|\[)|os\.getenv\(|env)\s*(?:\.\s*|\[\s*['"`]|\(\s*['"`])?['"]?((?:FILE_?)?UPLOADS?_(?:PATH|DIR|DIRECTORY|FOLDER|ROOT)|MEDIA_(?:ROOT|PATH|DIR)|STORAGE_(?:PATH|DIR)|FILES?_(?:PATH|DIR|STORAGE_PATH)|DATA_DIR)\b/
  for (const a of ctx.codigo) {
    if (esCliente(ctx, s, a)) continue
    const x = buscar(a, RE)
    if (!x) continue
    const k = RE.exec(a.texto)![1]!
    const fs = ctx.codigo.some((b) => /from\s+['"](?:node:)?fs(?:\/promises)?['"]|require\(\s*['"](?:node:)?fs['"]\)|\bopen\(|os\.makedirs|shutil\.|\bfopen\(|file_put_contents\(|->move\(|Storage::|File::/.test(b.texto))
    if (!fs) continue
    m.comp({ id: 'datos:disco', capa: 'datos', tipo: 'archivos', nombre: tr('motor-arquitectura.disco'), tecnologia: tr('motor-arquitectura.carpeta_local', { variable: k }), evidencia: [x, ...evEnv(ctx, k).slice(0, 1).filter((e) => e.archivo !== x.archivo)], confianza: 'alta', secretos: [k] })
    const c = desde(a)
    if (c) m.unir({ de: c, a: 'datos:disco', protocolo: 'archivo', modo: 'sincrona', acceso: 'ambas', evidencia: [x], confianza: 'alta' })
    break
  }
}

// ---------------------------------------------------------------- APIs externas que la app llama por URL fija (BFF sobre otra API, backend en Railway…)
const NO_API = /^(localhost|127\.|0\.0\.0\.0|\[::1\])|(^|\.)(example\.(com|org|net)|test|local|invalid)$|w3\.org|json-schema|schema\.org|githubusercontent|(^|\.)github\.com$|npmjs|unpkg|jsdelivr|cdnjs|fonts\.(googleapis|gstatic)|gravatar|placehold|picsum|unsplash|youtube|(^|\.)(twitter|x|facebook|linkedin|instagram)\.com$|wikipedia|mozilla|shields\.io|vercel\.com$|netlify\.com$|svelte\.dev|reactjs|nextjs\.org|tailwindcss/
function apisExternas(ctx: Ctx, m: Modelo, desde: (a: Archivo) => string | null): void {
  const conocido = (u: string) => TERCEROS.some((d) => d.dominios?.test(u)) || HOSTS.some((h) => (h.aws || h.capa !== 'servidor') && h.re.test(u))
  for (const a of ctx.codigo) {
    if (/(^|\/)(templates?|remix\.init|scripts?|bin|tools|setup|seeds?)\//.test(a.ruta)) continue
    const urls: { nombre?: string; url: string; i: number }[] = []
    for (const x of todas(a, /\b(?:export\s+)?(?:const|let|var)\s+(\w+)\s*(?::\s*\w+\s*)?=\s*['"`](https?:\/\/[^'"`\s$]+)['"`]/)) urls.push({ nombre: x[1]!, url: x[2]!, i: x.index! })
    for (const x of todas(a, /\b(?:fetch|\$fetch|ofetch|ky(?:\.\w+)?|got(?:\.\w+)?|axios(?:\.\w+)?)\(\s*['"`](https?:\/\/[^'"`\s$]+)/)) urls.push({ url: x[1]!, i: x.index! })
    for (const x of todas(a, /\bbaseURL\s*:\s*['"`](https?:\/\/[^'"`\s$]+)/)) urls.push({ url: x[1]!, i: x.index! })
    for (const u of urls) {
      let host: string, ruta: string
      try { const p = new URL(u.url); host = p.host.toLowerCase(); ruta = p.pathname } catch { continue }
      if (NO_API.test(host) || conocido(u.url)) continue
      const plataforma = HOSTS.find((h) => !h.aws && h.capa === 'servidor' && h.re.test(host))
      if (plataforma && ctx.archivos.some((b) => (plataforma.proveedor === 'vercel' && /(^|\/)vercel\.json$/.test(b.ruta)) || (plataforma.proveedor === 'netlify' && /(^|\/)netlify\.toml$/.test(b.ruta)))) continue // probablemente la propia app
      const pareceApi = /^api[.-]|\.api\./.test(host) || /^\/(api|v\d+|graphql|rest)\b/.test(ruta) || (u.nombre && /api|base|endpoint|backend|server/i.test(u.nombre)) || !!plataforma
      if (!pareceApi) continue
      let uso: Evidencia | null = null
      if (u.nombre) {
        uso = buscar(a, new RegExp(`\\b(?:fetch|\\$fetch|ofetch|ky|got|axios)(?:\\.\\w+)?\\(\\s*[^;\\n]{0,80}?\\b${u.nombre}\\b|\\bbaseURL\\s*:\\s*${u.nombre}\\b|new\\s+URL\\([^)]*\\b${u.nombre}\\b`))
        if (!uso) continue
      }
      const id = plataforma ? `terceros:${plataforma.proveedor}` : `terceros:api-${host.replace(/^(api|www)\./, '').replace(/[^a-z0-9.-]+/g, '-').slice(0, 50)}`
      const def = evidencia(a, u.i)
      m.comp({ id, capa: 'terceros', tipo: 'api', nombre: plataforma ? tr('motor-arquitectura.api_en', { nombre: plataforma.nombre }) : tr('motor-arquitectura.api_externa', { host }), tecnologia: 'HTTP', ...(plataforma ? { proveedor: { id: plataforma.proveedor, nombre: plataforma.nombre, servicio: plataforma.servicio, logo: logo(plataforma.proveedor) } } : {}), evidencia: [def, ...(uso ? [uso] : [])], confianza: 'media', estado: 'desconocido', detalle: { recursos: [host] } })
      const c = desde(a)
      const escribe = /\b(?:post|put|patch|del|delete)\s*\(|method\s*:\s*['"`](?:POST|PUT|PATCH|DELETE)['"`]|\{\s*method\s*[,}]/i.test(a.texto)
      if (c) m.unir({ de: c, a: id, protocolo: 'https', modo: 'sincrona', acceso: escribe ? 'ambas' : 'lectura', evidencia: [uso ?? def], confianza: 'media' })
    }
  }
}
