/**
 * «Mapa de tu app»: las partes de la app y cómo se hablan («Cómo funciona»), y dónde corre cada una («Dónde vive»).
 * Sin IA y sin gastar: se lee del código. Solo lee; nunca ejecuta nada de la app, no sigue enlaces y de `.env` solo
 * mira si una clave tiene algo escrito (nunca su valor). Lo que no entiende lo dice en `noSupe`.
 *
 * Íconos de AWS: si la app usa DE VERDAD un servicio de AWS (paquetes @aws-sdk/client-*, AWS CDK o Terraform con
 * recursos aws_*), esa pieza lleva el ícono oficial, bajado bajo pedido del paquete «AWS Architecture Icons» a
 * ~/.cache/puzel/iconos-aws (no viene dentro de Puzel). AWS deja usarlos para diagramas de arquitectura, siempre que
 * cada ícono represente exactamente su servicio: por eso nunca se pone uno de AWS en algo que no lo es.
 */
import { execFile } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import { parse as parseYaml } from 'yaml'
import { safeTarget } from './add'
import { t as tr } from './idioma'
import { PUZEL_ROOT } from './paths'

export type TipoPieza =
  | 'usuarios' | 'tu' | 'direccion' | 'pagina' | 'entrada' | 'camino' | 'base' | 'fotos' | 'pagos' | 'correos' | 'ia' | 'sms'
  | 'cuentas' | 'cola' | 'cache' | 'busqueda' | 'nube' | 'contenedor' | 'funcion' | 'errores'
export type Estado = 'funciona' | 'prueba' | 'falta'
export interface Camino { metodo: string; ruta: string; archivo: string }
export interface PiezaMapa {
  id: string
  tipo: TipoPieza
  nombre: string
  /** debajo del nombre, corto */
  nota: string
  /** qué es, explicado en simple */
  que: string
  estado: Estado
  /** qué le falta, si le falta algo */
  falta?: string
  /** a dónde ir para conectarla */
  conectar?: 'correos' | 'pagos' | 'conectar'
  archivos: string[]
  caminos?: Camino[]
  tablas?: string[]
  /** el servicio de afuera, para mostrar su logo oficial (Conectar sabe cuáles se pueden) */
  marca?: string
  /** servicio de AWS que la app usa de verdad: su ícono oficial, si se pudo bajar */
  aws?: { servicio: string; archivo: string; icono: string | null }
  /** en «Cómo funciona», va dentro del recuadro del servidor */
  enServidor?: boolean
  /** en «Dónde vive»: id del lugar */
  donde: string
}
export interface Linea { de: string; a: string; falta?: boolean; soloIda?: boolean; nota?: string }
export interface Lugar { id: string; nombre: string; detalle: string; costo: string | null }
export interface MapaInfra {
  nombre: string
  abierta: boolean
  piezas: PiezaMapa[]
  lineas: Linea[]
  lugares: Lugar[]
  /** las piezas por donde viaja un pedido de ejemplo, en orden */
  pedido: string[]
  noSupe: string[]
}

// ---------------------------------------------------------------- leer la carpeta, con cuidado
const SALTAR = /^(node_modules|dist|build|out|coverage|\.next|\.nuxt|\.svelte-kit|\.turbo|\.vercel|\.git|\.puzel|\.opencode|\.claude|vendor|venv|\.venv|__pycache__|target)$/
const LEO = /\.(tsx?|jsx?|mjs|cjs|svelte|vue|astro|prisma|tf|ya?ml|toml|json|sql|py|go|rb|php)$|^(Dockerfile|\.env\.example|\.env\.ejemplo|\.env\.sample|\.env\.local\.example)$/
const MAX_ARCHIVOS = 5000
const MAX_BYTES = 400_000
interface Archivo { ruta: string; texto: string }
/** Los archivos de código de la app. Un enlace no se sigue (podría llevar a otros archivos de la persona). */
export function leerCarpeta(dir: string): { archivos: Archivo[]; enlaces: string[]; cortado: boolean } {
  const archivos: Archivo[] = []
  const enlaces: string[] = []
  let vistos = 0
  const ver = (d: string, rel: string, hondo: number) => {
    if (hondo > 12) return
    let es
    try {
      es = readdirSync(d, { withFileTypes: true })
    } catch {
      return
    }
    for (const e of es) {
      if (vistos >= MAX_ARCHIVOS) return
      const r = rel ? `${rel}/${e.name}` : e.name
      if (e.isSymbolicLink()) {
        enlaces.push(r)
        continue
      }
      if (e.isDirectory()) {
        if (!SALTAR.test(e.name)) ver(join(d, e.name), r, hondo + 1)
      } else if (e.isFile() && LEO.test(e.name) && !/lock/i.test(e.name)) {
        vistos++
        try {
          const f = join(d, e.name)
          if (statSync(f).size <= MAX_BYTES) archivos.push({ ruta: r, texto: readFileSync(f, 'utf8') })
        } catch {}
      }
    }
  }
  ver(dir, '', 0)
  return { archivos, enlaces, cortado: vistos >= MAX_ARCHIVOS }
}
/** Un archivo suelto, sin pasar por enlaces. */
const uno = (dir: string, rel: string): string | null => {
  try {
    const f = safeTarget(dir, rel)
    if (!existsSync(f) || lstatSync(f).isSymbolicLink() || !statSync(f).isFile() || statSync(f).size > MAX_BYTES) return null
    return readFileSync(f, 'utf8')
  } catch {
    return null
  }
}

