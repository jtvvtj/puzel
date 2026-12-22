/**
 * «Fuentes de descubrimiento»: inventario de SOLO LECTURA de las cuentas que la persona conectó en Puzel (Conectar),
 * con su permiso explícito, para ver lo que configuró a mano en la consola del proveedor y el repo no muestra.
 *
 * Un adaptador por proveedor. Cada uno pide al MCP de esa cuenta solo herramientas que `frena()` deja pasar sin
 * permiso (las que solo leen); nunca escribe, nunca guarda ni muestra secretos (se tapan antes de guardar).
 * Las pruebas usan `fuenteDeMentira` / un `Conexion` de mentira: en desarrollo no se llama a ninguna nube.
 */
import type { Tool } from '@modelcontextprotocol/sdk/types.js'
import { frena } from '../puente-servicios'
import { escribirEnApp, tapar, uno } from './leer'
import type { ProveedorCuenta, TipoComponente } from './tipos'
import { t as tr } from '../idioma'

export interface RecursoCuenta {
  tipo: TipoComponente
  /** «Lambda», «S3», «Postgres», «Web Service»… */
  servicio: string
  nombre: string
  region?: string
  /** identificador del proveedor (sin número de cuenta: se tapa) */
  id?: string
  detalle?: Record<string, string | number | boolean>
}
export interface Inventario { proveedor: ProveedorCuenta; fecha: string; cuenta?: string; recursos: RecursoCuenta[]; errores: string[] }

/** Lo mínimo de una conexión MCP: qué herramientas hay y llamar una. */
export interface Conexion {
  herramientas(): Promise<Pick<Tool, 'name' | 'annotations' | 'inputSchema'>[]>
  llamar(nombre: string, args: Record<string, unknown>): Promise<unknown>
}
export interface FuenteDescubrimiento {
  proveedor: ProveedorCuenta
  nombre: string
  /** id del servicio en data/infra/mcp.yml (Conectar) */
  servicio: string
  leer(c: Conexion, o: { regiones: string[] }): Promise<Inventario>
}

const ahora = () => new Date().toISOString()
/** saca el JSON de un resultado MCP (content[].text) */
export function datosDe(r: unknown): unknown {
  const x = r as { content?: { type: string; text?: string }[]; structuredContent?: unknown; isError?: boolean }
  if (x?.isError) throw new Error(x.content?.map((c) => c.text).join(' ').slice(0, 200) ?? 'error')
  if (x?.structuredContent) return x.structuredContent
  const t = x?.content?.filter((c) => c.type === 'text').map((c) => c.text ?? '').join('\n') ?? ''
  try {
    return JSON.parse(t)
  } catch {
    const j = /[[{][\s\S]*[\]}]/.exec(t)?.[0]
    try { return j ? JSON.parse(j) : t } catch { return t }
  }
}
/** primera lista de objetos dentro de una respuesta (proyectos, servicios…) */
export function listaDe(x: unknown, claves: string[] = []): Record<string, unknown>[] {
  if (Array.isArray(x)) return x.filter((y) => y && typeof y === 'object') as Record<string, unknown>[]
  if (x && typeof x === 'object') {
    const o = x as Record<string, unknown>
    for (const k of [...claves, 'projects', 'services', 'items', 'data', 'result', 'results', 'functions', 'tables', 'buckets', 'databases', 'instances', 'apps', 'domains', 'workers', 'resources']) if (Array.isArray(o[k])) return listaDe(o[k])
    for (const v of Object.values(o)) if (Array.isArray(v) && v.some((y) => y && typeof y === 'object')) return listaDe(v)
  }
  return []
}
const s = (x: unknown) => (typeof x === 'string' ? tapar(x) : typeof x === 'number' ? String(x) : undefined)

/** Llama solo si la herramienta existe y solo lee. */
async function leerCon(c: Conexion, nombres: (string | RegExp)[], args: Record<string, unknown>, errores: string[]): Promise<unknown | null> {
  const hs = await c.herramientas()
  const h = nombres.map((n) => hs.find((x) => (typeof n === 'string' ? x.name === n : n.test(x.name)))).find(Boolean)
  if (!h) return null
  const motivo = frena(h, args)
  if (motivo) {
    errores.push(tr('motor-arquitectura.no_llamo', { nombre: h.name, motivo }))
    return null
  }
  try {
    return datosDe(await c.llamar(h.name, args))
  } catch (e) {
    errores.push(`${h.name}: ${tapar(String((e as Error).message ?? e)).slice(0, 160)}`)
    return null
  }
}

