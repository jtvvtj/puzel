/**
 * Rasgos de infraestructura de una app, leídos de su configuración (docker-compose, .env.example, wrangler,
 * vercel.json, fly.toml, render.yaml…) y de sus dependencias. Determinista y sin ejecutar nada: solo texto.
 *
 * Un rasgo es `familia:valor`:
 *   host:*  dónde corre      (vercel, cloudflare, netlify, fly, render, railway, heroku, aws, gcp, firebase, k8s, vps)
 *   fw:*    con qué está hecha (nextjs, vite, fastapi, go…)
 *   svc:*   qué necesita      (postgres, mysql, mongodb, sqlite, redis, s3, search, queue, email, payments, ai,
 *                              ai-local, auth, realtime, cron, worker, observability, supabase)
 *   cf:*    piezas de Cloudflare (d1, kv, r2, durable-objects, queues)
 * `evidence` dice de dónde salió cada rasgo (para explicarlo en la recomendación).
 */
import { detectInfra } from './infra'

export interface InfraSources {
  rootFiles?: string[] | null
  deps?: string[] | null
  stack?: string[] | null
  /** lenguaje principal del repo (si el stack no dice el framework) */
  language?: string | null
  /** nombre de archivo → texto (solo los de configuración de infra) */
  files?: Record<string, string>
}

export interface InfraFeatures {
  features: string[]
  evidence: Record<string, string>
}

/** Orden = prioridad: full-stack primero, luego el backend (decide dónde corre la app), y el frontend al final. */
export const FRAMEWORKS = ['nextjs', 'nuxt', 'sveltekit', 'remix', 'nestjs', 'hono', 'express', 'fastify', 'django', 'fastapi', 'flask', 'rails', 'laravel', 'symfony', 'phoenix', 'spring', 'dotnet', 'go', 'rust', 'expo', 'react-native', 'flutter', 'electron', 'tauri', 'astro', 'angular', 'vite'] as const

const LANG_FW: Record<string, string> = { Go: 'go', Rust: 'rust', Python: 'fastapi', PHP: 'laravel', Ruby: 'rails', Java: 'spring', Kotlin: 'spring', 'C#': 'dotnet', Elixir: 'phoenix', TypeScript: 'express', JavaScript: 'express' }

const IMAGE_SVC: [RegExp, string][] = [
  [/(^|\/)(postgres|postgis|pgvector|timescaledb|supabase\/postgres|cloudnative-pg)\b/, 'postgres'],
  [/(^|\/)(mysql|mariadb|percona)\b/, 'mysql'],
  [/(^|\/)mongo(db)?\b/, 'mongodb'],
  [/(^|\/)(redis|valkey|keydb|dragonfly(db)?)\b/, 'redis'],
  [/(^|\/)clickhouse/, 'clickhouse'],
  [/(^|\/)(minio|seaweedfs|garage|localstack)\b/, 's3'],
  [/(^|\/)(meilisearch|typesense|elasticsearch|opensearch|manticore|qdrant|weaviate|chroma|milvus)\b/, 'search'],
  [/(^|\/)(rabbitmq|kafka|redpanda|nats|bitnami\/kafka)\b/, 'queue'],
  [/(^|\/)(ollama|vllm|localai|text-generation-inference)\b/, 'ai-local'],
  [/(^|\/)(grafana|prometheus|loki|jaeger|otel)/, 'observability'],
]