// ---------------------------------------------------------------- rutas del servidor
const METODO = '(get|post|put|patch|delete|all|options)'
const RUTA_EXPRESS = new RegExp(`\\b(?:app|router|r|api|rutas|server|servidor|route)\\s*\\.\\s*${METODO}\\s*\\(\\s*(['"\`])(\\/[^'"\`]*)\\2`, 'gi')
const RUTA_ENCADENADA = new RegExp(`\\.route\\(\\s*(['"\`])(\\/[^'"\`]*)\\1\\s*\\)\\s*\\.\\s*${METODO}\\b`, 'gi')
/** Las rutas de un servidor tipo Express/Hono/Fastify. */
export function rutasDe(texto: string, archivo: string): Camino[] {
  const out: Camino[] = []
  for (const m of texto.matchAll(RUTA_EXPRESS)) out.push({ metodo: m[1]!.toUpperCase(), ruta: m[3]!, archivo })
  for (const m of texto.matchAll(RUTA_ENCADENADA)) out.push({ metodo: m[3]!.toUpperCase(), ruta: m[2]!, archivo })
  return out
}
/** Next: app/api/**\/route.ts y pages/api/**. */
function rutasNext(a: Archivo): Camino[] {
  const m = /^(?:src\/)?app\/(api\/.*)\/route\.(?:t|j)sx?$/.exec(a.ruta)
  if (m) {
    const ruta = `/${m[1]!.replace(/\/\([^)]+\)/g, '').replace(/\[\.{3}(\w+)\]/g, '*').replace(/\[(\w+)\]/g, ':$1')}`
    const metodos = [...a.texto.matchAll(/export\s+(?:async\s+)?(?:function|const)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/g)].map((x) => x[1]!)
    return (metodos.length ? [...new Set(metodos)] : ['GET']).map((metodo) => ({ metodo, ruta, archivo: a.ruta }))
  }
  const p = /^(?:src\/)?pages\/(api\/.*)\.(?:t|j)sx?$/.exec(a.ruta)
  if (p) return [{ metodo: 'ANY', ruta: `/${p[1]!.replace(/\/index$/, '').replace(/\[(\w+)\]/g, ':$1')}`, archivo: a.ruta }]
  return []
}
/** SvelteKit: src/routes/**\/+server.ts (GET, POST…) y las acciones de un formulario en +page.server.ts (POST). */
function rutasSvelteKit(a: Archivo): Camino[] {
  const m = /^(?:src\/)?routes\/(?:(.*)\/)?\+(server|page\.server)\.(?:t|j)s$/.exec(a.ruta)
  if (!m) return []
  const ruta = `/${(m[1] ?? '').split('/').filter((x) => x && !/^\(.*\)$/.test(x)).map((x) => x.replace(/^\[\.{3}[\w=]+\]$/, '*').replace(/^\[\[(\w+)(?:=\w+)?\]\]$/, ':$1').replace(/^\[(\w+)(?:=\w+)?\]$/, ':$1')).join('/')}`
  if (m[2] === 'page.server') return /export\s+const\s+actions\b/.test(a.texto) ? [{ metodo: 'POST', ruta, archivo: a.ruta }] : []
  const metodos = [...a.texto.matchAll(/export\s+(?:async\s+)?(?:function|const)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|fallback)\b/g)].map((x) => (x[1] === 'fallback' ? 'ANY' : x[1]!))
  return [...new Set(metodos)].map((metodo) => ({ metodo, ruta, archivo: a.ruta }))
}
/** Palabras que van delante y no dicen de qué se trata: /api/tienda/pedidos → pedidos. */
const PREFIJO = new Set(['api', 'tienda', 'store', 'shop', 'v1', 'v2', 'v3', 'public', 'publico', 'publica', 'internal', 'interno', 'rest'])
export function grupoDe(ruta: string): string {
  const partes = ruta.split('/').filter((x) => x && !x.startsWith(':') && x !== '*' && !/^\{.*\}$/.test(x))
  const i = partes.findIndex((x) => !PREFIJO.has(x.toLowerCase()))
  return (i >= 0 ? partes[i]! : partes[partes.length - 1] ?? 'inicio').toLowerCase()
}