// ---------------------------------------------------------------- adaptadores
const vercel: FuenteDescubrimiento = {
  proveedor: 'vercel', nombre: 'Vercel', servicio: 'vercel',
  async leer(c) {
    const errores: string[] = []
    const recursos: RecursoCuenta[] = []
    for (const p of listaDe(await leerCon(c, ['list_projects', /^list[_-]?projects$/], {}, errores), ['projects']).slice(0, 50)) recursos.push({ tipo: 'web', servicio: 'Vercel Project', nombre: s(p.name) ?? '?', id: s(p.id), detalle: { ...(s(p.framework) ? { framework: s(p.framework)! } : {}), ...(s(p.nodeVersion) ? { node: s(p.nodeVersion)! } : {}) } })
    return { proveedor: 'vercel', fecha: ahora(), recursos, errores }
  },
}
const supabase: FuenteDescubrimiento = {
  proveedor: 'supabase', nombre: 'Supabase', servicio: 'supabase',
  async leer(c) {
    const errores: string[] = []
    const recursos: RecursoCuenta[] = []
    for (const p of listaDe(await leerCon(c, ['list_projects'], {}, errores)).slice(0, 10)) {
      const id = s(p.id) ?? s(p.ref)
      const region = s(p.region)
      recursos.push({ tipo: 'base', servicio: 'Postgres', nombre: s(p.name) ?? id ?? '?', ...(id ? { id } : {}), ...(region ? { region } : {}), detalle: { ...(s(p.status) ? { estado: s(p.status)! } : {}) } })
      if (!id) continue
      const tablas = listaDe(await leerCon(c, ['list_tables'], { project_id: id, schemas: ['public'] }, errores))
      if (tablas.length) recursos.push({ tipo: 'base', servicio: 'Tablas', nombre: `${s(p.name) ?? id}: ${tablas.length} tablas`, detalle: { tablas: tablas.slice(0, 40).map((t) => s(t.name)).filter(Boolean).join(', ') } })
      for (const f of listaDe(await leerCon(c, ['list_edge_functions'], { project_id: id }, errores)).slice(0, 30)) recursos.push({ tipo: 'funcion', servicio: 'Edge Function', nombre: s(f.name) ?? s(f.slug) ?? '?', ...(region ? { region } : {}) })
      for (const b of listaDe(await leerCon(c, ['list_storage_buckets', /storage.*buckets/], { project_id: id }, errores)).slice(0, 30)) recursos.push({ tipo: 'archivos', servicio: 'Storage', nombre: s(b.name) ?? s(b.id) ?? '?', ...(region ? { region } : {}) })
    }
    return { proveedor: 'supabase', fecha: ahora(), recursos, errores }
  },
}
const render: FuenteDescubrimiento = {
  proveedor: 'render', nombre: 'Render', servicio: 'render',
  async leer(c) {
    const errores: string[] = []
    const recursos: RecursoCuenta[] = []
    for (const x of listaDe(await leerCon(c, ['list_services'], {}, errores)).slice(0, 50)) {
      const sv = (x.service ?? x) as Record<string, unknown>
      const det = (sv.serviceDetails ?? {}) as Record<string, unknown>
      const tipo = s(sv.type) ?? ''
      recursos.push({ tipo: /worker/.test(tipo) ? 'worker' : /cron/.test(tipo) ? 'cron' : /static/.test(tipo) ? 'cdn' : 'web', servicio: tipo || 'Web Service', nombre: s(sv.name) ?? '?', ...(s(det.region) ? { region: s(det.region)! } : {}), detalle: { ...(s(det.plan) ? { plan: s(det.plan)! } : {}), ...(s(det.schedule) ? { cada: s(det.schedule)! } : {}) } })
    }
    for (const x of listaDe(await leerCon(c, ['list_postgres_instances'], {}, errores)).slice(0, 20)) recursos.push({ tipo: 'base', servicio: 'Postgres', nombre: s(x.name) ?? '?', ...(s(x.region) ? { region: s(x.region)! } : {}), detalle: { ...(s(x.plan) ? { plan: s(x.plan)! } : {}) } })
    for (const x of listaDe(await leerCon(c, ['list_key_value'], {}, errores)).slice(0, 20)) recursos.push({ tipo: 'cache', servicio: 'Key Value', nombre: s(x.name) ?? '?', ...(s(x.region) ? { region: s(x.region)! } : {}), detalle: { ...(s(x.plan) ? { plan: s(x.plan)! } : {}) } })
    return { proveedor: 'render', fecha: ahora(), recursos, errores }
  },
}
const cloudflare: FuenteDescubrimiento = {
  proveedor: 'cloudflare', nombre: 'Cloudflare', servicio: 'cloudflare',
  async leer(c) {
    const errores: string[] = []
    const recursos: RecursoCuenta[] = []
    const pares: [RegExp, TipoComponente, string][] = [[/^workers_list$|^workers[_-]?list/, 'funcion', 'Worker'], [/^r2_buckets_list$|r2.*list/, 'archivos', 'R2'], [/^d1_databases_list$|d1.*list/, 'base', 'D1'], [/^kv_namespaces_list$|kv.*list/, 'cache', 'KV']]
    for (const [re, tipo, servicio] of pares) for (const x of listaDe(await leerCon(c, [re], {}, errores)).slice(0, 40)) recursos.push({ tipo, servicio, nombre: s(x.name) ?? s(x.title) ?? s(x.id) ?? '?' })
    return { proveedor: 'cloudflare', fecha: ahora(), recursos, errores }
  },
}
const netlify: FuenteDescubrimiento = {
  proveedor: 'netlify', nombre: 'Netlify', servicio: 'netlify',
  async leer(c) {
    const errores: string[] = []
    const recursos = listaDe(await leerCon(c, [/get[-_]?projects|list[-_]?sites|get[-_]?sites/], {}, errores)).slice(0, 40).map((x): RecursoCuenta => ({ tipo: 'web', servicio: 'Netlify Site', nombre: s(x.name) ?? '?' }))
    return { proveedor: 'netlify', fecha: ahora(), recursos, errores }
  },
}
const railway: FuenteDescubrimiento = {
  proveedor: 'railway', nombre: 'Railway', servicio: 'railway',
  async leer(c) {
    const errores: string[] = []
    const recursos: RecursoCuenta[] = []
    for (const x of listaDe(await leerCon(c, [/^(list[-_]?services|service[-_]?list)$/], {}, errores)).slice(0, 40)) recursos.push({ tipo: /postgres|mysql|mongo/i.test(String(x.name ?? '')) ? 'base' : /redis/i.test(String(x.name ?? '')) ? 'cache' : 'web', servicio: 'Railway Service', nombre: s(x.name) ?? '?' })
    return { proveedor: 'railway', fecha: ahora(), recursos, errores }
  },
}
const firebase: FuenteDescubrimiento = {
  proveedor: 'firebase', nombre: 'Firebase', servicio: 'firebase',
  async leer(c) {
    const errores: string[] = []
    const recursos: RecursoCuenta[] = []
    for (const x of listaDe(await leerCon(c, [/^firebase_list_projects$|list[-_]?projects/], {}, errores)).slice(0, 10)) recursos.push({ tipo: 'base', servicio: 'Firebase Project', nombre: s(x.displayName) ?? s(x.projectId) ?? '?' })
    for (const x of listaDe(await leerCon(c, [/^firebase_list_apps$|list[-_]?apps/], {}, errores)).slice(0, 20)) recursos.push({ tipo: 'navegador', servicio: 'Firebase App', nombre: s(x.displayName) ?? s(x.appId) ?? '?' })
    return { proveedor: 'firebase', fecha: ahora(), recursos, errores }
  },
}
/**
 * AWS: con un MCP que corre comandos de la CLI (p. ej. «call_aws» de AWS Labs). Solo se aceptan comandos de lectura
 * de esta lista fija (list-/describe-/get-), revisados aquí mismo antes de mandarlos.
 */
