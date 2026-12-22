/**
 * Lo que diría un senior al revisar la arquitectura: límites de confianza, secretos (solo nombres), puntos únicos de
 * falla, idempotencia de webhooks, índices que faltan, trabajo lento dentro del pedido, caché y dónde se rompe con 10×.
 * Cada nota con su evidencia y nivel; las que son consejo general van como origen 'recomendado'.
 */
import { t as tr } from '../idioma'
import type { Ctx } from './contexto'
import { buscar, evidencia } from './leer'
import type { Datos } from './datos'
import type { Modelo } from './modelo'
import type { Servir } from './servidor'
import type { Servicios } from './servicios'
import type { Despliegue, Evidencia, LimiteConfianza, Nota, Secreto } from './tipos'

const PUBLICA = /^(NEXT_PUBLIC|VITE|PUBLIC|EXPO_PUBLIC|NUXT_PUBLIC|GATSBY|REACT_APP)_/
const PARECE_SECRETO = /SECRET|PRIVATE|SERVICE_ROLE|PASSWORD|_TOKEN$|ACCESS_KEY|API_KEY$|DATABASE_URL|DB_URL|WEBHOOK_SECRET/
const NO_SECRETO = /ANON_KEY|PUBLISHABLE|PUBLIC_KEY|_URL$|SITE_KEY|MEASUREMENT_ID|DSN$|CLIENT_ID|APP_ID|PROJECT_ID|REGION|BUCKET|HOST|PORT|ENV$|NODE_ENV|DEBUG|LOG_LEVEL/

export function limites(m: Modelo): LimiteConfianza[] {
  const por = (f: (c: { capa: string; id: string; proveedor?: { id: string } }) => boolean) => [...m.componentes.values()].filter(f).map((c) => c.id)
  const out: LimiteConfianza[] = [
    { id: 'cliente', nombre: tr('arquitectura.motor.limite.cliente'), componentes: por((c) => c.capa === 'cliente') },
    { id: 'servidor', nombre: tr('arquitectura.motor.limite.servidor'), componentes: por((c) => c.capa === 'servidor' || c.capa === 'borde') },
    { id: 'datos', nombre: tr('arquitectura.motor.limite.datos'), componentes: por((c) => c.capa === 'datos' && !c.proveedor) },
    { id: 'terceros', nombre: tr('arquitectura.motor.limite.terceros'), componentes: por((c) => (c.capa === 'terceros' || c.capa === 'observabilidad' || (c.capa === 'datos' && !!c.proveedor)) && c.proveedor?.id !== 'aws') },
    { id: 'nube', nombre: tr('arquitectura.motor.limite.nube'), componentes: por((c) => c.proveedor?.id === 'aws') },
  ]
  return out.filter((l) => l.componentes.length)
}

export function secretos(ctx: Ctx, m: Modelo): Secreto[] {
  const nombres = new Set([...ctx.envCodigo.keys(), ...ctx.envEjemplo.keys()])
  const out: Secreto[] = []
  for (const n of [...nombres].sort()) {
    if (NO_SECRETO.test(n) && !PARECE_SECRETO.test(n.replace(/_URL$/, n === 'DATABASE_URL' ? '_URL' : ''))) { if (n !== 'DATABASE_URL') continue }
    if (!PARECE_SECRETO.test(n) && !/KEY|TOKEN|SECRET|PASS|CREDENTIAL|DSN/.test(n)) continue
    const comps = [...m.componentes.values()].filter((c) => c.secretos?.includes(n)).map((c) => c.id)
    out.push({ nombre: n, publico: PUBLICA.test(n), enEjemplo: ctx.envEjemplo.has(n), componentes: comps, evidencia: [...(ctx.envCodigo.get(n) ?? []).slice(0, 2), ...(ctx.envEjemplo.has(n) ? [ctx.envEjemplo.get(n)!] : [])] })
  }
  return out.slice(0, 80)
}