export const ENV_SVC: [RegExp, string][] = [
  [/^(REDIS|UPSTASH_REDIS|KV_REST|VALKEY)/, 'redis'],
  [/^(S3_|AWS_S3|AWS_BUCKET|R2_|MINIO_|STORAGE_(BUCKET|ENDPOINT)|BUCKET_NAME|BLOB_READ_WRITE)/, 's3'],
  [/^(SMTP_|RESEND_|SENDGRID_|POSTMARK_|MAILGUN_|EMAIL_SERVER|MAIL_HOST)/, 'email'],
  [/^(STRIPE_|LEMONSQUEEZY_|LEMON_SQUEEZY|PADDLE_|POLAR_|MERCADOPAGO_|MP_ACCESS_TOKEN|PAYPAL_)/, 'payments'],
  [/^(OPENAI_|ANTHROPIC_|GEMINI_|GOOGLE_GENERATIVE|GROQ_|MISTRAL_|OPENROUTER_|DEEPSEEK_|AZURE_OPENAI)/, 'ai'],
  [/^(OLLAMA_)/, 'ai-local'],
  [/^(CLERK_|AUTH0_|NEXTAUTH_|BETTER_AUTH|AUTH_SECRET|KINDE_|WORKOS_|LUCIA_)/, 'auth'],
  [/^(SENTRY_|POSTHOG_|NEXT_PUBLIC_POSTHOG|AXIOM_|DATADOG_)/, 'observability'],
  [/^(MEILI|TYPESENSE_|ELASTIC|ALGOLIA_|QDRANT_|PINECONE_)/, 'search'],
  [/^(NEXT_PUBLIC_SUPABASE|SUPABASE_|VITE_SUPABASE)/, 'supabase'],
  [/^(RABBITMQ_|AMQP_|KAFKA_|NATS_|QSTASH_)/, 'queue'],
  [/^(PUSHER_|ABLY_|LIVEBLOCKS_|SOCKET_)/, 'realtime'],
]

const DEP_SVC: [RegExp, string][] = [
  [/^(pg|postgres|@neondatabase\/serverless|@vercel\/postgres|pg-promise)$/, 'postgres'],
  [/^(mysql2?|@planetscale\/database)$/, 'mysql'],
  [/^(mongoose|mongodb)$/, 'mongodb'],
  [/^(better-sqlite3|sqlite3|@libsql\/client|@prisma\/adapter-libsql)$/, 'sqlite'],
  [/^(ioredis|redis|@upstash\/redis|@vercel\/kv)$/, 'redis'],
  [/^(bullmq|bull|bee-queue|@upstash\/qstash|amqplib|kafkajs)$/, 'queue'],
  [/^(@aws-sdk\/client-s3|minio|@vercel\/blob|uploadthing)$/, 's3'],
  [/^(socket\.io|ws|pusher|ably|@liveblocks\/client|partysocket|y-websocket)$/, 'realtime'],
  [/^(stripe|@stripe\/stripe-js|@lemonsqueezy\/lemonsqueezy\.js|mercadopago|@mercadopago\/sdk-react|@paypal\/react-paypal-js)$/, 'payments'],
  [/^(openai|@anthropic-ai\/sdk|ai|@ai-sdk\/openai|@google\/generative-ai|langchain|@langchain\/core)$/, 'ai'],
  [/^(resend|nodemailer|@sendgrid\/mail|postmark)$/, 'email'],
  [/^(next-auth|@auth\/core|better-auth|@clerk\/nextjs|@clerk\/clerk-react|lucia)$/, 'auth'],
  [/^(@supabase\/supabase-js|@supabase\/ssr)$/, 'supabase'],
  [/^(node-cron|cron|@trigger\.dev\/sdk|inngest)$/, 'cron'],
  [/^(@sentry\/(nextjs|node|react)|posthog-js)$/, 'observability'],
]

const HOST_OF: Record<string, string> = { cloudflare: 'cloudflare', vercel: 'vercel', netlify: 'netlify', fly: 'fly', render: 'render', railway: 'railway', heroku: 'heroku', aws: 'aws', gcp: 'gcp', firebase: 'firebase', kubernetes: 'k8s', docker: 'vps' }

