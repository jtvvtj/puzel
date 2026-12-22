/**
 * Despliegue: lo que el repo declara (Dockerfile, compose, vercel/netlify/fly/railway/render, wrangler, Procfile,
 * GitHub Actions, Terraform, CDK, Serverless, SST, Kubernetes) y, si no declara nada, el plan recomendado por Puzel
 * (marcado). Costo por componente con data/infra/precios.yml y 3 escenarios.
 */
import { join, posix } from 'node:path'
import { loadPrecios, type Precios } from '../../../catalog/src/infra-price'
import { AWS } from '../mapa-infra'
import { PUZEL_ROOT } from '../paths'
import { t as tr } from '../idioma'
import type { Ctx } from './contexto'
import { buscar, evArchivo, evidencia, todas, type Archivo } from './leer'
import type { Modelo } from './modelo'
import type { Servir } from './servidor'
import { logo } from './servicios'
import type { Capa, Componente, Costo, Despliegue, Escenario, Evidencia, TipoComponente, Unidad } from './tipos'

type Declarado = Despliegue['declarado'][number]
const TF: [RegExp, string][] = [[/^aws_s3_bucket$/, 's3'], [/^aws_dynamodb_table$/, 'dynamodb'], [/^aws_(db_instance|rds_cluster)$/, 'rds'], [/^aws_lambda_function$/, 'lambda'], [/^aws_api_?gateway(v2)?_(rest_)?api$/, 'apigateway'], [/^aws_cloudfront_distribution$/, 'cloudfront'], [/^aws_sqs_queue$/, 'sqs'], [/^aws_sns_topic$/, 'sns'], [/^aws_ses(v2)?_(domain_identity|email_identity|receipt_rule|configuration_set)$/, 'ses'], [/^aws_cognito_user_pool$/, 'cognito'], [/^aws_cloudwatch_event_rule$|^aws_scheduler_schedule$/, 'eventbridge'], [/^aws_sfn_state_machine$/, 'stepfunctions'], [/^aws_elasticache_(cluster|replication_group)$/, 'elasticache'], [/^aws_ecs_service$/, 'ecs'], [/^aws_instance$/, 'ec2'], [/^aws_secretsmanager_secret$/, 'secretsmanager'], [/^aws_opensearch_domain$/, 'opensearch']]
const CDK: [RegExp, string][] = [[/\b(?:s3\.)?Bucket\(/, 's3'], [/\b(?:dynamodb\.)?(Table|TableV2)\(/, 'dynamodb'], [/\b(?:lambda\.)?(Function|NodejsFunction|PythonFunction|DockerImageFunction)\(/, 'lambda'], [/\b(RestApi|HttpApi|LambdaRestApi)\(/, 'apigateway'], [/\b(?:cloudfront\.)?Distribution\(/, 'cloudfront'], [/\b(?:sqs\.)?Queue\(/, 'sqs'], [/\b(?:sns\.)?Topic\(/, 'sns'], [/\bUserPool\(/, 'cognito'], [/\b(?:events\.)?Rule\(/, 'eventbridge'], [/\bStateMachine\(/, 'stepfunctions'], [/\b(DatabaseInstance|DatabaseCluster|ServerlessCluster)\(/, 'rds'], [/\b(FargateService|Ec2Service|ApplicationLoadBalancedFargateService)\(/, 'ecs'], [/\bsecretsmanager\.Secret\(/, 'secretsmanager']]
const TIPO_AWS: Record<string, [TipoComponente, Capa]> = { s3: ['archivos', 'datos'], sqs: ['cola', 'datos'], lambda: ['funcion', 'servidor'], dynamodb: ['base', 'datos'], ses: ['correo', 'terceros'], sns: ['cola', 'datos'], eventbridge: ['cron', 'servidor'], stepfunctions: ['worker', 'servidor'], cognito: ['auth', 'terceros'], secretsmanager: ['tercero', 'terceros'], rds: ['base', 'datos'], elasticache: ['cache', 'datos'], apigateway: ['proxy', 'borde'], cloudfront: ['cdn', 'borde'], ecs: ['api', 'servidor'], ec2: ['api', 'servidor'], opensearch: ['busqueda', 'datos'] }

const IMAGENES: [RegExp, string, TipoComponente, string][] = [
  [/postgres|postgis|timescale|pgvector|supabase\/postgres/, 'datos:postgres', 'base', 'Postgres'], [/mysql|mariadb/, 'datos:mysql', 'base', 'MySQL'], [/mongo/, 'datos:mongodb', 'base', 'MongoDB'],
  [/redis|valkey|dragonfly|keydb/, 'datos:redis', 'cache', 'Redis'], [/rabbitmq/, 'datos:rabbitmq', 'cola', 'RabbitMQ'], [/kafka|redpanda/, 'datos:kafka', 'cola', 'Kafka'], [/nats/, 'datos:nats', 'cola', 'NATS'],
  [/meilisearch/, 'datos:meilisearch', 'busqueda', 'Meilisearch'], [/elasticsearch|opensearch/, 'datos:elasticsearch', 'busqueda', 'Elasticsearch'], [/typesense/, 'datos:typesense', 'busqueda', 'Typesense'],
  [/minio/, 'datos:archivos', 'archivos', 'MinIO (S3)'], [/nginx|caddy|traefik|haproxy|envoy/, 'borde:proxy', 'proxy', 'Proxy'], [/clickhouse/, 'datos:clickhouse', 'base', 'ClickHouse'],
]
const DEV = /mailpit|mailhog|maildev|adminer|pgadmin|phpmyadmin|redis-commander|mongo-express|localstack|ngrok|smtp4dev|^seed|seed-?data|loadtest|load-test|locust|k6|^test|^tests$|cypress|playwright|storybook/

export function despliegue(ctx: Ctx, m: Modelo, s: Servir, o: { precios?: Precios } = {}): Despliegue {
  const declarado: Declarado[] = []
  const unidades: Unidad[] = []
  const dec = (d: Declarado) => declarado.push(d)
  let host: string | null = null
  const hostDe = (h: string) => (host ??= h)
  const regiones = new Map<string, string>()

  // ---------- Dockerfile
  for (const a of ctx.archivos.filter((x) => /(^|\/)(Dockerfile(\.[\w-]+)?|[\w-]+\.dockerfile)$/i.test(x.ruta))) {
    const from = todas(a, /^\s*FROM\s+(\S+)/im).map((x) => x[1]!)
    const expose = todas(a, /^\s*EXPOSE\s+(\d+)/im).map((x) => Number(x[1]))
    const cmd = /^\s*(CMD|ENTRYPOINT)\s+(.+)$/im.exec(a.texto)
    dec({ tipo: 'docker', archivo: a.ruta, resumen: [from.length ? `FROM ${from[from.length - 1]}${from.length > 1 ? tr('motor-arquitectura.etapas', { n: from.length }) : ''}` : '', expose.length ? `EXPOSE ${expose.join(', ')}` : '', cmd ? `${cmd[1]} ${cmd[2]!.slice(0, 60)}` : ''].filter(Boolean).join(' · '), evidencia: [buscar(a, /^\s*FROM\s/im) ?? evArchivo(a.ruta, 'config'), ...(cmd ? [evidencia(a, cmd.index, 'config')] : [])] })
    if (s.servidor && expose.length) m.comp({ ...base(m, s.servidor), detalle: { puertos: expose }, evidencia: [buscar(a, /^\s*EXPOSE/im)!], origen: 'config' })
  }

  // ---------- docker compose
  for (const a of ctx.archivos.filter((x) => /(^|\/)(docker-)?compose(\.[\w-]+)?\.ya?ml$/.test(x.ruta))) {
    const y = ctx.yaml(a) as { services?: Record<string, { image?: string; build?: unknown; command?: unknown; depends_on?: unknown; ports?: unknown[]; environment?: unknown; profiles?: string[] }> } | null
    if (!y?.services) {
      m.noSupe.push(tr('arquitectura.motor.nosupe.yaml', { ruta: a.ruta }))
      continue
    }
    const idDe = new Map<string, string>()
    const nombres = Object.keys(y.services)
    dec({ tipo: 'compose', archivo: a.ruta, resumen: tr('motor-arquitectura.servicios', { n: nombres.length, lista: nombres.join(', ') }).slice(0, 160), evidencia: [buscar(a, /^services\s*:/m) ?? evArchivo(a.ruta, 'config')] })
    let primeraApp = true
    for (const [n, sv] of Object.entries(y.services)) {
      const img = String(sv?.image ?? '').toLowerCase()
      const ev = [buscar(a, new RegExp(`^\\s{2,4}${n.replace(/[.-]/g, '\\$&')}\\s*:`, 'm'), 'config') ?? evArchivo(a.ruta, 'config')]
      const puertos = (Array.isArray(sv?.ports) ? sv.ports : []).map((p) => Number(String(p).split(':').pop()!.split('/')[0])).filter(Number.isFinite)
      if (DEV.test(img) || DEV.test(n) || (sv?.profiles ?? []).some((p) => /seed|dev|test|tools|debug|loadtest/.test(p))) continue
      // servicios que solo compilan estáticos (js, css, assets, webpack) no corren en producción
      const cmd0 = Array.isArray(sv?.command) ? sv.command.join(' ') : String(sv?.command ?? '')
      if (/^(js|css|assets|webpack|esbuild|tailwind|vite|watch|frontend-build)$/.test(n) || /(yarn|npm|pnpm|bun)\s+(run\s+)?(watch|build:(css|js))|tailwindcss .*--watch|esbuild .*--watch/.test(cmd0)) continue
      const t = IMAGENES.find(([re]) => re.test(img) || (!sv?.build && re.test(n.toLowerCase())))
      if (t) {
        // la base/caché ya detectada por el código se fusiona (mismo motor)
        const ya = [...m.componentes.values()].find((c) => c.capa === 'datos' && c.tipo === t[2] && (c.id === t[1] || c.nombre.toLowerCase().includes(t[3].toLowerCase().split(' ')[0]!)))
        const id = ya?.id ?? t[1]
        m.comp({ id, capa: t[2] === 'proxy' ? 'borde' : 'datos', tipo: t[2], nombre: ya?.nombre ?? t[3], tecnologia: ya?.tecnologia ?? img, evidencia: ev, origen: 'config', confianza: 'alta', detalle: { imagen: img, ...(puertos.length ? { puertos } : {}) } })
        idDe.set(n, id)
        continue
      }
      if (sv?.build || !img || ctx.dir.toLowerCase().endsWith(img.split('/').pop()!.split(':')[0]!)) {
        const cmd = Array.isArray(sv?.command) ? sv.command.join(' ') : String(sv?.command ?? '')
        const rol = /worker|celery\s+(-A\s+\S+\s+)?worker|sidekiq|queue|jobs|rq\s+worker|bull|consumer|procesador/i.test(`${n} ${cmd}`) ? 'worker' : /beat|cron|scheduler|clock/i.test(`${n} ${cmd}`) ? 'cron' : /\bcable\b|websocket|socket|anycable|realtime/i.test(`${n} ${cmd}`) ? 'ws' : 'app'
        let id: string
        if (rol === 'worker') {
          id = 'servidor:worker'
          m.comp({ id, capa: 'servidor', tipo: 'worker', nombre: 'Worker', tecnologia: cmd.slice(0, 60) || n, evidencia: ev, origen: 'config', confianza: 'alta' })
          const w = m.get(id)!
          if (w.padre) delete w.padre
        } else if (rol === 'cron') {
          id = 'servidor:cron'
          m.comp({ id, capa: 'servidor', tipo: 'cron', nombre: tr('motor-arquitectura.tareas'), tecnologia: cmd.slice(0, 60) || n, evidencia: ev, origen: 'config', confianza: 'alta' })
        } else if (rol === 'ws') {
          id = 'servidor:ws'
          m.comp({ id, capa: 'servidor', tipo: 'tiempo-real', nombre: tr('motor-arquitectura.tiempo_real'), tecnologia: cmd.slice(0, 60) || n, evidencia: ev, origen: 'config', confianza: 'alta' })
          const w = m.get(id)!
          if (w.padre) delete w.padre
          // el navegador se conecta por WebSocket (Action Cable: ApplicationCable::Connection / createConsumer)
          const con = ctx.codigo.map((f) => buscar(f, /ActionCable::Connection::Base|\bcreateConsumer\(|new\s+WebSocket\(|\bio\(\s*['"`]?/)).find(Boolean)
          if (m.hay('cliente:navegador')) m.unir({ de: 'cliente:navegador', a: id, protocolo: 'websocket', modo: 'asincrona', acceso: 'ambas', evidencia: [con ?? ev[0]!], origen: con ? 'codigo' : 'config', confianza: con ? 'alta' : 'media' })
        } else if (primeraApp && s.servidor) {
          id = s.servidor
          primeraApp = false
          m.comp({ ...base(m, id), evidencia: ev, origen: 'config', detalle: puertos.length ? { puertos } : {} })
        } else {
          id = `compose:${n}`
          m.comp({ id, capa: 'servidor', tipo: /web|front|client/i.test(n) ? 'web' : 'api', nombre: n, tecnologia: img || 'build', evidencia: ev, origen: 'config', confianza: 'alta', detalle: puertos.length ? { puertos } : {} })
        }
        idDe.set(n, id)
      } else {
        m.noSupe.push(tr('arquitectura.motor.nosupe.servicio_compose', { ruta: a.ruta, servicio: n, imagen: img }))
      }
    }
    // el código de cada servicio (build: ./result) habla con la base, Redis y el navegador
    for (const [n, sv] of Object.entries(y.services)) {
      const de = idDe.get(n)
      const ctxBuild = typeof sv?.build === 'string' ? sv.build : (sv?.build as { context?: string } | undefined)?.context
      if (!de || !ctxBuild || /^\.\/?$/.test(ctxBuild)) continue
      const carpeta = posixJoin(a.ruta.includes('/') ? a.ruta.slice(0, a.ruta.lastIndexOf('/')) : '', ctxBuild)
      for (const f of ctx.codigo.filter((x) => x.ruta.startsWith(`${carpeta}/`))) {
        const base = [...m.componentes.values()].find((c) => c.capa === 'datos' && c.tipo === 'base')
        const db = /\b(pg|Pool|Client|psycopg2|Npgsql|NpgsqlConnection|createPool|mysql)\b[\s\S]{0,80}?(connect|query|Open|cursor)|\.query\(\s*['"`](SELECT|INSERT|UPDATE)|INSERT INTO|SELECT .* FROM/i.exec(f.texto)
        if (base && db && de !== base.id) m.unir({ de, a: base.id, protocolo: 'sql', modo: 'sincrona', acceso: /INSERT|UPDATE/i.test(f.texto) ? (/SELECT/i.test(f.texto) ? 'ambas' : 'escritura') : 'lectura', evidencia: [evidencia(f, db.index)], confianza: 'alta' })
        const rd = /\b(redis|Redis|ConnectionMultiplexer|StrictRedis)\b[\s\S]{0,60}?(\(|\.)/.exec(f.texto)
        if (rd && m.hay('datos:redis') && de !== 'datos:redis') m.unir({ de, a: 'datos:redis', protocolo: 'redis', modo: 'sincrona', acceso: /rpush|lpush|set\(|publish/i.test(f.texto) ? 'escritura' : /blpop|lpop|get\(|subscribe/i.test(f.texto) ? 'lectura' : 'ambas', evidencia: [evidencia(f, rd.index)], confianza: 'alta' })
        const io = /\bio\.(sockets\.)?emit\(|socket\.emit\(|io\.on\(\s*['"]connection/.exec(f.texto)
        if (io && de.startsWith('compose:') && m.get(de)!.capa === 'servidor') m.get(de)!.tipo = 'tiempo-real'
        else if (de.startsWith('compose:') && m.get(de)!.tipo === 'api' && (/express\.static\(|sendFile\(|res\.render\(|render_template\(|View\(/.test(f.texto))) m.get(de)!.tipo = 'web'
        if (io && m.hay('cliente:navegador')) m.unir({ de, a: 'cliente:navegador', protocolo: 'websocket', modo: 'asincrona', acceso: 'escritura', evidencia: [evidencia(f, io.index)], confianza: 'alta', nota: tr('motor-arquitectura.nota.empuja') })
      }
    }
    for (const [n, sv] of Object.entries(y.services)) {
      const de = idDe.get(n)
      if (!de) continue
      const deps = Array.isArray(sv?.depends_on) ? sv.depends_on as string[] : Object.keys((sv?.depends_on as object) ?? {})
      for (const d of deps) {
        const a2 = idDe.get(d)
        if (!a2) continue
        const t = m.get(a2)!
        m.unir({ de, a: a2, protocolo: t.tipo === 'base' ? 'sql' : t.tipo === 'cache' ? 'redis' : t.tipo === 'cola' ? 'cola' : 'https', modo: t.tipo === 'cola' ? 'asincrona' : 'sincrona', acceso: 'ambas', evidencia: [buscar(a, /depends_on/, 'config') ?? evArchivo(a.ruta, 'config')], origen: 'config', confianza: 'alta', nota: 'depends_on' })
      }
    }
    if (!host) hostDe('vps')
  }

  // ---------- plataformas
  const json = (a: Archivo) => { try { return JSON.parse(a.texto.replace(/^\s*\/\/.*$/gm, '')) as Record<string, unknown> } catch { return null } }
  const enSub = (nombre: string) => ctx.porRuta.get(nombre) ?? ctx.archivos.find((x) => x.ruta.endsWith(`/${nombre}`) && x.ruta.split('/').length <= 3)
  /** carpetas con su propio hosting (proxy/vercel.json): sus componentes se publican ahí */
  const hostCarpeta = new Map<string, string>()
  for (const [f, h] of [['vercel.json', 'vercel'], ['netlify.toml', 'netlify'], ['fly.toml', 'fly'], ['wrangler.toml', 'cloudflare'], ['wrangler.jsonc', 'cloudflare'], ['render.yaml', 'render'], ['railway.json', 'railway']] as const) for (const a of ctx.archivos.filter((x) => x.ruta.endsWith(`/${f}`) && x.ruta.split('/').length <= 3)) hostCarpeta.set(a.ruta.slice(0, -f.length), h)
  const vercel = enSub('vercel.json')
  const tardio: string[] = []
  const adapterVercel = ctx.tieneDep(/^(@sveltejs\/adapter-vercel|@astrojs\/vercel|@vercel\/remix|@vercel\/react-router|@nuxthub\/vercel)$/)
  // NuxtHub no fija proveedor en el repo (puede ir a Cloudflare u otro): no cuenta como declarado
  const adapterOtro = ctx.tieneDep(/^(@sveltejs\/adapter-(netlify|cloudflare|node)|@astrojs\/(netlify|cloudflare|node))$/)
  if (adapterVercel && !vercel) {
    dec({ tipo: 'vercel', archivo: adapterVercel.ev.archivo, resumen: tr('motor-arquitectura.adaptador', { nombre: adapterVercel.nombre }), evidencia: [{ ...adapterVercel.ev, origen: 'config' }] })
    hostDe('vercel')
  }
  if (adapterOtro && /netlify/.test(adapterOtro.nombre)) { dec({ tipo: 'netlify', archivo: adapterOtro.ev.archivo, resumen: tr('motor-arquitectura.adaptador', { nombre: adapterOtro.nombre }), evidencia: [{ ...adapterOtro.ev, origen: 'config' }] }); hostDe('netlify') }
  if (adapterOtro && /cloudflare/.test(adapterOtro.nombre)) { dec({ tipo: 'cloudflare', archivo: adapterOtro.ev.archivo, resumen: tr('motor-arquitectura.adaptador', { nombre: adapterOtro.nombre }), evidencia: [{ ...adapterOtro.ev, origen: 'config' }] }); hostDe('cloudflare') }
  if (vercel) {
    const j = json(vercel) ?? {}
    const crons = (j.crons as { path: string; schedule: string }[] | undefined) ?? []
    const reg = (j.regions as string[] | undefined)?.[0]
    if (reg) regiones.set('vercel', reg)
    dec({ tipo: 'vercel', archivo: vercel.ruta, resumen: [crons.length ? `${crons.length} cron` : '', reg ? tr('motor-arquitectura.region', { region: reg }) : '', j.functions ? 'functions' : '', j.rewrites ? 'rewrites' : ''].filter(Boolean).join(' · ') || 'vercel.json', evidencia: [evArchivo(vercel.ruta, 'config')] })
    if (crons.length) {
      m.comp({ id: 'servidor:cron', capa: 'servidor', tipo: 'cron', nombre: tr('motor-arquitectura.tareas'), tecnologia: 'Vercel Cron', evidencia: crons.slice(0, 4).map((c) => buscar(vercel, new RegExp(c.path.replace(/[/.*+?^${}()|[\]\\]/g, '\\$&')), 'config') ?? evArchivo('vercel.json', 'config')), origen: 'config', confianza: 'alta', detalle: { tareas: crons.map((c) => ({ nombre: c.path, cada: c.schedule })) } })
      const serv = s.servidor
      if (serv) m.unir({ de: 'servidor:cron', a: serv, protocolo: 'https', modo: 'asincrona', acceso: 'escritura', evidencia: [evArchivo('vercel.json', 'config')], origen: 'config', confianza: 'alta', nota: crons.map((c) => `GET ${c.path}`).join(', ').slice(0, 80) })
    }
    if (vercel.ruta.includes('/')) tardio.push('vercel')
    else hostDe('vercel')
  }
  const netlify = enSub('netlify.toml')
  if (netlify) {
    dec({ tipo: 'netlify', archivo: 'netlify.toml', resumen: [/\[functions\]/.test(netlify.texto) ? 'functions' : '', /\[\[redirects\]\]/.test(netlify.texto) ? 'redirects' : '', /\[\[plugins\]\]/.test(netlify.texto) ? 'plugins' : ''].filter(Boolean).join(' · ') || 'netlify.toml', evidencia: [buscar(netlify, /\[build\]/, 'config') ?? evArchivo('netlify.toml', 'config')] })
    hostDe('netlify')
  }
  const fly = enSub('fly.toml')
  if (fly) {
    const reg = /primary_region\s*=\s*['"]([\w-]+)['"]/.exec(fly.texto)?.[1]
    if (reg) regiones.set('fly', reg)
    const proc = /\[processes\]([\s\S]*?)(\n\[|$)/.exec(fly.texto)?.[1]
    const procesos = proc ? [...proc.matchAll(/^\s*(\w+)\s*=/gm)].map((x) => x[1]!) : []
    dec({ tipo: 'fly', archivo: 'fly.toml', resumen: [`app ${/^app\s*=\s*['"]([\w-]+)/m.exec(fly.texto)?.[1] ?? ''}`, reg ? tr('motor-arquitectura.region', { region: reg }) : '', procesos.length ? tr('motor-arquitectura.procesos', { lista: procesos.join(', ') }) : ''].filter(Boolean).join(' · '), evidencia: [buscar(fly, /^app\s*=/m, 'config') ?? evArchivo('fly.toml', 'config')] })
    if (procesos.some((p) => /worker/.test(p))) m.comp({ id: 'servidor:worker', capa: 'servidor', tipo: 'worker', nombre: 'Worker', evidencia: [buscar(fly, /worker\s*=/, 'config')!], origen: 'config', confianza: 'alta' })
    hostDe('fly')
  }
  for (const f of ['railway.json', 'railway.toml']) {
    const a = ctx.porRuta.get(f)
    if (!a) continue
    dec({ tipo: 'railway', archivo: f, resumen: /startCommand\s*[=:]\s*['"]([^'"]+)/.exec(a.texto)?.[1]?.slice(0, 80) ?? f, evidencia: [evArchivo(f, 'config')] })
    hostDe('railway')
  }
  for (const f of ['render.yaml', 'render.yml']) {
    const a = ctx.porRuta.get(f)
    if (!a) continue
    const y = ctx.yaml(a) as { services?: { type?: string; name?: string; plan?: string; region?: string; schedule?: string; runtime?: string; env?: string }[]; databases?: { name?: string; plan?: string; region?: string }[] } | null
    const svcs = y?.services ?? []
    dec({ tipo: 'render', archivo: f, resumen: [...svcs.map((x) => `${x.type ?? 'web'}:${x.name ?? ''}${x.plan ? ` (${x.plan})` : ''}`), ...(y?.databases ?? []).map((d) => `db:${d.name ?? ''}${d.plan ? ` (${d.plan})` : ''}`)].join(' · ').slice(0, 160), evidencia: [buscar(a, /^services\s*:/m, 'config') ?? evArchivo(f, 'config')] })
    for (const sv of svcs) {
      const ev = [buscar(a, new RegExp(`name\\s*:\\s*['"]?${(sv.name ?? '').replace(/[.-]/g, '\\$&')}\\b`), 'config') ?? evArchivo(f, 'config')]
      const tipo = sv.type === 'worker' || sv.type === 'bworker' ? 'worker' : sv.type === 'cron' ? 'cron' : sv.type === 'redis' || sv.type === 'keyvalue' ? 'cache' : 'web'
      const id = tipo === 'worker' ? 'servidor:worker' : tipo === 'cron' ? 'servidor:cron' : tipo === 'cache' ? (m.hay('datos:redis') ? 'datos:redis' : 'datos:redis') : s.servidor ?? `render:${sv.name}`
      if (!m.hay(id)) m.comp({ id, capa: tipo === 'cache' ? 'datos' : 'servidor', tipo: tipo === 'web' ? 'web' : tipo, nombre: sv.name ?? id, evidencia: ev, origen: 'config', confianza: 'alta' })
      else m.comp({ ...base(m, id), evidencia: ev, origen: 'config' })
      if (sv.schedule && tipo === 'cron') m.comp({ ...base(m, id), detalle: { tareas: [{ nombre: sv.name ?? 'cron', cada: sv.schedule }] } })
      unidades.push({ componente: id, proveedor: 'render', servicio: sv.type === 'web' ? 'Web Service' : sv.type === 'worker' ? 'Background Worker' : sv.type === 'cron' ? 'Cron Job' : sv.type === 'pserv' ? 'Private Service' : sv.type === 'keyvalue' || sv.type === 'redis' ? 'Key Value' : (sv.type ?? 'Web Service'), ...(sv.region ? { region: sv.region } : {}), ...(sv.plan ? { plan: sv.plan } : {}), costo: costoRender(sv.plan, sv.type), origen: 'config', evidencia: ev })
    }
    for (const d of y?.databases ?? []) {
      const ev = [buscar(a, /^databases\s*:/m, 'config') ?? evArchivo(f, 'config')]
      const id = [...m.componentes.values()].find((c) => c.capa === 'datos' && c.tipo === 'base')?.id ?? 'datos:postgres'
      m.comp({ id, capa: 'datos', tipo: 'base', nombre: m.get(id)?.nombre ?? 'Postgres', evidencia: ev, origen: 'config', confianza: 'alta' })
      unidades.push({ componente: id, proveedor: 'render', servicio: 'Postgres', ...(d.region ? { region: d.region } : {}), ...(d.plan ? { plan: d.plan } : {}), costo: costoRender(d.plan, 'postgres'), origen: 'config', evidencia: ev })
    }
    hostDe('render')
  }
  for (const f of ['wrangler.toml', 'wrangler.jsonc', 'wrangler.json']) {
    const a = enSub(f)
    if (!a) continue
    const partes: string[] = []
    const res: [RegExp, string, TipoComponente, Capa, string][] = [[/d1_databases/, 'datos:d1', 'base', 'datos', 'Cloudflare D1'], [/kv_namespaces/, 'datos:kv', 'cache', 'datos', 'Workers KV'], [/r2_buckets/, 'datos:r2', 'archivos', 'datos', 'Cloudflare R2'], [/\bqueues\b/, 'datos:cf-queues', 'cola', 'datos', 'Cloudflare Queues'], [/durable_objects/, 'servidor:durable-objects', 'tiempo-real', 'servidor', 'Durable Objects']]
    for (const [re, id, tipo, capa, nombre] of res) {
      const ev = buscar(a, re, 'config')
      if (!ev) continue
      partes.push(nombre)
      m.comp({ id, capa, tipo, nombre, proveedor: { id: 'cloudflare', nombre: 'Cloudflare', servicio: nombre, logo: null }, evidencia: [ev], origen: 'config', confianza: 'alta' })
      if (s.servidor) m.unir({ de: s.servidor, a: id, protocolo: 'interno', modo: tipo === 'cola' ? 'asincrona' : 'sincrona', acceso: 'ambas', evidencia: [ev], origen: 'config', confianza: 'alta', nota: 'binding' })
    }
    const crons = /crons\s*[=:]\s*\[([^\]]*)\]/.exec(a.texto)
    if (crons) m.comp({ id: 'servidor:cron', capa: 'servidor', tipo: 'cron', nombre: tr('motor-arquitectura.tareas'), tecnologia: 'Workers Cron Triggers', evidencia: [evidencia(a, crons.index, 'config')], origen: 'config', confianza: 'alta', detalle: { tareas: [...crons[1]!.matchAll(/['"]([^'"]+)['"]/g)].map((x) => ({ nombre: 'scheduled', cada: x[1] })) } })
    if (!s.servidor) m.comp({ id: 'servidor:api', capa: 'servidor', tipo: 'funcion', nombre: 'Worker', tecnologia: 'Cloudflare Workers', proveedor: { id: 'cloudflare', nombre: 'Cloudflare', servicio: 'Workers', logo: null }, evidencia: [evArchivo(f, 'config')], origen: 'config', confianza: 'alta' })
    dec({ tipo: 'cloudflare', archivo: f, resumen: [`worker ${/name\s*[=:]\s*['"]([\w-]+)/.exec(a.texto)?.[1] ?? ''}`, ...partes, crons ? 'cron' : ''].filter(Boolean).join(' · '), evidencia: [evArchivo(f, 'config')] })
    hostDe('cloudflare')
  }
  const proc = ctx.archivos.find((x) => /^Procfile$/.test(x.ruta))
  if (proc) {
    const lineas = todas(proc, /^(\w+)\s*:\s*(.+)$/m)
    dec({ tipo: 'procfile', archivo: 'Procfile', resumen: lineas.map((x) => x[1]).join(', '), evidencia: lineas.slice(0, 3).map((x) => evidencia(proc, x.index!, 'config')) })
    for (const x of lineas) {
      if (x[1] === 'worker') m.comp({ id: 'servidor:worker', capa: 'servidor', tipo: 'worker', nombre: 'Worker', tecnologia: x[2]!.slice(0, 60), evidencia: [evidencia(proc, x.index!, 'config')], origen: 'config', confianza: 'alta' })
      if (/^(clock|beat|scheduler)$/.test(x[1]!)) m.comp({ id: 'servidor:cron', capa: 'servidor', tipo: 'cron', nombre: tr('motor-arquitectura.tareas'), tecnologia: x[2]!.slice(0, 60), evidencia: [evidencia(proc, x.index!, 'config')], origen: 'config', confianza: 'alta' })
    }
    hostDe('heroku')
  }
  for (const a of ctx.archivos.filter((x) => /^\.github\/workflows\/[\w.-]+\.ya?ml$/.test(x.ruta))) {
    const crons = todas(a, /-\s*cron\s*:\s*['"]([^'"]+)['"]/)
    const deploy: [RegExp, string][] = [[/amondnet\/vercel-action|vercel\s+deploy|vercel\s+--prod/, 'vercel'], [/superfly\/flyctl-actions|flyctl\s+deploy|fly\s+deploy/, 'fly'], [/aws-actions\/|aws\s+(s3|ecs|lambda|cloudformation|deploy)|cdk\s+deploy|sam\s+deploy|serverless\s+deploy|sls\s+deploy/, 'aws'], [/cloudflare\/wrangler-action|wrangler\s+(deploy|publish)|pages\s+deploy/, 'cloudflare'], [/railway\s+up|railwayapp\//, 'railway'], [/render\.com\/deploy|RENDER_DEPLOY_HOOK/, 'render'], [/netlify\s+deploy|nwtgck\/actions-netlify/, 'netlify'], [/docker\/build-push-action|docker\s+push/, 'docker'], [/appleboy\/ssh-action|ssh\s+.*@/, 'vps'], [/google-github-actions\/deploy-cloudrun|gcloud\s+run\s+deploy/, 'gcp'], [/azure\/webapps-deploy/, 'azure']]
    const d = deploy.find(([re]) => re.test(a.texto))
    if (d) {
      dec({ tipo: 'github-actions', archivo: a.ruta, resumen: tr('motor-arquitectura.despliega_a', { destino: d[1] }), evidencia: [buscar(a, d[0], 'config')!] })
      if (d[1] !== 'docker') hostDe(d[1])
    }
    // un «schedule» de GitHub Actions es del CI (revisar dependencias, publicar…), no una tarea de la app
    void crons
  }

  for (const t of tardio) if (!ctx.archivos.some((x) => /^(wrangler\.(toml|jsonc?)|fly\.toml|render\.ya?ml|netlify\.toml|Procfile|serverless\.ya?ml)$/.test(x.ruta))) hostDe(t)
  // ---------- IaC: Terraform, CDK, Serverless, SST, SAM/CloudFormation, Kubernetes, Amplify
  let iac = false
  const tfBloques: { tipo: string; label: string; cuerpo: string; a: Archivo; i: number }[] = []
  const tfId = new Map<string, string>()
  const tfVariables: Evidencia[] = []
  for (const a of ctx.archivos.filter((x) => /\.tf$/.test(x.ruta))) {
    const reg = /provider\s+"aws"\s*\{[^}]*region\s*=\s*"([\w-]+)"/.exec(a.texto)?.[1]
    if (reg) regiones.set('aws', reg)
    // variables que reciben un recurso hecho fuera del IaC (bucket/tabla/regla «override», nombres o ARNs)
    for (const x of todas(a, /^variable\s+"(\w*(override|bucket|arn|rule_set|table_name|queue_url|domain|zone_id)\w*)"/m)) tfVariables.push(evidencia(a, x.index!, 'config'))
    const rs = todas(a, /^\s*resource\s+"([\w]+)"\s+"([\w-]+)"/m)
    if (!rs.length) continue
    iac = true
    dec({ tipo: 'terraform', archivo: a.ruta, resumen: `${tr('motor-arquitectura.recursos', { n: rs.length })}: ${[...new Set(rs.map((x) => x[1]!.replace(/^(aws|google|azurerm|cloudflare|vercel|digitalocean)_/, '$1:')))].slice(0, 6).join(', ')}`.slice(0, 160), evidencia: [evidencia(a, rs[0]!.index!, 'config')] })
    rs.forEach((x, k) => tfBloques.push({ tipo: x[1]!, label: x[2]!, cuerpo: a.texto.slice(x.index!, rs[k + 1]?.index ?? a.texto.length), a, i: x.index! }))
    for (const x of rs) {
      const svc = TF.find(([re]) => re.test(x[1]!))?.[1]
      if (!svc) continue
      const cuerpo = a.texto.slice(x.index!, x.index! + 800)
      const nombre = svc === 'ses' ? null : /(?:bucket|name|function_name|table_name)\s*=\s*"([\w.-]+)"/.exec(cuerpo)?.[1] ?? x[2]!
      tfId.set(`${x[1]}.${x[2]}`, awsIac(m, svc, nombre, evidencia(a, x.index!, 'config')) ?? '')
    }
    // Cloudflare: Worker, D1, cron
    for (const x of rs.filter((y) => /^cloudflare_(workers?_script|d1_database|workers_cron_trigger|r2_bucket|workers_kv_namespace)$/.test(y[1]!))) {
      const ev = evidencia(a, x.index!, 'config')
      if (/d1/.test(x[1]!)) m.comp({ id: 'datos:d1', capa: 'datos', tipo: 'base', nombre: 'Cloudflare D1', proveedor: { id: 'cloudflare', nombre: 'Cloudflare', servicio: 'D1', logo: null }, evidencia: [ev], origen: 'config', confianza: 'alta' })
      else if (/cron/.test(x[1]!)) m.comp({ id: 'servidor:cron', capa: 'servidor', tipo: 'cron', nombre: tr('motor-arquitectura.tareas'), tecnologia: 'Workers Cron Triggers', evidencia: [ev], origen: 'config', confianza: 'alta', detalle: { tareas: [...a.texto.slice(x.index!, x.index! + 600).matchAll(/["']([*\d/,\- ]+ [*\d/,\- ]+ [*\d/,\- ]+ [*\d/,\- ]+ [*\d/,\- ]+)["']/g)].map((y) => ({ nombre: 'scheduled', cada: y[1] })) } })
      else if (/r2/.test(x[1]!)) m.comp({ id: 'datos:r2', capa: 'datos', tipo: 'archivos', nombre: 'Cloudflare R2', proveedor: { id: 'cloudflare', nombre: 'Cloudflare', servicio: 'R2', logo: null }, evidencia: [ev], origen: 'config', confianza: 'alta' })
      else if (/kv/.test(x[1]!)) m.comp({ id: 'datos:kv', capa: 'datos', tipo: 'cache', nombre: 'Workers KV', proveedor: { id: 'cloudflare', nombre: 'Cloudflare', servicio: 'KV', logo: null }, evidencia: [ev], origen: 'config', confianza: 'alta' })
      hostDe('cloudflare')
    }
  }
  // relaciones entre recursos de Terraform: integración API→Lambda, regla SES→Lambda/S3, destinos y fuentes de eventos
  const refs = (t: string) => [...t.matchAll(/\b(aws_\w+)\.([\w-]+)/g)].map((x) => tfId.get(`${x[1]}.${x[2]}`)).filter((x): x is string => !!x)
  const ev0 = (b: (typeof tfBloques)[number]) => evidencia(b.a, b.i, 'config')
  const une = (de: string | undefined, a: string | undefined, protocolo: 'https' | 'interno' | 'cola' | 'sdk', modo: 'sincrona' | 'asincrona', ev: Evidencia, nota?: string) => de && a && m.unir({ de, a, protocolo, modo, acceso: 'escritura', evidencia: [ev], origen: 'config', confianza: 'alta', ...(nota ? { nota } : {}) })
  const apiGw = [...m.componentes.keys()].find((k) => k.startsWith('aws:apigateway'))
  for (const b of tfBloques) {
    if (/^aws_apigatewayv2_integration$|^aws_api_gateway_integration$/.test(b.tipo)) for (const r of refs(b.cuerpo).filter((x) => x.startsWith('aws:lambda'))) une(apiGw, r, 'https', 'sincrona', ev0(b), tr('motor-arquitectura.nota.integracion'))
    if (/^aws_ses_receipt_rule$/.test(b.tipo)) {
      const ses = tfId.get(`${b.tipo}.${b.label}`)
      for (const r of refs(b.cuerpo)) une(ses, r, r.startsWith('aws:lambda') ? 'interno' : 'sdk', 'asincrona', ev0(b), r.startsWith('aws:s3') ? tr('motor-arquitectura.nota.guarda_correo') : tr('motor-arquitectura.nota.invoca'))
    }
    if (/^aws_lambda_function_event_invoke_config$/.test(b.tipo)) {
      const [fn, ...dest] = refs(b.cuerpo)
      for (const d of dest) une(fn, d, 'cola', 'asincrona', ev0(b), 'destino')
    }
    if (/^aws_lambda_event_source_mapping$/.test(b.tipo)) {
      const rr = refs(b.cuerpo)
      une(rr.find((x) => !x.startsWith('aws:lambda')), rr.find((x) => x.startsWith('aws:lambda')), 'cola', 'asincrona', ev0(b), tr('motor-arquitectura.nota.dispara'))
    }
    if (/^aws_s3_bucket_notification$/.test(b.tipo)) {
      const rr = refs(b.cuerpo)
      for (const d of rr.filter((x) => !x.startsWith('aws:s3'))) une(rr.find((x) => x.startsWith('aws:s3')), d, 'interno', 'asincrona', ev0(b), tr('motor-arquitectura.nota.notificacion'))
    }
  }
  // una API pública siempre tiene quien la llame
  if (apiGw && !m.hay('cliente:navegador') && !m.hay('cliente:movil')) {
    m.comp({ id: 'cliente:navegador', capa: 'cliente', tipo: 'navegador', nombre: tr('motor-arquitectura.clientes_api'), tecnologia: 'HTTP', evidencia: m.get(apiGw)!.evidencia.slice(0, 1), origen: 'config', confianza: 'media' })
  }
  if (apiGw && m.hay('cliente:navegador')) m.unir({ de: 'cliente:navegador', a: apiGw, protocolo: 'https', modo: 'sincrona', acceso: 'ambas', evidencia: m.get(apiGw)!.evidencia.slice(0, 1), origen: 'config', confianza: 'alta' })
  if (tfVariables.length) m.consolaIaC = tfVariables
  const programado = ctx.codigo.find((a) => /\basync\s+scheduled\s*\(|addEventListener\(\s*['"]scheduled['"]/.test(a.texto))
  if (programado && (m.hay('servidor:cron') || ctx.archivos.some((x) => /crons\s*=/.test(x.texto) && /wrangler/.test(x.ruta)))) m.comp({ id: 'servidor:cron', capa: 'servidor', tipo: 'cron', nombre: tr('motor-arquitectura.tareas'), tecnologia: 'Workers Cron Triggers', evidencia: [buscar(programado, /scheduled/)!], confianza: 'alta' })
  for (const a of ctx.codigo.filter((x) => /['"]aws-cdk-lib(\/[\w-]+)?['"]|['"]@aws-cdk\//.test(x.texto))) {
    iac = true
    dec({ tipo: 'cdk', archivo: a.ruta, resumen: 'AWS CDK', evidencia: [buscar(a, /aws-cdk/, 'config')!] })
    for (const [re, svc] of CDK) for (const x of todas(a, new RegExp(`new\\s+(?:\\w+\\.)?${re.source.replace(/^\\b/, '')}\\s*this\\s*,\\s*['"\`]([\\w-]+)['"\`]`))) awsIac(m, svc, x[x.length - 1]!, evidencia(a, x.index!, 'config'))
  }
  for (const a of ctx.archivos.filter((x) => /(^|\/)serverless\.ya?ml$/.test(x.ruta))) {
    iac = true
    const y = ctx.yaml(a) as { provider?: { name?: string; region?: string; runtime?: string }; functions?: Record<string, { handler?: string; events?: Record<string, unknown>[] }> } | null
    if (y?.provider?.region) regiones.set('aws', y.provider.region)
    const fns = Object.entries(y?.functions ?? {})
    dec({ tipo: 'serverless', archivo: a.ruta, resumen: `${y?.provider?.name ?? 'aws'} · ${tr('motor-arquitectura.funciones', { n: fns.length })}${y?.provider?.runtime ? ` · ${y.provider.runtime}` : ''}`, evidencia: [evArchivo(a.ruta, 'config')] })
    for (const [n, f] of fns) {
      const ev = buscar(a, new RegExp(`^\\s{2}${n}\\s*:`, 'm'), 'config') ?? evArchivo(a.ruta, 'config')
      awsIac(m, 'lambda', n, ev)
      for (const e of f?.events ?? []) {
        if ('http' in e || 'httpApi' in e) { awsIac(m, 'apigateway', null, ev); m.unir({ de: 'aws:apigateway', a: `aws:lambda:${n.toLowerCase()}`, protocolo: 'https', modo: 'sincrona', acceso: 'ambas', evidencia: [ev], origen: 'config', confianza: 'alta' }) }
        if ('schedule' in e) m.comp({ id: 'servidor:cron', capa: 'servidor', tipo: 'cron', nombre: tr('motor-arquitectura.tareas'), tecnologia: 'EventBridge schedule', evidencia: [ev], origen: 'config', confianza: 'alta', detalle: { tareas: [{ nombre: n, cada: String((e as { schedule: unknown }).schedule).slice(0, 40) }] } })
        if ('sqs' in e) { awsIac(m, 'sqs', null, ev); m.unir({ de: 'aws:sqs', a: `aws:lambda:${n.toLowerCase()}`, protocolo: 'cola', modo: 'asincrona', acceso: 'lectura', evidencia: [ev], origen: 'config', confianza: 'alta' }) }
      }
    }
    hostDe('aws')
  }
  const sst = ctx.codigo.find((a) => /(^|\/)sst\.config\.(t|j)s$/.test(a.ruta))
  if (sst) {
    iac = true
    const comps = todas(sst, /new\s+sst\.aws\.(\w+)\(\s*['"`]([\w-]+)['"`]/)
    dec({ tipo: 'cdk', archivo: sst.ruta, resumen: `SST: ${comps.map((x) => `${x[1]}(${x[2]})`).join(', ')}`.slice(0, 160), evidencia: [evArchivo(sst.ruta, 'config')] })
    const MAP: Record<string, string> = { Bucket: 's3', Queue: 'sqs', Function: 'lambda', Dynamo: 'dynamodb', Postgres: 'rds', Aurora: 'rds', Cron: 'eventbridge', Email: 'ses', CognitoUserPool: 'cognito', SnsTopic: 'sns', Redis: 'elasticache', ApiGatewayV2: 'apigateway', Router: 'cloudfront', Nextjs: 'lambda', StaticSite: 'cloudfront' }
    for (const x of comps) if (MAP[x[1]!]) awsIac(m, MAP[x[1]!]!, x[2]!, evidencia(sst, x.index!, 'config'))
    hostDe('aws')
  }
  for (const a of ctx.archivos.filter((x) => /(^|\/)(template|samconfig)\.ya?ml$|\.template\.(json|ya?ml)$/.test(x.ruta) && /AWSTemplateFormatVersion|AWS::Serverless/.test(x.texto))) {
    iac = true
    const rs = todas(a, /Type\s*:\s*['"]?AWS::([\w:]+)/)
    dec({ tipo: 'cdk', archivo: a.ruta, resumen: `CloudFormation/SAM: ${tr('motor-arquitectura.recursos', { n: rs.length })}`, evidencia: [evArchivo(a.ruta, 'config')] })
    const MAP: Record<string, string> = { 'S3::Bucket': 's3', 'SQS::Queue': 'sqs', 'Serverless::Function': 'lambda', 'Lambda::Function': 'lambda', 'DynamoDB::Table': 'dynamodb', 'Serverless::SimpleTable': 'dynamodb', 'Serverless::Api': 'apigateway', 'Serverless::HttpApi': 'apigateway', 'SNS::Topic': 'sns', 'Cognito::UserPool': 'cognito', 'Events::Rule': 'eventbridge', 'RDS::DBInstance': 'rds' }
    for (const x of rs) if (MAP[x[1]!]) awsIac(m, MAP[x[1]!]!, /^\s{2}(\w+)\s*:\s*$/m.exec(a.texto.slice(Math.max(0, x.index! - 200), x.index!).split('\n').slice(-2).join('\n'))?.[1] ?? null, evidencia(a, x.index!, 'config'))
    hostDe('aws')
  }
  const k8s = ctx.archivos.filter((x) => /\.ya?ml$/.test(x.ruta) && /^apiVersion:\s*\S+\s*\n(?:[\s\S]*\n)?kind:\s*(Deployment|StatefulSet|CronJob|Ingress)\b/m.test(x.texto))
  if (k8s.length) {
    dec({ tipo: 'k8s', archivo: k8s[0]!.ruta, resumen: tr('motor-arquitectura.k8s', { n: k8s.length }), evidencia: k8s.slice(0, 3).map((a) => buscar(a, /^kind:/m, 'config')!) })
    hostDe('k8s')
  }
  const amplify = ctx.porRuta.get('amplify.yml') ?? ctx.archivos.find((a) => /(^|\/)amplify\/backend\.(t|j)s$/.test(a.ruta))
  if (amplify) {
    dec({ tipo: 'amplify', archivo: amplify.ruta, resumen: 'AWS Amplify', evidencia: [evArchivo(amplify.ruta, 'config')] })
    hostDe('aws')
  }
  if (!host && iac) hostDe('aws')
  if (!host && m.componentes.size && [...m.componentes.keys()].some((k) => k.startsWith('aws:lambda'))) hostDe('aws')

  // ---------- unidades y costos
  const precios = o.precios ?? cargarPrecios()
  const origenPlan: 'config' | 'recomendado' = declarado.some((d) => d.tipo !== 'docker' && d.tipo !== 'github-actions') || (declarado.some((d) => d.tipo === 'github-actions' && !/^cron/.test(d.resumen))) ? 'config' : 'recomendado'
  let receta: Despliegue['receta']
  if (origenPlan === 'recomendado' || !host) {
    // recomendado: con disco si guarda en SQLite o disco local; sin servidor → estático; si no, el hosting según el stack
    const sqlite = [...m.componentes.values()].some((c) => c.id === 'datos:sqlite' || c.id === 'datos:disco')
    const tr2 = m.hay('servidor:ws') || m.hay('servidor:worker')
    host = !s.servidor && !m.hay('servidor:web') ? 'cloudflare' : sqlite || tr2 || m.hay('servidor:api') ? 'render' : ctx.tieneDep(/^next$/) ? 'vercel' : 'render'
    receta = { id: host, nombre: precios.hosting[host]?.nombre ?? host }
  }
  const h = host!
  const escala = (p: [number, number, number] | undefined, i: number, est = false, fuente?: string, nota?: string): Costo => ({ mes: p ? p[i]! : null, estimado: est || !p, ...(fuente ? { fuente } : {}), ...(nota ? { nota } : {}) })
  const yaUnidad = new Set(unidades.map((u) => u.componente))
  const vps = h === 'vps' || h === 'k8s'
  const evRec: Evidencia[] = []
  const unidad = (c: Componente, proveedor: string, servicio: string, p: [number, number, number] | undefined, extra: Partial<Unidad> & { fuente?: string; est?: boolean; nota?: string } = {}) => {
    if (yaUnidad.has(c.id)) return
    yaUnidad.add(c.id)
    const declaradoAqui = c.origenes.includes('config') && origenPlan === 'config'
    unidades.push({ componente: c.id, proveedor, servicio, ...(regiones.get(proveedor) ? { region: regiones.get(proveedor) } : {}), costo: escala(p, 0, extra.est || !(c.origenes.includes('config') && origenPlan === 'config'), extra.fuente, extra.nota), origen: declaradoAqui || c.origen === 'cuenta' || c.origen === 'persona' ? c.origen === 'cuenta' || c.origen === 'persona' ? c.origen : 'config' : origenPlan === 'config' && c.origen === 'codigo' ? 'codigo' : 'recomendado', evidencia: c.evidencia.slice(0, 2).concat(evRec), ...(extra.plan ? { plan: extra.plan } : {}) })
    precioDe.set(c.id, p ?? null)
  }
  /** precio por escala de cada unidad; null = desconocido */
  const precioDe = new Map<string, [number, number, number] | null>()
  for (const u of unidades) precioDe.set(u.componente, u.costo.mes === null ? null : [u.costo.mes, u.costo.mes, u.costo.mes])
  const hp = precios.hosting[h]
  for (const c of m.componentes.values()) {
    const prov = c.proveedor?.id
    if (c.capa === 'cliente') continue
    if (c.id.startsWith('aws:') || prov === 'aws') { unidad(c, 'aws', c.proveedor?.servicio ?? 'AWS', c.tipo === 'funcion' || c.tipo === 'api' ? precios.hosting.aws?.precio : undefined, { est: true, fuente: precios.hosting.aws?.fuente, nota: tr('arquitectura.motor.costo.por_uso') }); continue }
    if (c.padre) continue
    if (c.capa === 'servidor') {
      if (c.tipo === 'auth') continue
      if (c.tipo === 'worker') unidad(c, vps ? 'vps' : h, vps ? 'contenedor' : 'worker', vps ? [0, 0, 0] : precios.servicios.worker?.precio, { fuente: precios.servicios.worker?.fuente, est: precios.servicios.worker?.estimado })
      else if (c.tipo === 'cron') unidad(c, h, 'cron', precios.servicios.cron?.precio, { fuente: precios.servicios.cron?.fuente })
      else if ([...hostCarpeta].some(([d]) => c.evidencia.some((e) => e.archivo.startsWith(d)))) {
        const hc = [...hostCarpeta].find(([d]) => c.evidencia.some((e) => e.archivo.startsWith(d)))![1]
        unidad(c, hc, precios.hosting[hc]?.nombre ?? hc, precios.hosting[hc]?.precio, { fuente: precios.hosting[hc]?.fuente, est: precios.hosting[hc]?.estimado })
      } else if (c.id === s.servidor || c.tipo === 'web' || c.tipo === 'api' || c.tipo === 'funcion') unidad(c, h, vps ? (precios.vps.chico.nombre) : (hp?.nombre ?? h), vps ? [precios.vps.chico.precio, precios.vps.medio.precio, precios.vps.grande.precio] : (c.id === s.servidor || !yaUnidad.size ? hp?.precio : [0, 0, 0]), { fuente: vps ? precios.vps.chico.fuente : hp?.fuente, est: hp?.estimado })
      continue
    }
    if (c.capa === 'datos') {
      if (c.tipo === 'base' && (prov === 'firebase' || /firestore|firebase/i.test(`${c.id} ${c.nombre}`))) {
        const fb = precios.hosting.firebase
        unidad(c, 'firebase', c.proveedor?.servicio ?? 'Firebase', fb?.precio, { est: true, fuente: fb?.fuente, nota: fb?.nota })
        continue
      }
      const k = c.tipo === 'base' ? (prov === 'supabase' || /postgres/i.test(c.nombre) ? 'postgres' : /mysql/i.test(c.nombre) ? 'mysql' : /mongo/i.test(c.nombre) ? 'mongodb' : /sqlite|d1|turso/i.test(c.nombre) ? 'sqlite' : 'postgres') : c.tipo === 'cache' ? (c.id === 'datos:cache-memoria' || c.id === 'datos:kv' ? null : 'redis') : c.tipo === 'archivos' ? (c.id === 'datos:disco' ? null : 's3') : c.tipo === 'busqueda' ? 'search' : c.tipo === 'cola' ? (c.id === 'datos:cola' && /sobre (Redis|la base)/.test(c.tecnologia ?? '') ? null : 'queue') : null
      const enVps = vps && c.origenes.includes('config')
      const p = !k || enVps || (h === 'cloudflare' && /^datos:(d1|kv|r2|cf-queues)$/.test(c.id)) ? [0, 0, 0] as [number, number, number] : precios.servicios[k]?.precio
      unidad(c, enVps ? 'vps' : prov ?? (k === 'postgres' ? 'supabase' : k === 'redis' ? 'upstash' : k === 's3' ? 'cloudflare' : k === 'sqlite' ? h : h), enVps ? 'contenedor' : k ? (precios.servicios[k]?.nombre ?? k) : c.nombre, p, { fuente: k ? precios.servicios[k]?.fuente : undefined, est: k ? precios.servicios[k]?.estimado : false })
      continue
    }
    if (c.capa === 'terceros' || c.capa === 'observabilidad') {
      const k = c.tipo === 'correo' ? 'email' : c.tipo === 'pagos' ? 'payments' : c.tipo === 'ia' ? 'ai' : c.tipo === 'auth' ? 'auth' : c.tipo === 'tiempo-real' ? 'realtime' : c.capa === 'observabilidad' ? 'observability' : null
      const x = k ? precios.servicios[k] : undefined
      unidad(c, prov ?? c.id.split(':')[1]!, c.proveedor?.servicio ?? c.nombre, x?.precio ?? [0, 0, 0], { est: !x || x.estimado, fuente: x?.fuente, nota: x?.nota })
    }
  }
  // lo que va dentro de otro (middleware en la web, auth en la API…): misma unidad de despliegue, sin costo aparte
  if (s.servidor && m.hay('borde:middleware') && !m.get('borde:middleware')!.padre) m.get('borde:middleware')!.padre = s.servidor
  for (const c of m.componentes.values()) {
    if (!c.padre || yaUnidad.has(c.id) || c.capa === 'cliente') continue
    const pu = unidades.find((u) => u.componente === c.padre)
    if (!pu) continue
    yaUnidad.add(c.id)
    unidades.push({ componente: c.id, proveedor: pu.proveedor, servicio: pu.servicio, ...(pu.region ? { region: pu.region } : {}), incluidoEn: c.padre, costo: { mes: 0, estimado: pu.costo.estimado }, origen: pu.origen, evidencia: c.evidencia.slice(0, 2) })
    precioDe.set(c.id, [0, 0, 0])
  }
  // Vercel sin región declarada: la que usa por defecto (iad1, Washington D.C.), marcada como tal
  for (const u of unidades) if (u.proveedor === 'vercel' && !u.region) Object.assign(u, { region: 'iad1', regionPorDefecto: true })
  const mesDe = (u: Unidad, i: number): number | null => { const p = precioDe.get(u.componente); return p === undefined ? u.costo.mes : p === null ? null : p[i]! }
  const total = (i: number): Costo => {
    const xs = unidades.map((u) => mesDe(u, i))
    return { mes: Math.round(xs.reduce<number>((s2, x) => s2 + (x ?? 0), 0) * 100) / 100, estimado: unidades.some((u) => u.costo.estimado) || xs.some((x) => x === null) }
  }
  const porEscala = (i: number) => unidades.map((u) => ({ componente: u.componente, costo: { ...u.costo, mes: mesDe(u, i) }, ...(u.plan ? { plan: u.plan } : {}) }))
  const ahoraEnComputador = origenPlan === 'recomendado'
  const escenarios: Escenario[] = [
    ahoraEnComputador
      ? { id: 'ahora', nombre: tr('arquitectura.motor.escenario.ahora'), personas: null, total: { mes: 0, estimado: false }, unidades: unidades.map((u) => ({ componente: u.componente, costo: { mes: 0, estimado: false } })), supuestos: [tr('arquitectura.motor.escenario.supuesto_computador')] }
      : { id: 'ahora', nombre: tr('arquitectura.motor.escenario.ahora'), personas: null, total: total(0), unidades: porEscala(0), supuestos: [tr('arquitectura.motor.escenario.supuesto_declarado')] },
    { id: 'publicar', nombre: tr('arquitectura.motor.escenario.publicar'), personas: 1000, total: total(0), unidades: porEscala(0), supuestos: [tr('arquitectura.motor.escenario.supuesto_prototipo'), ...(origenPlan === 'recomendado' ? [tr('arquitectura.motor.escenario.supuesto_recomendado', { host: hp?.nombre ?? h })] : [])] },
    { id: 'crecer', nombre: tr('arquitectura.motor.escenario.crecer'), personas: 25000, total: total(1), unidades: porEscala(1), supuestos: [tr('arquitectura.motor.escenario.supuesto_medio'), tr('arquitectura.motor.escenario.supuesto_uso')] },
  ]
  return { origen: origenPlan, declarado, unidades, escenarios, ...(receta ? { receta } : {}) }
}

const posixJoin = (a: string, b: string) => posix.normalize(posix.join(a, b)).replace(/^\.\/|\/$/g, '')
function base(m: Modelo, id: string) {
  const c = m.get(id)!
  return { id, capa: c.capa, tipo: c.tipo, nombre: c.nombre }
}
function awsIac(m: Modelo, svc: string, nombre: string | null, ev: Evidencia): string | undefined {
  const def = AWS[svc]
  if (!def) return undefined
  const [tipo, capa] = TIPO_AWS[svc] ?? ['nube', 'terceros']
  // fusiona con lo visto en el código: mismo servicio y mismo nombre de recurso, o el genérico aws:<svc>
  const id = nombre ? `aws:${svc}:${nombre.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').slice(0, 60)}` : `aws:${svc}`
  const existente = m.hay(id) ? id : !nombre && [...m.componentes.keys()].find((k) => k.startsWith(`aws:${svc}`))
  return m.comp({ id: existente || id, capa, tipo, nombre: nombre ? `${def.servicio.replace(/^(Amazon|AWS) /, '')} · ${nombre}` : def.servicio.replace(/^(Amazon|AWS) /, ''), proveedor: { id: 'aws', nombre: 'AWS', servicio: def.servicio, logo: null, aws: { servicio: def.servicio, archivo: def.archivo } }, evidencia: [ev], origen: 'config', confianza: 'alta', ...(nombre ? { detalle: { recursos: [nombre] } } : {}) }).id
}
const PLANES_RENDER: Record<string, number> = { free: 0, starter: 7, standard: 25, pro: 85, 'pro plus': 175, basic_256mb: 6, 'basic-256mb': 6, basic_1gb: 19, 'basic-1gb': 19 }
function costoRender(plan: string | undefined, tipo: string | undefined): Costo {
  const p = plan?.toLowerCase()
  if (p && p in PLANES_RENDER) return { mes: PLANES_RENDER[p]!, estimado: false, fuente: 'https://render.com/pricing' }
  return { mes: tipo === 'postgres' ? 0 : 7, estimado: true, fuente: 'https://render.com/pricing', nota: tr('motor-arquitectura.nota.plan') }
}
let cache: Precios | null = null
export function cargarPrecios(): Precios {
  return (cache ??= loadPrecios(join(PUZEL_ROOT, 'data', 'infra', 'precios.yml')))
}
void logo