export function notas(ctx: Ctx, m: Modelo, s: Servir, d: Datos, sv: Servicios, dep: Despliegue, secs: Secreto[]): Nota[] {
  const out: Nota[] = []
  const nota = (n: Omit<Nota, 'id'> & { id?: string }) => out.push({ id: n.id ?? `${n.tipo}:${out.length}`, ...n } as Nota)
  const host = dep.unidades.find((u) => u.componente === s.servidor)?.proveedor ?? dep.receta?.id ?? ''
  const serverless = ['vercel', 'netlify', 'cloudflare', 'aws'].includes(host) && !m.hay('servidor:worker')

  // ---------- secretos que llegan al navegador
  for (const x of secs.filter((y) => y.publico && /SECRET|PRIVATE|SERVICE_ROLE|PASSWORD|_TOKEN$|ACCESS_KEY/.test(y.nombre))) nota({ id: `secreto:${x.nombre}`, tipo: 'secreto', nivel: 'riesgo', titulo: tr('arquitectura.motor.nota.secreto_publico.titulo', { nombre: x.nombre }), detalle: tr('arquitectura.motor.nota.secreto_publico.detalle'), componentes: ['cliente:navegador'], evidencia: x.evidencia.slice(0, 2), origen: 'codigo' })
  const sinEjemplo = secs.filter((x) => !x.enEjemplo && x.evidencia.length)
  if (sinEjemplo.length && ctx.envEjemplo.size) nota({ id: 'secreto:sin-ejemplo', tipo: 'secreto', nivel: 'info', titulo: tr('arquitectura.motor.nota.sin_ejemplo.titulo', { n: sinEjemplo.length }), detalle: tr('arquitectura.motor.nota.sin_ejemplo.detalle', { lista: sinEjemplo.slice(0, 6).map((x) => x.nombre).join(', ') }), componentes: [], evidencia: sinEjemplo.slice(0, 3).map((x) => x.evidencia[0]!), origen: 'codigo' })

  // ---------- webhooks: firma e idempotencia
  for (const w of sv.webhooks) {
    if (!w.verifica) nota({ id: `idempotencia:firma:${w.ruta}`, tipo: 'seguridad', nivel: 'riesgo', titulo: tr('arquitectura.motor.nota.webhook_sin_firma.titulo', { ruta: w.ruta }), detalle: tr('arquitectura.motor.nota.webhook_sin_firma.detalle'), componentes: [s.servidor ?? ''].filter(Boolean), evidencia: [w.ev], origen: 'codigo' })
    if (!w.idempotente) nota({ id: `idempotencia:${w.ruta}`, tipo: 'idempotencia', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.webhook_idempotencia.titulo', { ruta: w.ruta }), detalle: tr('arquitectura.motor.nota.webhook_idempotencia.detalle'), componentes: [s.servidor ?? '', d.base ?? ''].filter(Boolean), evidencia: [w.ev], origen: 'codigo' })
  }

  // ---------- índices: claves foráneas sin índice (Postgres/MySQL no siempre las indexan)
  if (d.base && !/Mongo|Firestore|SQLite/.test(d.motor ?? '')) {
    const faltan: { t: string; campo: string; ev: Evidencia }[] = []
    for (const t of d.tablas) for (const r of t.relaciones) if (r.campo && (r.tipo === 'n-1') && !t.indices.some((i) => i.split('+')[0] === r.campo)) faltan.push({ t: t.nombre, campo: r.campo, ev: t.evidencia })
    if (faltan.length && (d.orm === 'Prisma' || d.orm === 'Drizzle' || d.orm === null || d.orm === 'Knex' || d.orm === 'supabase-js')) nota({ id: 'indice:fk', tipo: 'indice', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.fk_sin_indice.titulo', { n: faltan.length }), detalle: tr('arquitectura.motor.nota.fk_sin_indice.detalle', { lista: faltan.slice(0, 6).map((x) => `${x.t}.${x.campo}`).join(', ') }), componentes: [d.base], evidencia: faltan.slice(0, 4).map((x) => x.ev), origen: 'codigo' })
  }

  // ---------- trabajo lento dentro del pedido (sin cola)
  const lentos = [...m.interacciones.values()].filter((i) => (i.de === s.servidor || i.de === 'servidor:web' || i.de === 'servidor:api') && i.modo === 'sincrona' && ['correo', 'sms', 'ia'].includes(m.get(i.a)?.tipo ?? ''))
  if (lentos.length && !m.hay('datos:cola') && ![...m.componentes.values()].some((c) => c.tipo === 'cola')) nota({ id: 'cola:sincrono', tipo: 'cola', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.sin_cola.titulo'), detalle: tr('arquitectura.motor.nota.sin_cola.detalle', { lista: [...new Set(lentos.map((i) => m.get(i.a)!.nombre))].join(', ') }), componentes: lentos.map((i) => i.a), evidencia: lentos.flatMap((i) => i.evidencia.slice(0, 1)).slice(0, 4), origen: 'codigo' })

  // ---------- caché
  const lecturas = s.cuerpos.filter((c) => (c.ruta.metodo === 'GET' || c.ruta.metodo === 'PAGE'))
  const hayCache = [...m.componentes.values()].some((c) => c.tipo === 'cache' || c.tipo === 'cdn')
  if (lecturas.length >= 3 && d.base && !hayCache) nota({ id: 'cache:sin', tipo: 'cache', nivel: 'info', titulo: tr('arquitectura.motor.nota.sin_cache.titulo'), detalle: tr('arquitectura.motor.nota.sin_cache.detalle', { n: lecturas.length }), componentes: [d.base], evidencia: lecturas.slice(0, 3).map((c) => evidencia(c.a, c.ini)), origen: 'recomendado' })

  // ---------- puntos únicos de falla
  const sqlite = d.motor === 'SQLite' && d.base
  if (sqlite) nota({ id: 'falla:sqlite', tipo: 'falla-unica', nivel: serverless ? 'riesgo' : 'aviso', titulo: tr(serverless ? 'arquitectura.motor.nota.sqlite_serverless.titulo' : 'arquitectura.motor.nota.sqlite.titulo'), detalle: tr(serverless ? 'arquitectura.motor.nota.sqlite_serverless.detalle' : 'arquitectura.motor.nota.sqlite.detalle'), componentes: [d.base!], evidencia: m.get(d.base!)!.evidencia.slice(0, 2), origen: 'codigo' })
  if (m.hay('datos:disco')) nota({ id: 'falla:disco', tipo: 'falla-unica', nivel: serverless ? 'riesgo' : 'aviso', titulo: tr('arquitectura.motor.nota.disco.titulo'), detalle: tr(serverless ? 'arquitectura.motor.nota.disco.detalle_serverless' : 'arquitectura.motor.nota.disco.detalle'), componentes: ['datos:disco'], evidencia: m.get('datos:disco')!.evidencia.slice(0, 2), origen: 'codigo' })
  const ram = ctx.codigo.filter((a) => !/\.(tsx|jsx|svelte|vue)$/.test(a.ruta) && s.cuerpos.some((c) => c.a.ruta === a.ruta || a.ruta.includes('server') || a.ruta.includes('servidor')) && /^(?:const|let)\s+\w*(sesion|session|rate|limite|limit|intentos|attempts|cache|usuarios|users|carritos?|carts?)\w*\s*(?::[^=]+)?=\s*new\s+Map\(/im.test(a.texto))
  if (ram.length) nota({ id: 'escala:memoria', tipo: 'escala', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.estado_memoria.titulo'), detalle: tr('arquitectura.motor.nota.estado_memoria.detalle'), componentes: [s.servidor ?? ''].filter(Boolean), evidencia: ram.slice(0, 3).map((a) => buscar(a, /^(?:const|let)\s+\w*(sesion|session|rate|limite|limit|intentos|attempts|cache|usuarios|users|carritos?|carts?)\w*\s*(?::[^=]+)?=\s*new\s+Map\(/im)!), origen: 'codigo' })
  const intervalo = m.get('servidor:cron')
  if (intervalo?.tecnologia?.includes('setInterval') && intervalo.padre) nota({ id: 'escala:setinterval', tipo: 'escala', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.setinterval.titulo'), detalle: tr('arquitectura.motor.nota.setinterval.detalle'), componentes: ['servidor:cron'], evidencia: intervalo.evidencia.slice(0, 2), origen: 'codigo' })
  if (m.hay('servidor:ws') && !ctx.tieneDep(/^(@socket\.io\/redis-adapter|socket\.io-redis|@socket\.io\/redis-streams-adapter|channels-redis|channels_redis)$/) && !ctx.codigo.some((a) => /\.publish\(|\.subscribe\(|pg_notify|LISTEN\s/.test(a.texto))) nota({ id: 'escala:ws', tipo: 'escala', nivel: serverless ? 'riesgo' : 'aviso', titulo: tr('arquitectura.motor.nota.ws.titulo'), detalle: tr(serverless ? 'arquitectura.motor.nota.ws.detalle_serverless' : 'arquitectura.motor.nota.ws.detalle'), componentes: ['servidor:ws'], evidencia: m.get('servidor:ws')!.evidencia.slice(0, 2), origen: 'codigo' })
  if (serverless && d.base && /Postgres|MySQL/.test(d.motor ?? '') && !d.esServerless && !ctx.envEjemplo.has('DIRECT_URL') && !ctx.codigo.some((a) => /pgbouncer|pooler|connection_limit|@prisma\/adapter-neon|accelerate|Hyperdrive/i.test(a.texto)) && !ctx.archivos.some((a) => /pgbouncer|pooler\.supabase|connection_limit/.test(a.texto))) nota({ id: 'escala:pool', tipo: 'escala', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.pool.titulo'), detalle: tr('arquitectura.motor.nota.pool.detalle'), componentes: [d.base], evidencia: m.get(d.base)!.evidencia.slice(0, 2), origen: 'codigo' })
  const worker = m.get('servidor:worker')
  // colas en modo síncrono (QUEUE_CONNECTION=sync, CELERY_TASK_ALWAYS_EAGER…): los trabajos corren dentro de la petición
  const sync = ['QUEUE_CONNECTION', 'QUEUE_DRIVER', 'CELERY_TASK_ALWAYS_EAGER', 'BULL_SYNC'].map((k) => ctx.envEjemplo.get(k)).find((e) => e && /=\s*["']?(sync|true|1)\b/i.test(e.extracto))
  if (worker && sync) {
    worker.confianza = 'media'
    nota({ id: 'cola:sync', tipo: 'cola', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.cola_sync.titulo'), detalle: tr('arquitectura.motor.nota.cola_sync.detalle'), componentes: ['servidor:worker'], evidencia: [sync, ...worker.evidencia.slice(0, 1)], origen: 'config' })
  }
  if (worker && !worker.padre && !worker.origenes.includes('config') && !dep.declarado.some((x) => x.tipo === 'compose' || x.tipo === 'procfile' || x.tipo === 'render' || x.tipo === 'fly')) nota({ id: 'falla:worker', tipo: 'falla-unica', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.worker_sin_proceso.titulo'), detalle: tr('arquitectura.motor.nota.worker_sin_proceso.detalle'), componentes: ['servidor:worker'], evidencia: worker.evidencia.slice(0, 2), origen: 'codigo' })
  // escritura sin protección
  const abiertas = s.cuerpos.filter((c) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.ruta.metodo) && c.ruta.protegida !== true && !/webhook|login|signin|signup|register|registro|auth|contact|contacto|newsletter|subscribe/i.test(c.ruta.ruta))
  const hayAuth = [...m.componentes.values()].some((c) => c.tipo === 'auth')
  if (hayAuth && abiertas.length && !m.hay('borde:middleware')) nota({ id: 'seguridad:rutas', tipo: 'seguridad', nivel: 'info', titulo: tr('arquitectura.motor.nota.rutas_sin_auth.titulo', { n: abiertas.length }), detalle: tr('arquitectura.motor.nota.rutas_sin_auth.detalle'), componentes: [s.servidor ?? ''].filter(Boolean), evidencia: abiertas.slice(0, 4).map((c) => evidencia(c.a, c.ini)), origen: 'codigo' })
  // 10×: una sola instancia
  if (s.servidor) {
    const unidad = dep.unidades.find((u) => u.componente === s.servidor)
    const unica = (sqlite || m.hay('datos:disco') || ram.length > 0) && !serverless
    if (unica) nota({ id: 'escala:10x', tipo: 'escala', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.diez_x.titulo'), detalle: tr('arquitectura.motor.nota.diez_x.detalle', { donde: unidad?.servicio ?? host }), componentes: [s.servidor], evidencia: m.get(s.servidor)!.evidencia.slice(0, 1), origen: 'recomendado' })
  }
  // base sin respaldo declarado (solo si la plataforma no lo hace sola)
  if (d.base && sqlite && !ctx.porRuta.has('servidor/base/respaldo.ts') && !ctx.codigo.some((a) => /backup|respaldo|litestream|VACUUM\s+INTO/i.test(a.texto)) && !ctx.archivos.some((a) => /litestream/.test(a.ruta))) nota({ id: 'falla:respaldo', tipo: 'falla-unica', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.sin_respaldo.titulo'), detalle: tr('arquitectura.motor.nota.sin_respaldo.detalle'), componentes: [d.base], evidencia: m.get(d.base)!.evidencia.slice(0, 1), origen: 'recomendado' })
  // observabilidad
  if (s.servidor && ![...m.componentes.values()].some((c) => c.capa === 'observabilidad' && c.tipo === 'errores')) nota({ id: 'obs:sin-errores', tipo: 'escala', nivel: 'info', titulo: tr('arquitectura.motor.nota.sin_errores.titulo'), detalle: tr('arquitectura.motor.nota.sin_errores.detalle'), componentes: [s.servidor], evidencia: [], origen: 'recomendado' })

  // ---------- servicios configurados a mano en consolas (lo que el repo no muestra)
  const conIaC = dep.declarado.some((x) => ['terraform', 'cdk', 'serverless', 'amplify'].includes(x.tipo))
  const senales = new Map(sv.senalesNube)
  const suma = (p: string, evs: Evidencia[]) => senales.set(p, [...(senales.get(p) ?? []), ...evs].slice(0, 8))
  // servicios administrados que el código usa (proyecto creado en su panel): Supabase, Firebase, Neon, Upstash, Atlas…
  for (const c of m.componentes.values()) if (c.proveedor && ['supabase', 'firebase', 'neon', 'upstash', 'mongodb', 'planetscale', 'turso', 'cloudflare'].includes(c.proveedor.id) && c.origen === 'codigo' && c.evidencia.length) suma(c.proveedor.id, c.evidencia.slice(0, 1))
  // el IaC recibe por variable recursos hechos fuera de él
  if (m.consolaIaC.length) suma('aws-iac', m.consolaIaC)
  // NuxtHub / bases administradas por una capa que no fija proveedor en el repo
  const hub = ctx.tieneDep(/^@nuxthub\/core$/)
  if (hub) suma('nuxthub', [hub.ev])
  for (const [prov, evs] of senales) {
    if (prov === 'aws' && conIaC) continue
    if (prov !== 'aws' && prov !== 'aws-iac' && dep.declarado.some((x) => x.tipo === prov)) continue
    const nombre = ({ nuxthub: 'NuxtHub', 'aws-iac': 'AWS', aws: 'AWS', vercel: 'Vercel', railway: 'Railway', render: 'Render', supabase: 'Supabase', firebase: 'Firebase', cloudflare: 'Cloudflare', netlify: 'Netlify', fly: 'Fly.io', heroku: 'Heroku', neon: 'Neon', upstash: 'Upstash', mongodb: 'MongoDB Atlas', gcp: 'Google Cloud', azure: 'Azure', planetscale: 'PlanetScale', turso: 'Turso' } as Record<string, string>)[prov] ?? prov
    const pid = prov === 'aws-iac' ? 'aws' : prov
    nota({ id: `consola:${pid}`, tipo: 'consola', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.consola.titulo', { proveedor: nombre }), detalle: tr('arquitectura.motor.nota.consola.detalle', { proveedor: nombre }), componentes: [...m.componentes.values()].filter((c) => c.proveedor?.id === pid).map((c) => c.id), evidencia: evs.slice(0, 4), origen: evs.every((e) => e.origen === 'config') ? 'config' : 'codigo' })
  }
  // base o caché por URL sin proveedor a la vista (ni compose, ni IaC, ni hostname): está en algún panel
  const porUrl = ['DATABASE_URL', 'POSTGRES_URL', 'MYSQL_URL', 'MONGODB_URI', 'MONGO_URI', 'MONGO_URL', 'REDIS_URL', 'REDIS_HOST', 'DB_HOST'].filter((k) => ctx.envEjemplo.has(k) || ctx.envCodigo.has(k))
  const sinProveedor = [...m.componentes.values()].filter((c) => c.capa === 'datos' && (c.tipo === 'base' || c.tipo === 'cache') && !c.proveedor && !c.origenes.includes('config') && !/sqlite|memoria/i.test(`${c.id} ${c.nombre}`))
  if (porUrl.length && sinProveedor.length && !out.some((n) => n.tipo === 'consola')) nota({ id: 'consola:datos', tipo: 'consola', nivel: 'aviso', titulo: tr('arquitectura.motor.nota.consola_datos.titulo'), detalle: tr('arquitectura.motor.nota.consola_datos.detalle', { lista: porUrl.join(', ') }), componentes: sinProveedor.map((c) => c.id), evidencia: porUrl.flatMap((k) => [...(ctx.envCodigo.get(k) ?? []).slice(0, 1), ...(ctx.envEjemplo.has(k) ? [ctx.envEjemplo.get(k)!] : [])]).slice(0, 4), origen: 'codigo' })
  return out
}