/** Imágenes de un docker-compose (y cuántos servicios se construyen desde el propio repo). */
export function composeServices(text: string): { images: string[]; builds: number } {
  const images = [...text.matchAll(/^\s*image:\s*["']?([^\s"'#]+)/gm)].map((m) => m[1]!.toLowerCase())
  const builds = [...text.matchAll(/^\s*build:/gm)].length
  return { images, builds }
}

/** Variables de un .env.example (nombre → valor de ejemplo). */
export function envVars(text: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const line of text.split('\n')) {
    const m = /^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=\s*(.*)$/.exec(line)
    if (m) out.set(m[1]!, m[2]!.replace(/^["']|["']$/g, '').trim())
  }
  return out
}

/** Motor de base de datos por el esquema de una URL de conexión. */
export function dbFromUrl(url: string): string | null {
  const s = url.toLowerCase()
  if (/^postgres(ql)?(\+\w+)?:/.test(s)) return 'postgres'
  if (/^(mysql|mariadb)(\+\w+)?:/.test(s)) return 'mysql'
  if (/^mongodb(\+srv)?:/.test(s)) return 'mongodb'
  if (/^(file:|sqlite|libsql:)/.test(s) || /\.db$|\.sqlite3?$/.test(s)) return 'sqlite'
  if (/^rediss?:/.test(s)) return 'redis'
  return null
}

export function extractFeatures(src: InfraSources): InfraFeatures {
  const evidence: Record<string, string> = {}
  const add = (f: string, why: string) => {
    if (!(f in evidence)) evidence[f] = why
  }
  const files = src.files ?? {}
  const deps = src.deps ?? []
  const stack = new Set(src.stack ?? [])

  const root = src.rootFiles ?? []
  for (const id of detectInfra(src.rootFiles, deps)) {
    // app.json también es la config de Expo: solo cuenta como Heroku con Procfile o con buildpacks/addons adentro
    if (id === 'heroku' && !root.includes('Procfile') && !/buildpacks|addons|formation|heroku/i.test(files['app.json'] ?? '')) continue
    if (id === 'supabase') add('svc:supabase', 'carpeta supabase/ o dependencia @supabase')
    else if (id !== 'iac' && HOST_OF[id]) add(`host:${HOST_OF[id]}`, `archivos de ${id} en la raíz`)
  }
  const fw = FRAMEWORKS.find((f) => stack.has(f))
  if (fw) add(`fw:${fw}`, 'stack del repo')
  else if (src.language && LANG_FW[src.language]) add(`fw:${LANG_FW[src.language]}`, `lenguaje principal ${src.language}`)

  for (const [name, text] of Object.entries(files)) {
    const lower = name.toLowerCase()
    if (/compose\.ya?ml$/.test(lower)) {
      const { images, builds } = composeServices(text)
      for (const img of images) for (const [re, svc] of IMAGE_SVC) if (re.test(img)) add(`svc:${svc}`, `${name}: imagen ${img}`)
      if (builds > 1) add('svc:worker', `${name}: ${builds} servicios propios`)
    } else if (/\.env|env\./.test(lower)) {
      const vars = envVars(text)
      for (const [k, v] of vars) {
        if (/^(DATABASE_URL|DB_URL|POSTGRES_URL|MONGO(DB)?_URI|MONGO_URL|MYSQL_URL)$/.test(k)) {
          const db = dbFromUrl(v) ?? (/POSTGRES/.test(k) ? 'postgres' : /MONGO/.test(k) ? 'mongodb' : /MYSQL/.test(k) ? 'mysql' : null)
          if (db) add(`svc:${db}`, `${name}: ${k}`)
        }
        for (const [re, svc] of ENV_SVC) if (re.test(k)) add(`svc:${svc}`, `${name}: ${k}`)
      }
    } else if (/^wrangler\./.test(lower)) {
      if (/d1_databases/.test(text)) add('cf:d1', `${name}: d1_databases`)
      if (/kv_namespaces/.test(text)) add('cf:kv', `${name}: kv_namespaces`)
      if (/r2_buckets/.test(text)) add('cf:r2', `${name}: r2_buckets`)
      if (/durable_objects/.test(text)) add('cf:durable-objects', `${name}: durable_objects`)
      if (/\bqueues\b/.test(text)) add('cf:queues', `${name}: queues`)
      if (/\bcrons\b/.test(text)) add('svc:cron', `${name}: crons`)
      if (/\b(assets|site|pages_build_output_dir)\b/.test(text)) add('cf:static', `${name}: estáticos`)
    } else if (lower === 'vercel.json') {
      if (/"crons"/.test(text)) add('svc:cron', 'vercel.json: crons')
    } else if (lower === 'render.yaml' || lower === 'render.yml') {
      if (/type:\s*(worker|bworker)/.test(text)) add('svc:worker', 'render.yaml: worker')
      if (/type:\s*cron/.test(text)) add('svc:cron', 'render.yaml: cron')
      if (/^databases:/m.test(text) || /type:\s*pserv/.test(text)) add('svc:postgres', 'render.yaml: base de datos')
      if (/type:\s*(redis|keyvalue)/.test(text)) add('svc:redis', 'render.yaml: redis')
    } else if (lower === 'fly.toml') {
      if (/\[processes\]/.test(text) && /worker/.test(text)) add('svc:worker', 'fly.toml: proceso worker')
    } else if (lower === 'procfile') {
      if (/^worker:/m.test(text)) add('svc:worker', 'Procfile: worker')
      if (/^(clock|scheduler):/m.test(text)) add('svc:cron', 'Procfile: tareas programadas')
    } else if (lower === 'app.json') {
      if (/heroku-postgresql/.test(text)) add('svc:postgres', 'app.json: heroku-postgresql')
      if (/heroku-redis/.test(text)) add('svc:redis', 'app.json: heroku-redis')
    }
  }
  // dependencias: señal más débil. Una app que trae drivers de varias bases (para que el usuario elija) no «necesita»
  // todas: si la config ya dijo qué base usa, o si hay drivers de 2+ motores, los drivers no cuentan como base.
  const DBS = new Set(['postgres', 'mysql', 'mongodb', 'sqlite'])
  const configDb = Object.keys(evidence).some((f) => DBS.has(f.slice(4)))
  const depDbs = new Set(deps.flatMap((d) => DEP_SVC.filter(([re, svc]) => DBS.has(svc) && re.test(d)).map(([, svc]) => svc)))
  for (const d of deps)
    for (const [re, svc] of DEP_SVC) {
      if (!re.test(d)) continue
      if (DBS.has(svc) && (configDb || depDbs.size > 1)) continue
      add(`svc:${svc}`, `dependencia ${d}`)
    }
  // Supabase trae Postgres y login: se cuentan como tales (pero se recuerda que vienen de Supabase)
  if (evidence['svc:supabase']) {
    add('svc:postgres', evidence['svc:supabase'])
    add('svc:auth', evidence['svc:supabase'])
  }
  return { features: Object.keys(evidence).sort(), evidence }
}

/** Variables de un .env.example agrupadas por el rasgo que producen (`svc:redis` → [REDIS_URL, …]). */
export function envFeatureVars(text: string): Map<string, string[]> {
  const out = new Map<string, string[]>()
  const push = (f: string, k: string) => out.set(f, [...(out.get(f) ?? []), k])
  for (const [k, v] of envVars(text)) {
    if (/^(DATABASE_URL|DB_URL|POSTGRES_URL|MONGO(DB)?_URI|MONGO_URL|MYSQL_URL)$/.test(k)) {
      const db = dbFromUrl(v) ?? (/POSTGRES/.test(k) ? 'postgres' : /MONGO/.test(k) ? 'mongodb' : /MYSQL/.test(k) ? 'mysql' : null)
      if (db) push(`svc:${db}`, k)
    }
    for (const [re, svc] of ENV_SVC) if (re.test(k)) push(`svc:${svc}`, k)
  }
  return out
}