export const COMANDOS_AWS: [string, TipoComponente, string, string][] = [
  ['resourcegroupstaggingapi get-resources', 'nube', 'Recurso', 'ResourceTagMappingList'],
  ['lambda list-functions', 'funcion', 'Lambda', 'Functions'],
  ['apigatewayv2 get-apis', 'api', 'API Gateway', 'Items'],
  ['apigateway get-rest-apis', 'api', 'API Gateway', 'items'],
  ['rds describe-db-instances', 'base', 'RDS', 'DBInstances'],
  ['s3api list-buckets', 'archivos', 'S3', 'Buckets'],
  ['sqs list-queues', 'cola', 'SQS', 'QueueUrls'],
  ['sns list-topics', 'cola', 'SNS', 'Topics'],
  ['dynamodb list-tables', 'base', 'DynamoDB', 'TableNames'],
  ['cloudfront list-distributions', 'cdn', 'CloudFront', 'DistributionList'],
  ['ecs list-clusters', 'api', 'ECS', 'clusterArns'],
  ['amplify list-apps', 'web', 'Amplify', 'apps'],
  ['cognito-idp list-user-pools --max-results 20', 'auth', 'Cognito', 'UserPools'],
  ['events list-rules', 'cron', 'EventBridge', 'Rules'],
  ['elasticache describe-cache-clusters', 'cache', 'ElastiCache', 'CacheClusters'],
]
export const esComandoAwsDeLectura = (cmd: string) => /^aws [a-z0-9-]+ (list|describe|get)-[a-z0-9-]+( --(region [a-z0-9-]+|max-results \d+|output json))*$/.test(cmd)
const aws: FuenteDescubrimiento = {
  proveedor: 'aws', nombre: 'AWS', servicio: 'aws',
  async leer(c, o) {
    const errores: string[] = []
    const recursos: RecursoCuenta[] = []
    const hs = await c.herramientas()
    const h = hs.find((x) => /^(call_aws|aws_cli|run_aws_cli|use_aws)$/.test(x.name))
    if (!h) return { proveedor: 'aws', fecha: ahora(), recursos, errores: [tr('motor-arquitectura.aws_sin_leer')] }
    const regiones = [...new Set(o.regiones.length ? o.regiones : ['us-east-1'])].slice(0, 4)
    for (const region of regiones) {
      for (const [sub, tipo, servicio, clave] of COMANDOS_AWS) {
        if (sub.startsWith('s3api') && region !== regiones[0]) continue
        if (sub.startsWith('cloudfront') && region !== regiones[0]) continue
        const cmd = `aws ${sub} --region ${region}`
        if (!esComandoAwsDeLectura(cmd)) continue
        let r: unknown
        try {
          r = datosDe(await c.llamar(h.name, { cli_command: cmd, command: cmd }))
        } catch (e) {
          errores.push(`${sub}: ${tapar(String((e as Error).message ?? e)).slice(0, 120)}`)
          continue
        }
        const raiz = (r && typeof r === 'object' ? (r as Record<string, unknown>) : {}) as Record<string, unknown>
        let xs: unknown = raiz[clave] ?? (raiz.response as Record<string, unknown> | undefined)?.[clave]
        if (clave === 'DistributionList') xs = (xs as { Items?: unknown[] } | undefined)?.Items
        for (const x of (Array.isArray(xs) ? xs : []).slice(0, 60)) {
          const nombre = typeof x === 'string' ? x.split('/').pop()! : s((x as Record<string, unknown>).FunctionName ?? (x as Record<string, unknown>).Name ?? (x as Record<string, unknown>).name ?? (x as Record<string, unknown>).DBInstanceIdentifier ?? (x as Record<string, unknown>).DomainName ?? (x as Record<string, unknown>).CacheClusterId ?? (x as Record<string, unknown>).ResourceARN ?? (x as Record<string, unknown>).TopicArn ?? (x as Record<string, unknown>).Id) ?? '?'
          const arn = typeof x === 'object' ? s((x as Record<string, unknown>).ResourceARN ?? (x as Record<string, unknown>).FunctionArn ?? (x as Record<string, unknown>).DBInstanceArn) : undefined
          const svcArn = arn ? /^arn:aws[\w-]*:([\w-]+):/.exec(arn)?.[1] : undefined
          if (sub.startsWith('resourcegroupstaggingapi')) {
            const MAP: Record<string, [TipoComponente, string]> = { lambda: ['funcion', 'Lambda'], s3: ['archivos', 'S3'], sqs: ['cola', 'SQS'], sns: ['cola', 'SNS'], dynamodb: ['base', 'DynamoDB'], rds: ['base', 'RDS'], apigateway: ['api', 'API Gateway'], cloudfront: ['cdn', 'CloudFront'], ecs: ['api', 'ECS'], 'cognito-idp': ['auth', 'Cognito'], events: ['cron', 'EventBridge'], elasticache: ['cache', 'ElastiCache'], amplify: ['web', 'Amplify'] }
            const m = svcArn ? MAP[svcArn] : undefined
            if (m) recursos.push({ tipo: m[0], servicio: m[1], nombre: tapar((arn ?? '').split(/[:/]/).pop() ?? nombre), region, ...(arn ? { id: tapar(arn) } : {}) })
            continue
          }
          const det: Record<string, string> = {}
          if (typeof x === 'object') {
            const o2 = x as Record<string, unknown>
            for (const k of ['Runtime', 'Engine', 'DBInstanceClass', 'ProtocolType', 'ScheduleExpression', 'CacheNodeType', 'MemorySize']) if (s(o2[k])) det[k.charAt(0).toLowerCase() + k.slice(1)] = s(o2[k])!
          }
          recursos.push({ tipo, servicio, nombre: tapar(nombre), region, ...(arn ? { id: tapar(arn) } : {}), ...(Object.keys(det).length ? { detalle: det } : {}) })
        }
      }
    }
    // la API de etiquetas repite lo que los listados ya dieron
    const vistos = new Set<string>()
    const unicos = recursos.filter((r) => { const k = `${r.servicio}|${r.nombre}|${r.region ?? ''}`; if (vistos.has(k)) return false; vistos.add(k); return true })
    return { proveedor: 'aws', fecha: ahora(), recursos: unicos, errores }
  },
}
export const FUENTES: Record<ProveedorCuenta, FuenteDescubrimiento> = { aws, vercel, supabase, render, cloudflare, netlify, railway, firebase }