// ---------------------------------------------------------------- tablas
const BASE_PUZEL = /^(base_|migraciones$|bitacora$)/
export function tablasDe(archivos: Archivo[]): { tablas: string[]; deBase: string[]; archivos: string[] } {
  const tablas = new Set<string>()
  const deBase = new Set<string>()
  const donde = new Set<string>()
  // con Prisma, sus migraciones son copias del esquema (y en SQLite rehacen tablas como «new_X»): manda el esquema
  const conPrisma = archivos.some((a) => a.ruta.endsWith('.prisma') && /^\s*model\s+\w+\s*\{/m.test(a.texto))
  for (const a of archivos) {
    let hay = false
    if (/\.(tsx?|jsx?|mjs|cjs|sql)$/.test(a.ruta) && !(conPrisma && /(^|\/)prisma\/migrations\//.test(a.ruta))) {
      for (const m of a.texto.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`[]?(\w+)/gi)) if (!/^new_/.test(m[1]!)) ((/^servidor\/base\//.test(a.ruta) || BASE_PUZEL.test(m[1]!) ? deBase : tablas).add(m[1]!), (hay = true))
      for (const m of a.texto.matchAll(/\b(?:pg|sqlite|mysql)Table\(\s*['"`](\w+)['"`]/g)) (tablas.add(m[1]!), (hay = true))
    }
    if (a.ruta.endsWith('.prisma')) for (const m of a.texto.matchAll(/^\s*model\s+(\w+)\s*\{/gm)) (tablas.add(m[1]!), (hay = true))
    if (hay) donde.add(a.ruta)
  }
  const vistas = new Set<string>()
  const unicas = [...tablas].filter((x) => !vistas.has(x.toLowerCase()) && vistas.add(x.toLowerCase()))
  return { tablas: unicas, deBase: [...deBase], archivos: [...donde] }
}

// ---------------------------------------------------------------- AWS
/** Servicio de AWS → su ícono oficial en el paquete, y qué pieza propia ocupa su lugar. */
export const AWS: Record<string, { servicio: string; archivo: string; tipo: TipoPieza; rol?: string }> = {
  s3: { servicio: 'Amazon S3', archivo: 'Arch_Storage/64/Arch_Amazon-Simple-Storage-Service_64.svg', tipo: 'fotos', rol: 'fotos' },
  dynamodb: { servicio: 'Amazon DynamoDB', archivo: 'Arch_Databases/64/Arch_Amazon-DynamoDB_64.svg', tipo: 'base', rol: 'base' },
  rds: { servicio: 'Amazon RDS', archivo: 'Arch_Databases/64/Arch_Amazon-RDS_64.svg', tipo: 'base', rol: 'base' },
  aurora: { servicio: 'Amazon Aurora', archivo: 'Arch_Databases/64/Arch_Amazon-Aurora_64.svg', tipo: 'base', rol: 'base' },
  lambda: { servicio: 'AWS Lambda', archivo: 'Arch_Compute/64/Arch_AWS-Lambda_64.svg', tipo: 'funcion' },
  apigateway: { servicio: 'Amazon API Gateway', archivo: 'Arch_Networking-Content-Delivery/64/Arch_Amazon-API-Gateway_64.svg', tipo: 'entrada', rol: 'entrada' },
  cloudfront: { servicio: 'Amazon CloudFront', archivo: 'Arch_Networking-Content-Delivery/64/Arch_Amazon-CloudFront_64.svg', tipo: 'direccion', rol: 'direccion' },
  sqs: { servicio: 'Amazon SQS', archivo: 'Arch_Application-Integration/64/Arch_Amazon-Simple-Queue-Service_64.svg', tipo: 'cola', rol: 'cola' },
  sns: { servicio: 'Amazon SNS', archivo: 'Arch_Application-Integration/64/Arch_Amazon-Simple-Notification-Service_64.svg', tipo: 'sms', rol: 'sms' },
  ses: { servicio: 'Amazon SES', archivo: 'Arch_Business-Applications/64/Arch_Amazon-Simple-Email-Service_64.svg', tipo: 'correos', rol: 'correos' },
  cognito: { servicio: 'Amazon Cognito', archivo: 'Arch_Security-Identity/64/Arch_Amazon-Cognito_64.svg', tipo: 'cuentas', rol: 'cuentas' },
  bedrock: { servicio: 'Amazon Bedrock', archivo: 'Arch_Artificial-Intelligence/64/Arch_Amazon-Bedrock_64.svg', tipo: 'ia', rol: 'ia' },
  eventbridge: { servicio: 'Amazon EventBridge', archivo: 'Arch_Application-Integration/64/Arch_Amazon-EventBridge_64.svg', tipo: 'cola' },
  stepfunctions: { servicio: 'AWS Step Functions', archivo: 'Arch_Application-Integration/64/Arch_AWS-Step-Functions_64.svg', tipo: 'cola' },
  elasticache: { servicio: 'Amazon ElastiCache', archivo: 'Arch_Databases/64/Arch_Amazon-ElastiCache_64.svg', tipo: 'cache', rol: 'cache' },
  ecs: { servicio: 'Amazon ECS', archivo: 'Arch_Containers/64/Arch_Amazon-Elastic-Container-Service_64.svg', tipo: 'contenedor' },
  ec2: { servicio: 'Amazon EC2', archivo: 'Arch_Compute/64/Arch_Amazon-EC2_64.svg', tipo: 'nube' },
  secretsmanager: { servicio: 'AWS Secrets Manager', archivo: 'Arch_Security-Identity/64/Arch_AWS-Secrets-Manager_64.svg', tipo: 'cuentas' },
  opensearch: { servicio: 'Amazon OpenSearch Service', archivo: 'Arch_Analytics/64/Arch_Amazon-OpenSearch-Service_64.svg', tipo: 'busqueda', rol: 'busqueda' },
}
const SDK: Record<string, string> = { 's3': 's3', 'dynamodb': 'dynamodb', 'lib-dynamodb': 'dynamodb', 'rds': 'rds', 'rds-data': 'rds', 'lambda': 'lambda', 'api-gateway': 'apigateway', 'apigatewaymanagementapi': 'apigateway', 'cloudfront': 'cloudfront', 'sqs': 'sqs', 'sns': 'sns', 'ses': 'ses', 'sesv2': 'ses', 'cognito-identity-provider': 'cognito', 'bedrock-runtime': 'bedrock', 'bedrock-agent-runtime': 'bedrock', 'eventbridge': 'eventbridge', 'sfn': 'stepfunctions', 'elasticache': 'elasticache', 'ecs': 'ecs', 'ec2': 'ec2', 'secrets-manager': 'secretsmanager', 'opensearch': 'opensearch' }
const CDK: Record<string, string> = { 'aws-s3': 's3', 'aws-dynamodb': 'dynamodb', 'aws-rds': 'rds', 'aws-lambda': 'lambda', 'aws-lambda-nodejs': 'lambda', 'aws-apigateway': 'apigateway', 'aws-apigatewayv2': 'apigateway', 'aws-cloudfront': 'cloudfront', 'aws-sqs': 'sqs', 'aws-sns': 'sns', 'aws-ses': 'ses', 'aws-cognito': 'cognito', 'aws-events': 'eventbridge', 'aws-stepfunctions': 'stepfunctions', 'aws-elasticache': 'elasticache', 'aws-ecs': 'ecs', 'aws-secretsmanager': 'secretsmanager', 'aws-opensearchservice': 'opensearch' }
const TF: [RegExp, string][] = [[/^aws_s3_bucket$/, 's3'], [/^aws_dynamodb_table$/, 'dynamodb'], [/^aws_(db_instance|rds_cluster)$/, 'rds'], [/^aws_lambda_function$/, 'lambda'], [/^aws_api_gateway(v2)?_(rest_)?api$/, 'apigateway'], [/^aws_cloudfront_distribution$/, 'cloudfront'], [/^aws_sqs_queue$/, 'sqs'], [/^aws_sns_topic$/, 'sns'], [/^aws_ses(v2)?_/, 'ses'], [/^aws_cognito_user_pool$/, 'cognito'], [/^aws_cloudwatch_event_rule$/, 'eventbridge'], [/^aws_sfn_state_machine$/, 'stepfunctions'], [/^aws_elasticache_(cluster|replication_group)$/, 'elasticache'], [/^aws_ecs_service$/, 'ecs'], [/^aws_instance$/, 'ec2'], [/^aws_secretsmanager_secret$/, 'secretsmanager'], [/^aws_opensearch_domain$/, 'opensearch']]
/** Recursos de Terraform que son detalles de otros (permisos, registros, piezas de red): no se dibujan ni se reclaman. */
const TF_DETALLE = /^aws_(iam_|cloudwatch_log|lambda_permission|lambda_event_source|s3_bucket_|api_gateway(v2)?_(?!rest_api|api$)|route53|acm_|security_group|subnet|vpc|internet_gateway|nat_gateway|route|eip|kms_|dynamodb_table_item|sqs_queue_policy|sns_topic_(subscription|policy)|cloudfront_(origin|cache|function))/

const HOME_ICONOS = () => join(process.env.PUZEL_CACHE ?? join(homedir(), '.cache', 'puzel'), 'iconos-aws')
/** La dirección oficial del paquete (aws.amazon.com/architecture/icons). Si cambia, se busca en la página. */
const PAQUETE = 'https://d1.awsstatic.com/onedam/marketing-channels/website/public/shared/architecture-icon-release/Icon-package_07312026.5846e92413caa21490223536cc97f1269e44fa92.zip'
const PAGINA_ICONOS = 'https://aws.amazon.com/architecture/icons/'

/** Lo justo para sacar archivos de un .zip, sin paquetes. */
export function sacarDelZip(zip: Buffer, quiero: (nombre: string) => boolean): Map<string, Buffer> {
  const out = new Map<string, Buffer>()
  let fin = -1
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65_557); i--) if (zip.readUInt32LE(i) === 0x06054b50) ((fin = i), (i = -1))
  if (fin < 0) throw new Error('No es un .zip')
  const total = zip.readUInt16LE(fin + 10)
  let p = zip.readUInt32LE(fin + 16)
  for (let n = 0; n < total && p + 46 <= zip.length; n++) {
    if (zip.readUInt32LE(p) !== 0x02014b50) break
    const metodo = zip.readUInt16LE(p + 10)
    const comprimido = zip.readUInt32LE(p + 20)
    const largoNombre = zip.readUInt16LE(p + 28)
    const extra = zip.readUInt16LE(p + 30)
    const comentario = zip.readUInt16LE(p + 32)
    const local = zip.readUInt32LE(p + 42)
    const nombre = zip.toString('utf8', p + 46, p + 46 + largoNombre)
    p += 46 + largoNombre + extra + comentario
    if (!quiero(nombre) || zip.readUInt32LE(local) !== 0x04034b50) continue
    const ini = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
    const datos = zip.subarray(ini, ini + comprimido)
    if (metodo === 0) out.set(nombre, Buffer.from(datos))
    else if (metodo === 8) out.set(nombre, inflateRawSync(datos))
  }
  return out
}
const bajar = (url: string, salida: string) =>
  new Promise<void>((ok, mal) => execFile('curl', ['-fsSL', '--max-time', '120', '--max-filesize', '80000000', '-o', salida, url], (e) => (e ? mal(e) : ok())))
let bajando: Promise<boolean> | null = null
/** Baja el paquete oficial una sola vez y guarda solo los íconos de servicios de 64 (unos 300 SVG chicos). */
async function paqueteAws(carpeta: string): Promise<boolean> {
  if (existsSync(join(carpeta, 'listo'))) return true
  bajando ??= (async () => {
    mkdirSync(carpeta, { recursive: true })
    const zip = join(carpeta, 'paquete.zip')
    try {
      try {
        await bajar(PAQUETE, zip)
      } catch {
        const html = join(carpeta, 'pagina.html')
        await bajar(PAGINA_ICONOS, html)
        const url = /https:\/\/d1\.awsstatic\.com\/[^"' )]*Icon-package[^"' )]*\.zip/.exec(readFileSync(html, 'utf8'))?.[0]
        rmSync(html, { force: true })
        if (!url) return false
        await bajar(url, zip)
      }
      const sacados = sacarDelZip(readFileSync(zip), (n) => /^Architecture-Service-Icons_[^/]+\/Arch_[^/]+\/64\/Arch_[\w.-]+_64\.svg$/.test(n))
      for (const [n, b] of sacados) {
        const [, cat, arch] = /\/(Arch_[^/]+)\/64\/(Arch_[\w.-]+\.svg)$/.exec(n)!
        mkdirSync(join(carpeta, cat!), { recursive: true })
        writeFileSync(join(carpeta, cat!, arch!), b)
      }
      writeFileSync(join(carpeta, 'listo'), `Íconos oficiales de AWS (aws.amazon.com/architecture/icons), bajados el ${new Date().toISOString().slice(0, 10)}. Son de AWS; Puzel solo los muestra en el mapa de apps que usan ese servicio.\n`)
      return sacados.size > 0
    } catch {
      return false
    } finally {
      rmSync(zip, { force: true })
      bajando = null
    }
  })()
  return bajando
}
/** El ícono oficial como data: URL (se muestra en un <img>, donde un SVG no puede correr nada). null si no se pudo. */
export async function iconoAws(archivo: string, carpeta = HOME_ICONOS()): Promise<string | null> {
  if (!/^Arch_[\w-]+\/64\/Arch_[\w.-]+_64\.svg$/.test(archivo)) return null
  if (!(await paqueteAws(carpeta))) return null
  const f = join(carpeta, archivo.replace('/64/', '/'))
  if (!existsSync(f)) return null
  const svg = readFileSync(f, 'utf8')
  if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/.test(svg) || /<script|on\w+\s*=|href\s*=\s*["']\s*(?!#)/i.test(svg)) return null
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

// ---------------------------------------------------------------- servicios de afuera
interface Servicio { tipo: TipoPieza; marca: string; claves: string[]; id?: string; nombre?: string }
/** Paquete de npm → servicio. */
const PAQUETES: [RegExp, Servicio][] = [
  [/^stripe$|^@stripe\//, { tipo: 'pagos', marca: 'Stripe', claves: ['STRIPE_SECRET_KEY'] }],
  [/^mercadopago$|^@mercadopago\//, { tipo: 'pagos', marca: 'Mercado Pago', claves: ['MP_ACCESS_TOKEN', 'MERCADOPAGO_ACCESS_TOKEN'] }],
  [/^@paypal\//, { tipo: 'pagos', marca: 'PayPal', claves: ['PAYPAL_CLIENT_ID'] }],
  [/^@lemonsqueezy\//, { tipo: 'pagos', marca: 'Lemon Squeezy', claves: ['LEMONSQUEEZY_API_KEY'] }],
  [/^resend$/, { tipo: 'correos', marca: 'Resend', claves: ['RESEND_API_KEY'] }],
  [/^nodemailer$/, { tipo: 'correos', get marca() { return tr('mapa.mapa.marca.correo_smtp') }, claves: ['SMTP_HOST', 'EMAIL_SERVER'] }],
  [/^@sendgrid\//, { tipo: 'correos', marca: 'SendGrid', claves: ['SENDGRID_API_KEY'] }],
  [/^postmark$/, { tipo: 'correos', marca: 'Postmark', claves: ['POSTMARK_API_TOKEN'] }],
  [/^openai$|^@ai-sdk\/openai$/, { tipo: 'ia', marca: 'OpenAI', claves: ['OPENAI_API_KEY'] }],
  [/^@anthropic-ai\/sdk$|^@ai-sdk\/anthropic$/, { tipo: 'ia', marca: 'Anthropic', claves: ['ANTHROPIC_API_KEY'] }],
  [/^@google\/(generative-ai|genai)$|^@ai-sdk\/google$/, { tipo: 'ia', marca: 'Google Gemini', claves: ['GOOGLE_API_KEY', 'GEMINI_API_KEY', 'GOOGLE_GENERATIVE_AI_API_KEY'] }],
  [/^ai$|^langchain$|^@langchain\//, { tipo: 'ia', get marca() { return tr('mapa.mapa.marca.ia') }, claves: ['OPENAI_API_KEY', 'ANTHROPIC_API_KEY'] }],
  [/^twilio$/, { tipo: 'sms', marca: 'Twilio', claves: ['TWILIO_AUTH_TOKEN'] }],
  [/^next-auth$|^@auth\//, { tipo: 'cuentas', marca: 'Auth.js', claves: ['AUTH_SECRET', 'NEXTAUTH_SECRET'] }],
  [/^@clerk\//, { tipo: 'cuentas', marca: 'Clerk', claves: ['CLERK_SECRET_KEY'] }],
  [/^@boxyhq\/saml-jackson$/, { id: 'cuentas:saml', tipo: 'cuentas', marca: 'SAML (Jackson)', get nombre() { return tr('mapa.mapa.marca.entrar_empresa') }, claves: [] }],
  [/^@sentry\//, { tipo: 'errores', marca: 'Sentry', claves: ['SENTRY_DSN', 'NEXT_PUBLIC_SENTRY_DSN'] }],
  [/^better-auth$/, { tipo: 'cuentas', marca: 'Better Auth', claves: ['BETTER_AUTH_SECRET'] }],
  [/^@supabase\/supabase-js$/, { tipo: 'base', marca: 'Supabase', claves: ['SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL'] }],
  [/^firebase$|^firebase-admin$/, { tipo: 'base', marca: 'Firebase', claves: ['FIREBASE_API_KEY', 'NEXT_PUBLIC_FIREBASE_API_KEY'] }],
  [/^@neondatabase\//, { tipo: 'base', marca: 'Neon', claves: ['DATABASE_URL'] }],
  [/^(pg|postgres|@vercel\/postgres)$/, { tipo: 'base', marca: 'Postgres', claves: ['DATABASE_URL', 'POSTGRES_URL'] }],
  [/^(mysql2?|@planetscale\/database)$/, { tipo: 'base', marca: 'MySQL', claves: ['DATABASE_URL'] }],
  [/^(mongodb|mongoose)$/, { tipo: 'base', marca: 'MongoDB', claves: ['MONGODB_URI', 'MONGO_URL', 'DATABASE_URL'] }],
  [/^(better-sqlite3|sqlite3|@libsql\/client)$/, { tipo: 'base', marca: 'SQLite', claves: [] }],
  [/^(redis|ioredis|@upstash\/redis)$/, { tipo: 'cache', marca: 'Redis', claves: ['REDIS_URL', 'UPSTASH_REDIS_REST_URL'] }],
  [/^(bullmq|bull|bee-queue|@upstash\/qstash|inngest|@trigger\.dev\/sdk)$/, { tipo: 'cola', get marca() { return tr('mapa.mapa.marca.cola_trabajos') }, claves: [] }],
  [/^(meilisearch|algoliasearch|typesense|@elastic\/elasticsearch)$/, { tipo: 'busqueda', get marca() { return tr('mapa.mapa.marca.busqueda') }, claves: ['MEILI_MASTER_KEY', 'ALGOLIA_API_KEY'] }],
  [/^(cloudinary|uploadthing|@vercel\/blob)$/, { tipo: 'fotos', get marca() { return tr('mapa.mapa.marca.fotos_nube') }, claves: ['CLOUDINARY_URL', 'UPLOADTHING_TOKEN', 'BLOB_READ_WRITE_TOKEN'] }],
]
/** Imagen de docker-compose → qué es. */
const IMAGENES = (): [RegExp, TipoPieza, string][] => [
  [/postgres|postgis|timescale/, 'base', 'Postgres'], [/mysql|mariadb/, 'base', 'MySQL'], [/mongo/, 'base', 'MongoDB'], [/redis|valkey|dragonfly|keydb/, 'cache', 'Redis'],
  [/rabbitmq|nats|kafka/, 'cola', tr('mapa.mapa.marca.cola_trabajos')], [/meilisearch|elasticsearch|opensearch|typesense/, 'busqueda', tr('mapa.mapa.marca.busqueda')], [/minio/, 'fotos', tr('mapa.mapa.imagen.archivos_minio')],
  [/mailpit|mailhog|maildev/, 'correos', tr('mapa.mapa.imagen.correos_prueba')], [/nginx|caddy|traefik/, 'direccion', tr('mapa.mapa.imagen.entrada_web')],
]
/** el código lee esa clave del ambiente (process.env.X, import.meta.env.X, env.X, $env/static de SvelteKit, getenv('X'), os.environ['X']) */
const leeDelEnv = (k: string) => new RegExp(`\\benv\\s*(?:\\.\\s*|\\[\\s*['"\`])${k}\\b|getenv\\(\\s*['"]${k}['"]|environ(?:\\.get\\(|\\[)\\s*['"]${k}['"]|import\\s*\\{[^}]*\\b${k}\\b[^}]*\\}\\s*from\\s*['"]\\$env\\/static\\/`)
/** provider de Prisma → nombre */
const MOTORES: Record<string, string> = { sqlite: 'SQLite', postgresql: 'Postgres', postgres: 'Postgres', mysql: 'MySQL', mongodb: 'MongoDB', sqlserver: 'SQL Server', cockroachdb: 'CockroachDB' }
const QUE: Record<TipoPieza, string> = {
  get usuarios() { return tr('mapa.mapa.que.usuarios') },
  get tu() { return tr('mapa.mapa.que.tu') },
  get direccion() { return tr('mapa.mapa.que.direccion') },
  get pagina() { return tr('mapa.mapa.que.pagina') },
  get entrada() { return tr('mapa.mapa.que.entrada') },
  get camino() { return tr('mapa.mapa.que.camino') },
  get base() { return tr('mapa.mapa.que.base') },
  get fotos() { return tr('mapa.mapa.que.fotos') },
  get pagos() { return tr('mapa.mapa.que.pagos') },
  get correos() { return tr('mapa.mapa.que.correos') },
  get ia() { return tr('mapa.mapa.que.ia') },
  get sms() { return tr('mapa.mapa.que.sms') },
  get errores() { return tr('mapa.mapa.que.errores') },
  get cuentas() { return tr('mapa.mapa.que.cuentas') },
  get cola() { return tr('mapa.mapa.que.cola') },
  get cache() { return tr('mapa.mapa.que.cache') },
  get busqueda() { return tr('mapa.mapa.que.busqueda') },
  get nube() { return tr('mapa.mapa.que.nube') },
  get contenedor() { return tr('mapa.mapa.que.contenedor') },
  get funcion() { return tr('mapa.mapa.que.funcion') },
}
const NOMBRE: Partial<Record<TipoPieza, string>> = { get base() { return tr('mapa.mapa.nombre.base') }, get fotos() { return tr('mapa.mapa.nombre.fotos') }, get pagos() { return tr('mapa.mapa.nombre.pagos') }, get correos() { return tr('mapa.mapa.nombre.correos') }, get ia() { return tr('mapa.mapa.nombre.ia') }, get sms() { return tr('mapa.mapa.nombre.sms') }, get cuentas() { return tr('mapa.mapa.nombre.cuentas') }, get cola() { return tr('mapa.mapa.nombre.cola') }, get cache() { return tr('mapa.mapa.nombre.cache') }, get busqueda() { return tr('mapa.mapa.nombre.busqueda') }, get errores() { return tr('mapa.mapa.nombre.errores') } }

/** Hosting → nombre e id en precios.yml. */
const HOSTS: [string, string, string][] = [['render.yaml', 'render', 'Render'], ['render.yml', 'render', 'Render'], ['vercel.json', 'vercel', 'Vercel'], ['netlify.toml', 'netlify', 'Netlify'], ['fly.toml', 'fly', 'Fly.io'], ['railway.json', 'railway', 'Railway'], ['railway.toml', 'railway', 'Railway'], ['wrangler.toml', 'cloudflare', 'Cloudflare'], ['wrangler.jsonc', 'cloudflare', 'Cloudflare'], ['app.yaml', 'gcp', 'Google Cloud'], ['Procfile', 'heroku', 'Heroku']]

function precio(id: string): string | null {
  try {
    const raiz = join(PUZEL_ROOT, 'data', 'infra', 'precios.yml')
    const y = parseYaml(readFileSync(raiz, 'utf8')) as { hosting?: Record<string, { precio: number[]; estimado?: boolean }> }
    const p = y.hosting?.[id]?.precio
    if (!p) return null
    return p[0] === 0 ? tr('mapa.mapa.precio.gratis', { extra: p[1] ? tr('mapa.mapa.precio.gratis_extra', { p1: p[1] }) : '' }) : tr('mapa.mapa.precio.desde', { p0: p[0] })
  } catch {
    return null
  }
}

export interface Opciones {
  nombre?: string
  /** carpeta tuya abierta en Puzel (no la hizo Puzel) */
  abierta?: boolean
  /** para pruebas: cómo conseguir el ícono oficial de AWS */
  iconoAws?: (archivo: string) => Promise<string | null>
}

export async function mapaInfra(dir: string, o: Opciones = {}): Promise<MapaInfra> {
  const { archivos, enlaces, cortado } = leerCarpeta(dir)
  const noSupe: string[] = []
  if (enlaces.length) noSupe.push(tr(enlaces.length === 1 ? 'mapa.mapa.nosupe.enlace_uno' : 'mapa.mapa.nosupe.enlaces_varios', { n: enlaces.length, lista: enlaces.slice(0, 3).join(', ') }))
  if (cortado) noSupe.push(tr('mapa.mapa.nosupe.carpeta_grande', { n: MAX_ARCHIVOS }))
  const porRuta = new Map(archivos.map((a) => [a.ruta, a]))
  const env = uno(dir, '.env') ?? ''
  const puesta = (k: string) => new RegExp(`^[ \\t]*(?:export[ \\t]+)?${k}[ \\t]*=[ \\t]*["']?[^\\s"'#]`, 'm').test(env)
  const deApp = existsSync(join(dir, 'servidor', 'base')) || existsSync(join(dir, 'puzel.json'))

  // package.json (los de subcarpetas también: monorepos)
  const deps = new Map<string, string>()
  for (const a of archivos.filter((x) => /(^|\/)package\.json$/.test(x.ruta) && x.ruta.split('/').length <= 3)) {
    try {
      const j = JSON.parse(a.texto) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
      for (const n of Object.keys({ ...j.dependencies, ...j.devDependencies })) if (!deps.has(n)) deps.set(n, a.ruta)
    } catch {
      noSupe.push(tr('mapa.mapa.nosupe.json_invalido', { ruta: a.ruta }))
    }
  }
  const codigo = archivos.filter((a) => /\.(tsx?|jsx?|mjs|cjs|svelte|vue|astro)$/.test(a.ruta) && !/(^|\/)(test|tests|__tests__|e2e)\//.test(a.ruta) && !/\.(test|spec)\./.test(a.ruta))
  const usaEnCodigo = (re: RegExp) => codigo.filter((a) => re.test(a.texto)).map((a) => a.ruta)

  // ---- caminos del servidor
  const caminos: Camino[] = []
  for (const a of codigo) {
    if (/^servidor\/base\//.test(a.ruta)) continue
    const n = [...rutasNext(a), ...rutasSvelteKit(a)]
    if (n.length || /(^|\/)\+page\.server\.[jt]s$/.test(a.ruta)) caminos.push(...n)
    else if (/\.(ts|js|mjs|cjs)$/.test(a.ruta)) caminos.push(...rutasDe(a.texto, a.ruta).filter((c) => !/^\/(@|assets\/|node_modules)/.test(c.ruta)))
  }
  const grupos = new Map<string, Camino[]>()
  for (const c of caminos) grupos.set(grupoDe(c.ruta), [...(grupos.get(grupoDe(c.ruta)) ?? []), c])
  const servidores = [...new Set(caminos.map((c) => c.archivo))]

  // ---- piezas
  const piezas: PiezaMapa[] = []
  const pieza = (p: Omit<PiezaMapa, 'que' | 'archivos' | 'estado' | 'donde'> & Partial<Pick<PiezaMapa, 'que' | 'archivos' | 'estado' | 'donde'>>) => {
    const ya = piezas.find((x) => x.id === p.id)
    if (ya) return ya
    const x: PiezaMapa = { que: QUE[p.tipo], archivos: [], estado: 'funciona', donde: 'app', ...p }
    piezas.push(x)
    return x
  }
  const pagina = codigo.filter((a) => /^(src\/(?!puente\/|base\/).*|(?:src\/)?app\/(?!api\/).*page|(?:src\/)?pages\/(?!api\/).*|components\/.*)\.(tsx|jsx|svelte|vue|astro)$/.test(a.ruta)).map((a) => a.ruta)
  const html = archivos.some((a) => a.ruta === 'package.json') || existsSync(join(dir, 'index.html'))
  pieza({ id: 'usuarios', tipo: 'usuarios', nombre: tr('mapa.mapa.nombre.usuarios'), nota: tr('mapa.mapa.nota.celular_computador'), donde: 'gente' })
  pieza({ id: 'direccion', tipo: 'direccion', nombre: tr('mapa.mapa.nombre.direccion'), nota: tr('mapa.mapa.nota.al_publicarla'), donde: 'gente' })
  if (pagina.length || html) pieza({ id: 'pagina', tipo: 'pagina', nombre: tr('mapa.mapa.nombre.pagina'), nota: pagina.length > 1 ? tr('mapa.mapa.nota.pagina_varias', { n: pagina.length }) : tr('mapa.mapa.nota.pagina_una'), archivos: ordenar(pagina.length ? pagina : ['index.html']) })
  const admin = pagina.filter((f) => /admin/i.test(f))
  if (admin.length || grupos.has('admin')) pieza({ id: 'tu', tipo: 'tu', nombre: tr('mapa.mapa.nombre.tu'), nota: tr('mapa.mapa.nota.administracion'), archivos: ordenar([...admin, ...(grupos.get('admin') ?? []).map((c) => c.archivo)]), donde: 'gente' })
  if (caminos.length) {
    pieza({ id: 'entrada', tipo: 'entrada', nombre: tr('mapa.mapa.nombre.entrada'), nota: tr('mapa.mapa.nota.recibe_pedidos'), archivos: ordenar(['servidor/index.ts', 'servidor/base/app.ts'].filter((f) => porRuta.has(f)).concat(servidores)) })
    for (const [g, cs] of [...grupos].sort((x, y) => y[1].length - x[1].length)) {
      pieza({ id: `camino:${g}`, tipo: 'camino', nombre: `/${g}`, nota: tr('mapa.mapa.nota.caminos', { n: cs.length }), caminos: cs, archivos: [...new Set(cs.map((c) => c.archivo))], enServidor: true })
    }
  }

  // ---- base de datos
  const t = tablasDe(archivos)
  const sqliteNode = usaEnCodigo(/from\s+['"]node:sqlite['"]/).length > 0
  if (t.tablas.length || t.deBase.length || sqliteNode) {
    const motorDb = MOTORES[archivos.map((a) => (a.ruta.endsWith('.prisma') ? /datasource\s+\w+\s*\{[^}]*provider\s*=\s*["'](\w+)["']/.exec(a.texto)?.[1] : undefined)).find(Boolean) ?? '']
    const cuantas = t.tablas.length ? tr('mapa.mapa.nota.tabla_cuantas', { n: t.tablas.length }) : tr('mapa.mapa.nota.guarda_datos')
    const b = pieza({ id: 'base', tipo: 'base', nombre: tr('mapa.mapa.nombre.base'), nota: motorDb ? `${motorDb} · ${cuantas}` : cuantas, archivos: ordenar(t.archivos) })
    b.tablas = t.tablas
    if (t.deBase.length) b.que += tr('mapa.mapa.que.base_extra', { n: t.deBase.length })
  }

  // ---- fotos y archivos
  // «assets» puede ser cualquier cosa: cuenta solo si su código guarda o entrega archivos (como /api/assets de wishlist)
  const tocaArchivos = /\b(readFile|createReadStream|writeFile|createWriteStream|sendFile|formData\(|multer|busboy|formidable|putObject|uploads?\/)/
  const subeFotos = [...grupos.keys()].filter((g) => /^(archivos|fotos|imagenes|images|uploads?|subir|media|files)$/.test(g)
    || (g === 'assets' && grupos.get(g)!.some((c) => tocaArchivos.test(porRuta.get(c.archivo)?.texto ?? ''))))
  if (subeFotos.length) pieza({ id: 'fotos', tipo: 'fotos', nombre: tr('mapa.mapa.nombre.fotos'), nota: tr('mapa.mapa.nota.las_sube_gente'), archivos: subeFotos.flatMap((g) => grupos.get(g)!.map((c) => c.archivo)).filter((x, i, xs) => xs.indexOf(x) === i) })

  // ---- lo de Puzel: cuentas, correos, pagos, tareas de fondo (servidor/base)
  if (deApp && existsSync(join(dir, 'servidor', 'base'))) {
    if (porRuta.has('servidor/base/cuentas.ts')) pieza({ id: 'cuentas', tipo: 'cuentas', nombre: tr('mapa.mapa.nombre.cuentas'), nota: tr('mapa.mapa.nota.ya_probado'), archivos: ['servidor/base/cuentas.ts', 'servidor/base/seguridad.ts'].filter((f) => porRuta.has(f)) })
    if (porRuta.has('servidor/base/correo.ts')) {
      const ok = puesta('RESEND_API_KEY')
      pieza({ id: 'correos', tipo: 'correos', nombre: tr('mapa.mapa.nombre.correos'), nota: ok ? tr('mapa.mapa.nota.conectado') : tr('mapa.mapa.nota.de_prueba'), marca: 'Resend', estado: ok ? 'funciona' : 'prueba', archivos: ['servidor/base/correo.ts'], ...(ok ? {} : { falta: tr('mapa.mapa.falta.correos'), conectar: 'correos' as const }) })
    }
    const cobra = codigo.some((a) => /^servidor\/(?!base\/)/.test(a.ruta) && /PAGO_URL|\/cobros/.test(a.texto))
    if (cobra) {
      const ok = puesta('MP_ACCESS_TOKEN')
      pieza({ id: 'pagos', tipo: 'pagos', nombre: tr('mapa.mapa.nombre.pagos'), nota: ok ? tr('mapa.mapa.nota.conectado') : tr('mapa.mapa.nota.de_prueba'), marca: 'Mercado Pago', estado: ok ? 'funciona' : 'prueba', archivos: ['servidor/base/mercadopago.ts'].filter((f) => porRuta.has(f)), ...(ok ? {} : { falta: tr('mapa.mapa.falta.pagos'), conectar: 'pagos' as const }) })
    }
    if (porRuta.has('servidor/base/cola.ts')) pieza({ id: 'cola', tipo: 'cola', nombre: tr('mapa.mapa.nombre.cola'), nota: tr('mapa.mapa.nota.correos_respaldos'), archivos: ['servidor/base/cola.ts', 'servidor/base/respaldo.ts'].filter((f) => porRuta.has(f)) })
  }

  // ---- paquetes de servicios de afuera
  const claves = new Set<string>()
  for (const a of archivos.filter((x) => /(^|\/)\.env\.(example|ejemplo|sample|local\.example)$/.test(x.ruta))) for (const m of a.texto.matchAll(/^\s*(?:export\s+)?([A-Z][A-Z0-9_]{1,80})\s*=/gm)) claves.add(m[1]!)
  for (const [n, desde] of deps) {
    const s = PAQUETES.find(([re]) => re.test(n))?.[1]
    if (!s) continue
    const id: string = s.id ?? s.tipo
    const ya = piezas.find((x) => x.id === id)
    const donde = codigo.filter((a) => a.texto.includes(`'${n}'`) || a.texto.includes(`"${n}"`) || a.texto.includes(`'${n}/`)).map((a) => a.ruta)
    if (ya) {
      ya.marca ??= s.marca
      ya.archivos = ordenar([...ya.archivos, ...donde])
      continue
    }
    const conClave = s.claves.length === 0 || s.claves.some(puesta)
    const nombre = s.nombre ?? NOMBRE[s.tipo] ?? s.marca
    // si ni el .env.example ni el código nombran su clave, se configura de otra forma (por ejemplo, en los ajustes de la app)
    if (!conClave && !s.claves.some((k) => claves.has(k) || codigo.some((a) => leeDelEnv(k).test(a.texto)))) {
      pieza({ id, tipo: s.tipo, nombre, nota: s.marca === nombre ? tr('mapa.mapa.nota.configura_app') : s.marca, marca: s.marca, archivos: ordenar(donde.length ? donde : [desde]), estado: 'falta', falta: tr('mapa.mapa.falta.sin_env') })
      continue
    }
    pieza({ id, tipo: s.tipo, nombre, nota: s.marca === nombre ? (conClave ? tr('mapa.mapa.nota.conectado') : tr('mapa.mapa.nota.falta_conectar')) : s.marca, marca: s.marca, archivos: ordenar(donde.length ? donde : [desde]), estado: conClave ? 'funciona' : 'falta', ...(conClave ? {} : { falta: tr('mapa.mapa.falta.clave_env', { clave: s.claves.find((k) => claves.has(k) || codigo.some((a) => leeDelEnv(k).test(a.texto))) ?? s.claves[0] }), conectar: 'conectar' as const }) })
  }
  // la IA nombrada solo por claves del .env.example
  for (const [re, tipo, marca] of [[/^OPENAI_API_KEY$/, 'ia', 'OpenAI'], [/^ANTHROPIC_API_KEY$/, 'ia', 'Anthropic'], [/^STRIPE_SECRET_KEY$/, 'pagos', 'Stripe'], [/^RESEND_API_KEY$/, 'correos', 'Resend'], [/^TWILIO_/, 'sms', 'Twilio']] as [RegExp, TipoPieza, string][]) {
    const k = [...claves].find((x) => re.test(x))
    if (!k || piezas.some((x) => x.tipo === tipo)) continue
    const ok = puesta(k)
    pieza({ id: tipo, tipo, nombre: NOMBRE[tipo] ?? marca, nota: marca, marca, estado: ok ? 'funciona' : 'falta', archivos: [...archivos.filter((a) => /\.env\.(example|ejemplo|sample)/.test(a.ruta)).map((a) => a.ruta)], ...(ok ? {} : { falta: tr('mapa.mapa.falta.clave_env_simple', { clave: k }), conectar: 'conectar' as const }) })
  }

  // ---- docker-compose
  const nombresApp = new Set([o.nombre, dir.split(/[\\/]/).filter(Boolean).pop(), ...archivos.filter((a) => a.ruta === 'package.json').map((a) => { try { return (JSON.parse(a.texto) as { name?: string }).name } catch { return undefined } })].filter((x): x is string => !!x).map((x) => x.toLowerCase().replace(/^@[^/]+\//, '')))
  /** la imagen es la de la app misma (ghcr.io/dueño/wishlist:latest con la app «wishlist») */
  const esLaApp = (img: string, servicio: string) => { const base = img.split('/').pop()?.split(/[:@]/)[0] ?? ''; return (!!base && nombresApp.has(base)) || (!img && nombresApp.has(servicio.toLowerCase())) }
  let laAppEnDocker = false
  for (const a of archivos.filter((x) => /(^|\/)(docker-)?compose\.ya?ml$/.test(x.ruta))) {
    let y: { services?: Record<string, { image?: string; build?: unknown }> }
    try {
      y = parseYaml(a.texto) as typeof y
    } catch {
      noSupe.push(tr('mapa.mapa.nosupe.yaml_invalido', { ruta: a.ruta }))
      continue
    }
    for (const [n, s] of Object.entries(y?.services ?? {})) {
      const img = String(s?.image ?? '').toLowerCase()
      const t2 = IMAGENES().find(([re]) => re.test(img) || re.test(n.toLowerCase()))
      if (t2) {
        const id = t2[1] === 'direccion' ? 'direccion' : t2[1]
        const p = piezas.find((x) => x.id === id) ?? pieza({ id, tipo: t2[1], nombre: NOMBRE[t2[1]] ?? t2[2], nota: t2[2], marca: t2[2] })
        p.archivos = ordenar([...p.archivos, a.ruta])
        if (p.donde === 'app' || p.donde === 'afuera') p.donde = 'docker'
      } else if (s?.build || esLaApp(img, n)) {
        laAppEnDocker = true
      } else noSupe.push(tr('mapa.mapa.nosupe.servicio_desconocido', { ruta: a.ruta, servicio: n, extra: img ? ` (${img})` : '' }))
    }
  }

  // ---- AWS de verdad
  const usaAws = new Map<string, string[]>()
  const anota = (svc: string, f: string) => usaAws.set(svc, [...new Set([...(usaAws.get(svc) ?? []), f])])
  for (const [n] of deps) {
    const m = /^@aws-sdk\/client-([\w-]+)$/.exec(n)
    if (m && SDK[m[1]!]) for (const f of usaEnCodigo(new RegExp(`['"]@aws-sdk/(client-${m[1]}|lib-dynamodb)['"]`))) anota(SDK[m[1]!]!, f)
    else if (m && !SDK[m[1]!]) noSupe.push(tr('mapa.mapa.nosupe.aws_desconocido', { servicio: m[1], paquete: n }))
  }
  for (const a of codigo) for (const m of a.texto.matchAll(/['"]aws-cdk-lib\/(aws-[\w-]+)['"]/g)) if (CDK[m[1]!] && new RegExp(`new\\s+\\w+\\.(Function|NodejsFunction|Bucket|Table|RestApi|HttpApi|LambdaRestApi|Distribution|Queue|Topic|UserPool|Rule|StateMachine|DatabaseInstance|DatabaseCluster|CfnCacheCluster|FargateService|Ec2Service|Secret|Domain|EmailIdentity)\\b`).test(a.texto)) anota(CDK[m[1]!]!, a.ruta)
  const tfDesconocidos = new Set<string>()
  for (const a of archivos.filter((x) => x.ruta.endsWith('.tf'))) {
    for (const m of a.texto.matchAll(/^\s*resource\s+"(aws_[\w]+)"\s+"[\w-]+"/gm)) {
      const s = TF.find(([re]) => re.test(m[1]!))?.[1]
      if (s) anota(s, a.ruta)
      else if (!TF_DETALLE.test(m[1]!)) tfDesconocidos.add(m[1]!)
    }
  }
  if (tfDesconocidos.size) noSupe.push(tr('mapa.mapa.nosupe.terraform_desconocido', { lista: `${[...tfDesconocidos].slice(0, 6).join(', ')}${tfDesconocidos.size > 6 ? '…' : ''}` }))
  const icono = o.iconoAws ?? ((f: string) => iconoAws(f))
  for (const [svc, fs] of usaAws) {
    const d = AWS[svc]!
    const ic = await icono(d.archivo).catch(() => null)
    const rol = d.rol ? piezas.find((x) => x.id === d.rol) : undefined
    const aws = { servicio: d.servicio, archivo: d.archivo, icono: ic }
    if (rol) {
      rol.aws = aws
      rol.archivos = ordenar([...rol.archivos, ...fs])
      rol.nota = d.servicio
      rol.donde = 'aws'
    } else {
      const id = d.rol ?? `aws:${svc}`
      pieza({ id, tipo: d.tipo, nombre: d.rol ? (NOMBRE[d.tipo] ?? d.servicio) : d.servicio.replace(/^(Amazon|AWS) /, ''), nota: d.servicio, aws, archivos: ordenar(fs), donde: 'aws', ...(d.tipo === 'funcion' ? { que: QUE.funcion } : {}) })
    }
  }

  // ---- lo que no sé leer
  if (archivos.some((a) => /(^|\/)(requirements\.txt|pyproject\.toml)$/.test(a.ruta) || a.ruta.endsWith('.py'))) noSupe.push(tr('mapa.mapa.nosupe.python'))
  if (archivos.some((a) => a.ruta.endsWith('.go'))) noSupe.push(tr('mapa.mapa.nosupe.go'))
  if (archivos.some((a) => a.ruta.endsWith('.php') || a.ruta.endsWith('.rb'))) noSupe.push(tr('mapa.mapa.nosupe.php_ruby'))
  if (!caminos.length && codigo.some((a) => /express\(\)|new Hono\(|fastify\(|createServer\(/.test(a.texto))) noSupe.push(tr('mapa.mapa.nosupe.servidor_sin_caminos'))

  // ---- dónde vive
  const lugares: Lugar[] = [{ id: 'gente', nombre: tr('mapa.mapa.lugar.gente_nombre'), detalle: tr('mapa.mapa.lugar.gente_detalle'), costo: null }]
  const host = HOSTS.find(([f]) => porRuta.has(f) || existsSync(join(dir, f)))
  let hostId = 'computador'
  if (host) {
    hostId = host[1]
    const f = uno(dir, host[0])
    if (host[0].startsWith('render') && f) {
      try {
        const y = parseYaml(f) as { services?: { type?: string; name?: string }[]; databases?: unknown[] }
        const n = y?.services?.length ?? 0
        lugares.push({ id: 'app', nombre: host[2], detalle: tr('mapa.mapa.lugar.publica', { host: host[2], extra: n ? ` (${tr('mapa.mapa.lugar.servicios', { n, bd: y.databases?.length ? tr('mapa.mapa.lugar.y_base') : '' })})` : '' }), costo: precio(hostId) })
      } catch {
        noSupe.push(tr('mapa.mapa.nosupe.host_invalido', { archivo: host[0] }))
        lugares.push({ id: 'app', nombre: host[2], detalle: tr('mapa.mapa.lugar.publica', { host: host[2], extra: '' }), costo: precio(hostId) })
      }
    } else lugares.push({ id: 'app', nombre: host[2], detalle: tr('mapa.mapa.lugar.publica', { host: host[2], extra: '' }), costo: precio(hostId) })
  } else if (usaAws.size) {
    hostId = 'aws'
    lugares.push({ id: 'app', nombre: tr('mapa.mapa.nombre.tu_app'), detalle: tr('mapa.mapa.lugar.aws_detalle'), costo: null })
  } else if (laAppEnDocker) lugares.push({ id: 'app', nombre: tr('mapa.mapa.nombre.tu_app'), detalle: tr('mapa.mapa.lugar.docker_detalle'), costo: null })
  else lugares.push({ id: 'app', nombre: tr('mapa.mapa.nombre.tu_computador'), detalle: o.abierta ? tr('mapa.mapa.lugar.computador_abierta') : tr('mapa.mapa.lugar.computador_cerrada'), costo: tr('mapa.mapa.lugar.costo_cero') })
  if (piezas.some((p) => p.donde === 'docker')) lugares.push({ id: 'docker', nombre: tr('mapa.mapa.lugar.contenedores_nombre'), detalle: tr('mapa.mapa.lugar.contenedores_detalle'), costo: null })
  if (usaAws.size) lugares.push({ id: 'aws', nombre: 'AWS', detalle: tr('mapa.mapa.lugar.aws_servicios', { lista: [...usaAws.keys()].map((s) => AWS[s]!.servicio).join(', ') }), costo: precio('aws') })
  // Auth.js y Better Auth son código que corre dentro de la app, no una empresa de afuera
  const afuera = piezas.filter((p) => p.donde === 'app' && !!p.marca && !/^(Auth\.js|Better Auth)$/.test(p.marca) && (!['base', 'cache', 'cola', 'busqueda'].includes(p.tipo) || /Supabase|Firebase|Neon|Upstash/.test(p.marca)))
  for (const p of afuera) p.donde = 'afuera'
  if (afuera.length) lugares.push({ id: 'afuera', nombre: tr('mapa.mapa.lugar.afuera_nombre'), detalle: tr('mapa.mapa.lugar.afuera_detalle'), costo: null })

  // ---- líneas
  const lineas: Linea[] = []
  const hay = (id: string) => piezas.some((p) => p.id === id)
  const une = (de: string, a: string, x: Partial<Linea> = {}) => hay(de) && hay(a) && lineas.push({ de, a, ...x })
  une('usuarios', 'direccion')
  une('usuarios', 'pagina')
  une('tu', 'pagina', { soloIda: true, nota: tr('mapa.mapa.nota.administra') })
  const servidor = hay('entrada') ? 'entrada' : null
  if (servidor) {
    une('pagina', 'entrada')
    lineas.push({ de: 'entrada', a: 'grupo:servidor' })
  }
  const desde = servidor ? 'grupo:servidor' : 'pagina'
  for (const p of piezas) {
    if (['usuarios', 'tu', 'direccion', 'pagina', 'entrada'].includes(p.id) || p.enServidor) continue
    lineas.push({ de: desde, a: p.id, ...(p.estado === 'falta' ? { falta: true } : {}) })
  }

  // ---- el viaje de un pedido
  const caminoPedido = piezas.find((p) => p.id === 'camino:pedidos' || p.id === 'camino:orders' || p.id === 'camino:checkout') ?? piezas.find((p) => p.tipo === 'camino')
  const pedido = ['usuarios', 'pagina', servidor, caminoPedido?.id, hay('pagos') ? 'pagos' : null, hay('base') ? 'base' : null].filter((x): x is string => !!x && hay(x))
  return { nombre: o.nombre ?? '', abierta: !!o.abierta, piezas: piezas.map((p) => ({ ...p, archivos: p.archivos.slice(0, 12) })), lineas, lugares, pedido, noSupe: [...new Set(noSupe)].slice(0, 20) }
}
const ordenar = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b))