/** Para pruebas: una conexión que responde con datos fijos y anota lo que se pidió. */
export function conexionDeMentira(herramientas: { name: string; readOnly?: boolean }[], respuestas: Record<string, unknown | ((args: Record<string, unknown>) => unknown)>): Conexion & { llamadas: { nombre: string; args: Record<string, unknown> }[] } {
  const llamadas: { nombre: string; args: Record<string, unknown> }[] = []
  return {
    llamadas,
    async herramientas() {
      return herramientas.map((h) => ({ name: h.name, inputSchema: { type: 'object' as const }, ...(h.readOnly ? { annotations: { readOnlyHint: true } } : {}) }))
    },
    async llamar(nombre, args) {
      llamadas.push({ nombre, args })
      const r = respuestas[nombre]
      const v = typeof r === 'function' ? (r as (a: Record<string, unknown>) => unknown)(args) : r
      return { content: [{ type: 'text', text: JSON.stringify(v ?? []) }] }
    },
  }
}

// ---------------------------------------------------------------- inventarios guardados en la app
const ARCHIVO = '.puzel/arquitectura-cuentas.json'
export function leerInventarios(dir: string): Inventario[] {
  try {
    const x = JSON.parse(uno(dir, ARCHIVO, 5_000_000) ?? '{}') as { inventarios?: Inventario[] }
    return (x.inventarios ?? []).filter((i) => i && FUENTES[i.proveedor] && Array.isArray(i.recursos))
  } catch {
    return []
  }
}
export function guardarInventario(dir: string, inv: Inventario | { proveedor: ProveedorCuenta; borrar: true }) {
  const xs = leerInventarios(dir).filter((i) => i.proveedor !== inv.proveedor)
  if (!('borrar' in inv)) xs.push({ ...inv, recursos: inv.recursos.map((r) => JSON.parse(tapar(JSON.stringify(r))) as RecursoCuenta), errores: inv.errores.map(tapar) })
  escribirEnApp(dir, ARCHIVO, `${JSON.stringify({ aviso: 'Inventario de solo lectura de tus cuentas (Puzel → Arquitectura). Sin claves.', inventarios: xs }, null, 2)}\n`)
}
