/**
 * Flujos clave trazados en el código, como en una entrevista de diseño de sistemas: desde la ruta (o la tarea, o el
 * aviso del proveedor) al handler, y desde ahí —siguiendo funciones importadas, métodos de clases inyectadas y
 * comandos CQRS hasta 4 niveles— a la base, la caché, la cola y los SDK de terceros. Cuando un paso deja trabajo en una
 * cola (BullMQ, lista de Redis, la cola de la plantilla) o en una bandeja de salida (outbox), el flujo sigue en el
 * worker que lo consume. Cada paso: frase simple + término técnico, con su archivo:línea real. Determinista.
 */
import { readdirSync, readFileSync, lstatSync } from 'node:fs'
import { join, posix } from 'node:path'
import { t as tr } from '../idioma'
import { TERCEROS, type DefTercero } from './catalogo'
import type { Ctx } from './contexto'
import { RE_DB_ESCRIBE, RE_DB_LEE } from './datos'
import { evidencia, tapar, type Archivo } from './leer'
import type { Modelo } from './modelo'
import { recursoDe, resolver, type Cuerpo, type Servir } from './servidor'
import { normOAuth, RE_OAUTH, type Servicios } from './servicios'
import type { Evidencia, Flujo, Paso, Protocolo, TipoFlujo } from './tipos'

/** qué clase de efecto es (para clasificar el flujo y seguirlo) */
type Clase = 'db' | 'pago' | 'pago-crea' | 'firma' | 'correo' | 'auth' | 'cache' | 'encola' | 'toma' | 'publica' | 'archivo' | 'ia' | 'api' | 'funcion'
export interface Efecto {
  a: string; accion: string; protocolo: Protocolo; ev: Evidencia; escribe: boolean
  clase: Clase
  /** posición en el archivo donde se vio (para ordenar los pasos como ocurren) */
  pos: number
  /** posición en su propio archivo (pos cambia al subir a quien llama) */
  p0: number
  tabla?: string
  /** nombre de la cola o lista de Redis (para encontrar quién la consume) */
  cola?: string
  /** expresión que nombra la cola (BullMQ: la variable de la cola) */
  colaVar?: string
  archivo: string
  /** visto por una palabra genérica (sendEmail…): se descarta si hay una llamada del SDK al mismo destino */
  generico?: boolean
}
type PasoSin = Omit<Paso, 'n'>

const AWS_LLAMADAS: [RegExp, string][] = [[/(PutObject|GetObject|DeleteObject|ListObjectsV2|HeadObject|CopyObject)Command|getSignedUrl\(|\.(upload_file|put_object|get_object|generate_presigned_url)\(/, 's3'], [/(SendMessage|SendMessageBatch|ReceiveMessage|DeleteMessage)Command|\.(send_message|receive_message)\(/, 'sqs'], [/InvokeCommand\b/, 'lambda'], [/(PutItem|GetItem|Query|Scan|UpdateItem|DeleteItem|BatchWriteItem|Put|Get|Update|Delete)Command\b|\.(put_item|get_item|update_item|delete_item|query|scan)\(/, 'dynamodb'], [/Send(Raw|Templated)?EmailCommand|\.send_email\(|sesv2\.SendEmailInput|\.SendEmail\(/, 'ses'], [/PublishCommand\b|\.publish\(\s*(?:TopicArn|\{)/, 'sns'], [/PutEventsCommand/, 'eventbridge'], [/(InvokeModel|Converse)(WithResponseStream)?Command/, 'bedrock']]

/** llamadas de SDK que el catálogo todavía no describe (solo para los flujos) */
const LLAMADAS_EXTRA: Record<string, RegExp> = {
  postmark: /\b\w*(?:postmark|Postmark)\w*\s*\.\s*(sendEmail\w*)\s*\(/,
  mailgun: /\b(?:mg|mailgun)\s*\.\s*messages\s*\.\s*create\s*\(/,
  sendgrid: /\bsgMail\s*\.\s*send\w*\s*\(/,
  smtp: /\b(?:transporter|transport|mailer)\s*\.\s*sendMail\s*\(/,
}

const NO_TABLA = /^(db|prisma|tx|knex|supabase|database|ctx|this|client|conn|connection|pool|sql|orm|em|manager|repository|repo|query|qb|session|objects|model|models|self|cursor|writeConnection|readConnection)$/i
const IGNORAR_LLAMADA = /^(if|for|while|switch|return|function|await|async|catch|typeof|new|require|import|console|JSON|Object|Array|String|Number|Boolean|Promise|Math|Date|fetch|json|parse|log|error|warn|info|debug|map|filter|reduce|find|forEach|some|every|push|pop|shift|then|set|get|has|include|includes|slice|splice|split|join|replace|trim|test|exec|toString|redirect|NextResponse|Response|setTimeout|setInterval|clearTimeout|super|constructor|isNaN|parseInt|parseFloat|encodeURIComponent|decodeURIComponent|keys|values|entries|assign|from|of|resolve|reject|all|len|str|int|dict|list|print|isinstance|range|sorted|enumerate|zip)$/

const con = (frase: string, tecnico: string) => (tecnico ? tr('arquitectura.flujo.con_tecnico', { frase, tecnico: tapar(tecnico.replace(/\s+/g, ' ').trim()).slice(0, 70) }) : frase)
const A = (k: string, v?: Record<string, string | number>) => tr(`arquitectura.flujo.accion.${k}`, v)

export function flujos(ctx: Ctx, m: Modelo, s: Servir, sv: Servicios): Flujo[] {
  const comps = [...m.componentes.values()]
  // la base principal: la más específica (D1 antes que un «sql» genérico)
  const bases = comps.filter((c) => c.capa === 'datos' && c.tipo === 'base').sort((x, y) => Number(/:sql$/.test(x.id)) - Number(/:sql$/.test(y.id)))
  const base = bases[0]?.id
  const protoBase: Protocolo = !base ? 'sql' : /supabase|firestore|firebase/.test(base) ? 'https' : /mongo|dynamo/.test(base) ? 'sdk' : 'sql'
  const conCola = m.hay('datos:cola') ? 'datos:cola' : comps.find((c) => c.tipo === 'cola' && c.capa === 'datos')?.id
  const redis = m.hay('datos:redis') ? 'datos:redis' : comps.find((c) => c.capa === 'datos' && /redis|valkey|upstash/i.test(`${c.id} ${c.tecnologia ?? ''}`))?.id
  const colaDe = (tipo: 'bull' | 'lista' | 'propia') => (tipo === 'lista' ? redis ?? conCola : conCola ?? redis)
  const terceros = TERCEROS.filter((d) => m.hay(`terceros:${d.id}`) && (d.llamadas || LLAMADAS_EXTRA[d.id]))
  const awsDe = (svc: string) => [...m.componentes.keys()].find((k) => k === `aws:${svc}` || k.startsWith(`aws:${svc}:`))
  const correo = comps.find((c) => c.tipo === 'correo')?.id
  const ia = comps.find((c) => c.tipo === 'ia')?.id
  const authExt = ['terceros:supabase-auth', 'terceros:firebase-auth', 'aws:cognito', 'terceros:clerk'].filter((id) => m.hay(id))
  const archivosFetch = comps.filter((c) => c.capa === 'datos' && c.tipo === 'archivos' && !c.id.startsWith('aws:') && !/supabase|disco|firebase/.test(c.id) && !ctx.tieneDep(/^(@aws-sdk\/client-s3|aws-sdk|minio|@google-cloud\/storage|boto3)$/))
  const apisFuera = comps.filter((c) => c.id.startsWith('terceros:api-'))
  const oauthIds = comps.filter((c) => c.id.startsWith('terceros:oauth-')).map((c) => c.id)
  const pagos = (id: string) => m.get(id)?.tipo === 'pagos'
  const cacheFuncion = new Map<string, Efecto[]>()
  const colasConNombre = [...new Set(ctx.codigo.flatMap((a) => [...a.texto.matchAll(/(?:const|let|var)\s+(\w+)\s*(?::[^=\n]+)?=\s*new\s+(?:Bull)?Queue\s*(?:<[^>(]*>)?\(/g)].map((x) => x[1]!)))].filter((n) => !/[qQ]ueue|^cola/.test(n)).sort().slice(0, 20)
  // server actions: el tramo de cada una termina donde cierra su función; y las envueltas
  // («export const signUp = validatedAction(schema, async (…) => {…})») también cuentan
  const cuerpos: Cuerpo[] = s.cuerpos.map((c) => (c.ruta.metodo === 'ACTION' ? { ...c, fin: Math.min(c.fin, finBloque(c.a.texto, c.ini)) } : c))
  if (s.servidor) for (const a of ctx.codigo.filter((x) => /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*['"]use server['"]/.test(x.texto))) {
    for (const x of a.texto.matchAll(/export\s+const\s+(\w+)\s*=\s*(?!async\b)(\w+)\s*\(/g)) {
      const h = x[1]!
      if (cuerpos.some((c) => c.a === a && c.ruta.handler === h)) continue
      const linea = a.texto.slice(0, x.index).split('\n').length
      cuerpos.push({ ruta: { metodo: 'ACTION', ruta: `action:${h}`, recurso: recursoDe(`/${h}`), archivo: a.ruta, linea, handler: h }, comp: s.servidor === 'servidor:api' && m.hay('servidor:web') ? 'servidor:web' : s.servidor, a, ini: x.index!, fin: finBloque(a.texto, x.index! + x[0].length - 1) })
    }
  }

  // Edge Functions de Supabase: cada supabase/functions/<nombre>/index.ts con Deno.serve es una ruta POST /functions/v1/<nombre>;
  // quien la invoca (supabase.functions.invoke('nombre')) da la evidencia del pedido, y si se llama como un tercero
  // (supabase/functions/postmark) es un webhook ENTRANTE de ese tercero
  const webhooks = [...sv.webhooks]
  const evPedido = new Map<Cuerpo, Evidencia>()
  if (m.hay('servidor:supabase-functions')) for (const a of ctx.codigo) {
    const n = /^(?:.*\/)?supabase\/functions\/([\w-]+)\/index\.(?:ts|js|mts|tsx)$/.exec(a.ruta)?.[1]
    const x = n && !n.startsWith('_') ? /\bDeno\.serve\(|(?<![.\w])serve\(/.exec(a.texto) : null
    if (!n || !x) continue
    const ruta = `/functions/v1/${n}`
    const cu: Cuerpo = { ruta: { metodo: 'POST', ruta, recurso: n.replace(/[-_]/g, ' '), archivo: a.ruta, linea: a.texto.slice(0, x.index).split('\n').length, handler: n }, comp: 'servidor:supabase-functions', a, ini: x.index, fin: finBloque(a.texto, x.index, 40000) }
    cuerpos.push(cu)
    for (const b of ctx.codigo) {
      if (/(^|\/)supabase\/functions\//.test(b.ruta)) continue
      const y = new RegExp(`\\.functions\\s*\\.\\s*invoke\\s*(?:<[^>]*>)?\\(\\s*['"\`]${n}['"\`/]|/functions/v1/${n}\\b`).exec(b.texto)
      if (y) { evPedido.set(cu, evidencia(b, y.index)); break }
    }
    const w = [...m.interacciones.values()].find((i) => i.a === 'servidor:supabase-functions' && i.protocolo === 'webhook' && (i.nota ?? '').endsWith(`→ ${n}`))
    if (w) webhooks.push({ ruta: `POST ${ruta}`, proveedor: w.de.replace(/^terceros:/, ''), verifica: null, idempotente: null, ev: evidencia(a, x.index), archivo: a.ruta })
  }

  // ---------- índice de clases (para seguir this.repo.metodo() y comandos CQRS)
  const clases = new Map<string, { a: Archivo; ini: number; fin: number }>()
  const implementan = new Map<string, string[]>()
  const manejadores = new Map<string, { a: Archivo; ini: number; fin: number }>()
  for (const a of ctx.codigo) {
    if (!/\.(m?[jt]sx?|py)$/.test(a.ruta)) continue
    for (const x of a.texto.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+(\w+)(?:<[^>{]*>)?(?:\s+extends\s+([\w.]+)(?:<[^>{]*>)?)?(?:\s+implements\s+([\w\s,.<>]+?))?\s*[{:(]/g)) {
      const ini = x.index! + x[0].search(/class/)
      const fin = a.ruta.endsWith('.py') ? finPy(a.texto, ini) : finBloque(a.texto, ini, 40000)
      if (!clases.has(x[1]!)) clases.set(x[1]!, { a, ini, fin })
      for (const padre of [x[2], ...(x[3] ?? '').split(',')].map((y) => y?.replace(/<.*$/, '').trim()).filter((y): y is string => !!y)) implementan.set(padre, [...(implementan.get(padre) ?? []), x[1]!])
      // @CommandHandler(X) / @QueryHandler(X) / @EventsHandler(X) justo antes de la clase
      const antes = a.texto.slice(Math.max(0, x.index! - 300), x.index! + 1)
      const dec = /@(?:CommandHandler|QueryHandler|EventsHandler|EventHandler)\(\s*([\w\s,]+)\)\s*$/.exec(antes.trimEnd())
      if (dec) for (const n of dec[1]!.split(',').map((y) => y.trim()).filter(Boolean)) if (!manejadores.has(n)) manejadores.set(n, { a, ini, fin })
    }
  }
  /** el cuerpo de un método dentro de una clase (o de su implementación si es abstracta) */
  const metodo = (clase: string, nombre: string, hondo = 0): { a: Archivo; ini: number; fin: number } | null => {
    const c = clases.get(clase)
    if (c) {
      const t = c.a.texto.slice(c.ini, c.fin)
      const r = new RegExp(`\\n\\s*(?:@\\w+(?:\\([^)]*\\))?\\s*)*(?:(?:public|private|protected|static|readonly|override|async)\\s+)*(?:def\\s+)?${nombre}\\s*(?:<[^>(]*>)?\\(`).exec(t)
      if (r && !/;\s*$/.test(t.slice(r.index, t.indexOf('\n', r.index + 1) + 1).replace(/\{[\s\S]*$/, ''))) {
        const ini = c.ini + r.index + 1
        const fin = c.a.ruta.endsWith('.py') ? finPy(c.a.texto, ini) : finBloque(c.a.texto, ini)
        if (fin - ini > nombre.length + 4) return { a: c.a, ini, fin }
      }
    }
    if (hondo < 2) for (const hija of implementan.get(clase) ?? []) { const x = metodo(hija, nombre, hondo + 1); if (x) return x }
    return null
  }
  /** tipo de una propiedad: «private readonly repo: Tipo», «repo = new Tipo(», «repo: Tipo | null» */
  const tipoDe = (a: Archivo, prop: string): string | null => {
    const r = new RegExp(`\\b${prop}\\s*[?!]?\\s*:\\s*([A-Z]\\w*)|\\b${prop}\\s*=\\s*(?:new\\s+([A-Z]\\w*)\\s*\\(|get([A-Z]\\w*)\\s*\\()`).exec(a.texto)
    if (r) return r[1] ?? r[2] ?? r[3] ?? null
    // obj = crearAlgo() → el tipo que devuelve: «const crearAlgo = (): Tipo =>» / «function crearAlgo(): Tipo»
    const f = new RegExp(`\\b${prop}\\s*=\\s*(?:await\\s+)?(\\w+)\\s*\\(`).exec(a.texto)?.[1]
    if (!f) return null
    const ret = new RegExp(`(?:function\\s+${f}\\s*(?:<[^>]*>)?\\([^)]*\\)|(?:const|let)\\s+${f}\\s*=\\s*(?:async\\s*)?\\([^)]*\\))\\s*:\\s*(?:Promise<)?([A-Z]\\w*)`).exec(a.texto)
    return ret?.[1] ?? null
  }

  // ---------- efectos de un pedazo de código (sin seguir llamadas)
  const efectosEn = (a: Archivo, ini: number, fin: number): Efecto[] => {
    const out: Efecto[] = []
    const t = a.texto.slice(ini, fin)
    const vistos = new Set<number>()
    const pon = (re: RegExp, f: (x: RegExpExecArray) => Omit<Efecto, 'ev' | 'pos' | 'p0' | 'archivo'> | null, max = 6) => {
      const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`)
      let x: RegExpExecArray | null
      let n = 0
      while ((x = r.exec(t)) && n < max) {
        if (x[0] === '') { r.lastIndex++; continue }
        const p = ini + x.index
        if (vistos.has(p)) continue
        if (enImport(a.texto, p) || /(?:\bfunction\s*\*?|\bdef|^\s*(?:(?:public|private|protected|static|async|override)\s+)+)\s*$/m.test(a.texto.slice(a.texto.lastIndexOf('\n', p - 1) + 1, p))) continue
        const e = f(x)
        if (!e) continue
        n++
        vistos.add(p)
        out.push({ ...e, ev: evidencia(a, p), pos: p, p0: p, archivo: a.ruta })
      }
    }
    // pagos, correo y demás SDK de terceros (antes que la base: «stripe.customers.create» no es un INSERT)
    for (const d of terceros) {
      const re = d.llamadas ?? LLAMADAS_EXTRA[d.id]!
      pon(re, (x) => accionTercero(d, x[0]))
      if (d.llamadas && LLAMADAS_EXTRA[d.id]) pon(LLAMADAS_EXTRA[d.id]!, (x) => accionTercero(d, x[0]))
    }
    // URL base en una constante: const API = 'https://api.mercadopago.com' … llamar(`${API}/checkout/preferences`)
    for (const d of TERCEROS.filter((y) => y.dominios && (m.hay(`terceros:${y.id}`) || m.hay(`obs:${y.id}`) || m.hay(`datos:${y.id}`)))) {
      const id = m.hay(`terceros:${d.id}`) ? `terceros:${d.id}` : m.hay(`datos:${d.id}`) ? `datos:${d.id}` : `obs:${d.id}`
      pon(new RegExp(`fetch\\(\\s*[\`'"]https?:\\/\\/(?:${d.dominios!.source})[^\`'"]*`), (x) => accionUrl(d, id, x[0].replace(/^fetch\(\s*[`'"]/, ''), x[0]))
      // con respaldo en línea: llamar(`${process.env.RESEND_API || 'https://api.resend.com'}/emails`)
      pon(new RegExp(`\\b\\w+\\(\\s*\`\\$\\{[^}\`]*?['"]https?:\\/\\/(?:${d.dominios!.source})[^'"]*['"]\\s*\\}([^\`]*)\``), (x) => accionUrl(d, id, x[1]!, lineaDesde(a.texto, ini + x.index)))
      for (const k of a.texto.matchAll(new RegExp(`(?:const|let|var)\\s+(\\w+)\\s*=\\s*[^\\n;]*?[\`'"]https?:\\/\\/(?:${d.dominios!.source})[^\`'"]*[\`'"]`, 'g'))) {
        pon(new RegExp(`\\b\\w+\\(\\s*\`\\$\\{${k[1]}\\}([^\`]*)\``), (x) => accionUrl(d, id, x[1]!, lineaDesde(a.texto, ini + x.index)))
      }
    }
    // APIs externas sin SDK (const base = 'https://api.realworld.show/api' … fetch(`${base}/${path}`))
    for (const c of apisFuera) {
      const host = c.id.slice('terceros:api-'.length)
      if (!c.evidencia.some((e) => e.archivo === a.ruta)) continue
      const d = { id: host, nombre: c.nombre, tipo: 'api' } as unknown as DefTercero
      const dom = escapar(host)
      pon(new RegExp(`fetch\\(\\s*[\`'"]https?:\\/\\/(?:[\\w-]+\\.)*${dom}[^\`'"]*`), (x) => accionUrl(d, c.id, x[0].replace(/^fetch\(\s*[`'"]/, ''), lineaDesde(a.texto, ini + x.index)))
      for (const k of a.texto.matchAll(new RegExp(`(?:const|let|var)\\s+(\\w+)\\s*=\\s*[^\\n;]*?[\`'"]https?:\\/\\/(?:[\\w-]+\\.)*${dom}[^\`'"]*[\`'"]`, 'g'))) {
        pon(new RegExp(`\\b\\w+\\(\\s*\`\\$\\{${k[1]}\\}([^\`]*)\``), (x) => accionUrl(d, c.id, x[1]!, lineaDesde(a.texto, ini + x.index)))
      }
    }
    // almacenamiento S3-compatible por fetch firmado (Tigris, R2, MinIO sin SDK): fetch(url, { method: 'PUT' }) · getSignedGetRequestInfo(
    for (const c of archivosFetch) {
      if (!c.evidencia.some((e) => e.archivo === a.ruta)) continue
      pon(/\bfetch\(\s*[\w.]+\s*,\s*\{\s*method\s*:\s*['"](PUT|DELETE|POST)['"]/, (x) => ({ a: c.id, accion: con(A(x[1] === 'DELETE' ? 'archivo_borra' : 'archivo_sube'), `fetch ${x[1]} (firmado)`), protocolo: 'https', escribe: true, clase: 'archivo' }), 2)
    }
    if (archivosFetch.length) pon(/\bgetSigned(Get|Put)\w*\(/, (x) => ({ a: archivosFetch[0]!.id, accion: con(A(x[1] === 'Put' ? 'archivo_sube' : 'archivo_enlace'), x[0].replace(/\($/, '')), protocolo: 'https', escribe: x[1] === 'Put', clase: 'archivo' }), 2)
    const sdkAws = /@aws-sdk\/|['"]aws-sdk['"]|\bboto3\b|aws-sdk-go|aws\/aws-sdk|Aws\\|aws_sdk/.test(a.texto)
    // SDK de Go v2: client.PutItem(ctx, &dynamodb.PutItemInput{ · sesv2.SendEmailInput{
    if (sdkAws && a.ruta.endsWith('.go')) pon(/&?\b(s3|sqs|sesv2|ses|dynamodb|sns|lambda|eventbridge)\.(\w+?)Input\s*\{/, (x) => { const svc = x[1] === 'sesv2' ? 'ses' : x[1]!; const id = awsDe(svc); return id ? accionAws(svc, id, x[2]!, a.texto.slice(ini + x.index, ini + x.index + 400)) : null })
    if (sdkAws && !a.ruta.endsWith('.go')) for (const [re, svc] of AWS_LLAMADAS) { const id = awsDe(svc); if (id) pon(re, (x) => accionAws(svc, id, x[0], a.texto.slice(ini + x.index, ini + x.index + 400))) }
    if (base) {
      // Supabase: .from('tabla').insert( / .select(
      pon(/\.from\(\s*['"`](\w+)['"`]\s*\)\s*\.\s*(select|insert|update|upsert|delete)\s*\(/, (x) => ({ ...accionDb(x[2]!, x[1]!, `from('${x[1]}').${x[2]}`), a: base, protocolo: protoBase }))
      // Drizzle: db.query.tabla.findFirst(
      pon(/\b(?:db|tx)\.query\.(\w+)\.(findFirst|findMany)\s*\(/, (x) => ({ ...accionDb(x[2]!, x[1]!, `db.query.${x[1]}.${x[2]}`), a: base, protocolo: protoBase }))
      // TypeORM: getRepository(Entidad).save( · repository.find(
      pon(/getRepository\(\s*(\w+)\s*\)\s*\.\s*(save|insert|update|delete|remove|upsert|find\w*|count)\s*\(/, (x) => ({ ...accionDb(x[2]!, x[1]!.replace(/Entity$/, ''), `getRepository(${x[1]}).${x[2]}`), a: base, protocolo: protoBase }))
      pon(/\b(repository|repo)\s*\.\s*(save|insert|update|delete|remove|upsert|find\w*|count)\s*\(/, (x) => {
        const ent = new RegExp(`\\b${x[1]}\\s*=\\s*[\\w.]*getRepository\\(\\s*(\\w+)`).exec(a.texto)?.[1]
        if (!ent) return null
        return { ...accionDb(x[2]!, ent?.replace(/Entity$/, '') ?? null, `${x[1]}.${x[2]}`), a: base, protocolo: protoBase }
      })
      const ruido = /^(Math|JSON|Object|Array|Promise|String|Number|Date|Response|NextResponse|URL|Error|Set|Map|console|res|req|c|ctx|app|router|document|window|params|searchParams|headers|cookies|formData|url|form|request|Router|redirect|z|this|super|Buffer|logger|log|cache|kv|redis|queue|stripe|resend|Stripe)$/
      // GORM (Go): db.Save(x) · db.Create(x) · db.Model(&x).Updates(…) · db.Where(…).First(&x)
      if (a.ruta.endsWith('.go')) {
        pon(/\b(db|tx|DB|\w*[dD]b)\s*\.\s*(?:(?:Model|Where|Preload|Table|Joins|Unscoped|Omit|Select)\([^()\n]*(?:\([^()\n]*\)[^()\n]*)*\)\s*\.\s*)*(Create|Save|Updates?|UpdateColumns?|Delete|Association)\(/, (x) => ({ ...accionDb(x[2]!, tablaGo(a.texto, ini + x.index), `${x[1]}.${x[2]}`), a: base, protocolo: protoBase }))
        pon(/\b(db|tx|DB|\w*[dD]b)\s*\.\s*(?:(?:Model|Where|Preload|Table|Joins|Order|Limit|Offset|Select)\([^()\n]*(?:\([^()\n]*\)[^()\n]*)*\)\s*\.\s*)*(First|Find|Take|Last|Count|Scan)\(/, (x) => ({ ...accionDb(x[2] === 'Count' ? 'count' : 'find', tablaGo(a.texto, ini + x.index), `${x[1]}.${x[2]}`), a: base, protocolo: protoBase }))
      }
      // Eloquent (Laravel): Song::query() · User::create( · Setting::get( — solo modelos de app/Models
      if (a.ruta.endsWith('.php')) pon(/\b([A-Z]\w+)::(query|where\w*|find\w*|first\w*|create|updateOrCreate|firstOrCreate|insert|upsert|all|get|destroy|count)\(/, (x) => (modeloPhp(x[1]!) ? { ...accionDb(x[2]!, x[1]!, `${x[1]}::${x[2]}`), a: base, protocolo: protoBase } : null))
      // Mongoose: const post = new Post({…}) … post.save()
      pon(/\b([a-z]\w*)\s*\.\s*save\s*\(\s*\)/, (x) => {
        const ent = new RegExp(`\\b${x[1]}\\s*=\\s*new\\s+([A-Z]\\w*)\\s*\\(`).exec(a.texto)?.[1]
        return ent && !/^(Date|Map|Set|URL|Error|Promise|Queue|Worker)$/.test(ent) ? { ...accionDb('save', ent, `${x[1]}.save`), a: base, protocolo: protoBase } : null
      })
      pon(RE_DB_ESCRIBE, (x) => (ruido.test(x[1] ?? '') || /^[A-Z][A-Z0-9_]+$/.test(x[1] ?? '') || /Queue|queue|cola/.test(x[1] ?? '') ? null : { ...accionDb(x[0], tablaSql(a.texto, ini + x.index, x[0]), x[0]), a: base, protocolo: protoBase }))
      pon(RE_DB_LEE, (x) => (ruido.test(x[1] ?? '') || /^[A-Z][A-Z0-9_]+$/.test(x[1] ?? '') ? null : { ...accionDb(x[0], tablaSql(a.texto, ini + x.index, x[0]), x[0]), a: base, protocolo: protoBase }))
    }
    // colas: BullMQ/Celery/Sidekiq/Inngest… y la cola de la plantilla de Puzel (encolar('tipo', …))
    const cola = colaDe('bull')
    if (cola) {
      // variables definidas como cola de BullMQ/Bull aunque no se llamen «…Queue»: const correos = new Queue('correos')
      if (colasConNombre.length) pon(new RegExp(`\\b(${colasConNombre.join('|')})\\s*\\.\\s*(add|addBulk)\\s*\\(\\s*(['"\`][\\w:.-]+['"\`])?`), (x) => ({ a: cola, accion: con(A(/repeat\s*:/.test(t.slice(x.index, x.index + 400)) ? 'agenda' : 'encola'), `${x[1]}.${x[2]}`), protocolo: 'cola', escribe: true, clase: 'encola', colaVar: x[1]!, ...(x[3] ? { cola: x[3].slice(1, -1) } : {}) }))
      pon(/\b(\w*[qQ]ueue\w*|cola\w*|\w+_task|\w+Job)\s*\.\s*(add|addBulk|dispatch|send|publish|delay|apply_async|perform_async|perform_later|enqueue)\s*\(\s*(['"`][\w:.-]+['"`])?/, (x) => ({ a: cola, accion: con(A(/repeat\s*:|cron/.test(t.slice(x.index, x.index + 400)) ? 'agenda' : 'encola'), `${x[1]}.${x[2]}`), protocolo: 'cola', escribe: true, clase: 'encola', colaVar: x[1]!, ...(x[3] ? { cola: x[3].slice(1, -1) } : {}) }))
      pon(/\b(\w+)\s*\.\s*(delay|apply_async|perform_async|perform_later|enqueue|encolar)\s*\(/, (x) => (/^(Queue|queue)$/.test(x[1]!) ? null : { a: cola, accion: con(A('encola'), `${x[1]}.${x[2]}`), protocolo: 'cola', escribe: true, clase: 'encola' }))
      pon(/(?<![.\w])encolar\(\s*['"`]([\w:.-]+)['"`]/, (x) => ({ a: cola, accion: con(A('encola'), `encolar('${x[1]}')`), protocolo: 'cola', escribe: true, clase: 'encola', cola: x[1]! }))
      pon(/\binngest\w*\.send\(|\btasks\.trigger\(|\bqstash\w*\.publishJSON\(/, (x) => ({ a: cola, accion: con(A('encola'), x[0].replace(/\($/, '')), protocolo: 'cola', escribe: true, clase: 'encola' }))
    }
    // Redis: listas como cola (rpush/lpop) y caché (get/set)
    if (redis) {
      pon(/\b(redis|r|conn|client|\w*[rR]edis\w*)\s*\.\s*(rpush|lpush|RPUSH|LPUSH|ListRightPush\w*|ListLeftPush\w*)\s*\(\s*['"]([\w:.-]+)['"]/, (x) => ({ a: redis, accion: con(A('encola'), `${x[2]!.replace(/^List(Right|Left)Push\w*$/, (_, l: string) => (l === 'Right' ? 'RPUSH' : 'LPUSH')).toUpperCase()} ${x[3]}`), protocolo: 'redis', escribe: true, clase: 'encola', cola: x[3]! }))
      pon(/\b(redis|r|conn|client|\w*[rR]edis\w*)\s*\.\s*(blpop|brpop|lpop|rpop|BLPOP|LPOP|ListLeftPop\w*|ListRightPop\w*)\s*\(\s*\[?\s*['"]([\w:.-]+)['"]/, (x) => ({ a: redis, accion: con(A('toma'), `${/Left|l/i.test(x[2]!.replace(/^b/i, '')[0]!) ? 'LPOP' : 'RPOP'} ${x[3]}`), protocolo: 'redis', escribe: true, clase: 'toma', cola: x[3]! }))
      pon(/\b(redis|cache|kv|client|\w*[cC]ache\w*|\w*[rR]edis\w*(?:\(\s*\))?)\s*\.\s*(get|set|setex|incr|expire|hget|hset|del|zadd|getJson|setJson|publish)\s*\(/i, (x) => ({ a: redis, accion: con(A(/^publish$/i.test(x[2]!) ? 'publica' : /get/i.test(x[2]!) ? 'cache_lee' : /del/i.test(x[2]!) ? 'cache_borra' : 'cache_guarda'), `${x[1]}.${x[2]}`), protocolo: 'redis', escribe: !/get/i.test(x[2]!), clase: /publish/i.test(x[2]!) ? 'publica' : 'cache' }))
    }
    if (m.hay('datos:supabase-storage')) pon(/\.storage\s*\.\s*from\([^)]*\)\s*\.\s*(upload|download|remove|getPublicUrl|createSignedUrl)\(/, (x) => ({ a: 'datos:supabase-storage', accion: con(A(x[1] === 'upload' ? 'archivo_sube' : x[1] === 'remove' ? 'archivo_borra' : x[1] === 'download' ? 'archivo_baja' : 'archivo_enlace'), `storage.${x[1]}`), protocolo: 'https', escribe: /upload|remove/.test(x[1]!), clase: 'archivo' }))
    if (m.hay('datos:disco')) pon(/\bmulter\(|createWriteStream\(|writeFile(Sync)?\(|->store(?:As)?\(|\$\w+->file->move\(|->file\(\s*['"]\w+['"]\s*\)->move\(|Storage::(?:disk\([^)]*\)->)?put\w*\(|File::(?:put|move|copy)\(/, (x) => ({ a: 'datos:disco', accion: con(A('disco'), x[0].replace(/\($/, '')), protocolo: 'archivo', escribe: true, clase: 'archivo' }))
    if (m.hay('servidor:auth')) pon(/\b(auth|getServerSession|getSession|currentUser|requireUser|requireAuth|verifyToken|jwt\.verify|signIn|signOut|signup|signUp|login|logout|validarSesion|sesion\w*)\s*\(/, (x) => ({ a: 'servidor:auth', accion: con(A(accionAuth(x[1]!)), x[1]!), protocolo: 'interno', escribe: /signIn|signup|signUp|login/i.test(x[1]!), clase: 'auth' }))
    // entrar con Google/GitHub…: defineOAuthGitHubEventHandler, passport.authenticate('google'), Socialite::driver('google')
    if (oauthIds.length) {
      for (const [re, fijo] of [...RE_OAUTH, [/\bpassport\s*\.\s*authenticate\(\s*['"](\w+)['"]/, null] as [RegExp, string | null]]) {
        pon(re, (x) => {
          const p = fijo ?? normOAuth(x[1] ?? '')
          const id = p ? `terceros:oauth-${p}` : null
          return id && m.hay(id) ? { a: id, accion: con(A('auth_entra'), `OAuth ${x[0].replace(/\($/, '').trim().slice(0, 50)}`), protocolo: 'https', escribe: true, clase: 'auth' } : null
        }, 2)
      }
    }
    if (m.hay('aws:cognito')) pon(/\b(\w*[vV]erifier)\s*\.\s*verify\s*\(|\b(InitiateAuth|AdminInitiateAuth|SignUp|GetUser)Command\b/, (x) => ({ a: 'aws:cognito', accion: con(A(x[2] ? accionAuth(x[2]) : 'auth_sesion'), x[1] ? `${x[1]}.verify` : `Cognito ${x[2]}`), protocolo: 'https', escribe: !!x[2] && /SignUp|Initiate/.test(x[2]), clase: 'auth' }))
    for (const id of authExt) pon(/\.auth\.(?:admin\.)?(\w+)\(|\b(signInWith\w+|createUserWith\w+|currentUser\(\))/, (x) => ({ a: id, accion: con(A(accionAuth(x[1] ?? x[2]!)), x[0].replace(/\($/, '').replace(/^\./, '')), protocolo: 'https', escribe: /sign(In|Up)|create|update/i.test(x[0]), clase: 'auth' }))
    if (correo) pon(/\b(enviarCorreo|sendEmail|sendMail|send_mail|mandarCorreo|sendVerificationRequest|sendWelcomeEmail|send_email)\s*\(/, (x) => ({ a: correo, accion: con(A('correo'), x[1]!), protocolo: correo.startsWith('terceros:smtp') ? 'smtp' : 'sdk', escribe: true, clase: 'correo', generico: true }), 2)
    if (ia) pon(/\b(generateText|streamText|generateObject|streamObject|embed|embedMany|chat\.completions\.create|messages\.create|invoke)\s*\(/, (x) => ({ a: ia, accion: con(A('ia'), x[1]!), protocolo: 'sdk', escribe: false, clase: 'ia' }), 2)
    return out
  }

  // ---------- efectos de un handler, siguiendo llamadas (4 niveles), en el orden en que ocurren
  const efectos = (a: Archivo, ini: number, fin: number, hondo = 0, vistos = new Set<string>()): Efecto[] => {
    const propios = efectosEn(a, ini, fin)
    if (hondo >= 4) return propios.sort((x, y) => x.pos - y.pos)
    const t = a.texto.slice(ini, fin)
    const limpio = t.replace(/(['"`])(?:\\.|(?!\1)[^\\\n])*\1/g, (q) => '"'.padEnd(q.length - 1, ' ') + '"')
    // destino de cada llamada: [posición en este pedazo, archivo, ini, fin]
    const destinos: { p: number; k: string; d: { a: Archivo; ini: number; fin: number } }[] = []
    const ya = new Set<string>()
    const agrega = (p: number, k: string, d: { a: Archivo; ini: number; fin: number } | null) => {
      if (!d || ya.has(k) || vistos.has(k)) return
      if (d.a === a && d.ini >= ini && d.ini < fin) return
      ya.add(k)
      destinos.push({ p, k, d })
    }
    // 1) funciones: f( importadas o del mismo archivo; también f pasada como argumento: NextAuth(authOptions), router.post('/x', handler)
    for (const x of limpio.matchAll(/\b([a-zA-Z_]\w{2,})\s*(\()?/g)) {
      const f = x[1]!
      const llamada = !!x[2]
      if (!llamada && !/[(,]\s*$/.test(limpio.slice(Math.max(0, x.index! - 30), x.index!))) continue
      // getServerSession(authOptions) no recorre toda la configuración de NextAuth; NextAuth(authOptions) sí
      if (!llamada && /\b(getServerSession|getSession|auth|getCurrentUser|requireUser|requireAuth|unstable_getServerSession|getToken|withAuth|middleware)\s*\(\s*$/.test(limpio.slice(Math.max(0, x.index! - 40), x.index!))) continue
      if (!llamada && !/^\s*[,)]/.test(limpio.slice(x.index! + f.length, x.index! + f.length + 3))) continue
      if (IGNORAR_LLAMADA.test(f) || /^[A-Z][A-Z_]+$/.test(f)) continue
      if (limpio[x.index! - 1] === '.') continue
      const d = funcionDe(a, f)
      if (!llamada && d && d.a !== a && /^\s*['"]use server['"]/m.test(d.a.texto)) continue
      agrega(x.index!, `${a.ruta}#${f}`, d)
    }
    // PHP: el controlador de una ruta de Laravel (UploadSongController::class, [X::class, 'store'])
    if (a.ruta.endsWith('.php')) for (const x of t.matchAll(/\b([A-Z]\w*)::class(?:\s*,\s*['"](\w+)['"])?/g)) agrega(x.index!, `php:${x[1]}#${x[2] ?? ''}`, clasePhp(a, x[1]!, x[2]))
    // 2) comandos y consultas CQRS: new XCommand(…) → @CommandHandler(XCommand) execute()
    for (const x of limpio.matchAll(/\bnew\s+(\w+(?:Command|Query|Event))\s*\(/g)) {
      const h = manejadores.get(x[1]!)
      if (!h) continue
      const mt = metodo(nombreClase(h), 'execute') ?? metodo(nombreClase(h), 'handle')
      agrega(x.index!, `cqrs:${x[1]}`, mt)
    }
    // 3) métodos: this.repo.guardar( · obj.metodo( · obj.metodo (como handler de una ruta)
    for (const x of limpio.matchAll(/\b(?:this\s*\.\s*)?(\w+)\s*\.\s*(\w+)\s*(\(|(?=\s*[,)]))/g)) {
      const [, obj, mt] = x as unknown as [string, string, string]
      if (/^(then|catch|finally|length|bind|call|apply|on|emit|status|json|send|next|use|log|info|warn|error|debug|map|filter|forEach|push|toString)$/.test(mt)) continue
      if (/^(console|JSON|Object|Math|Promise|Array|Date|res|req|c|ctx|logger|window|document|process|z|router|app|request|response)$/.test(obj)) continue
      if (a.ruta.endsWith('.go') && /^[A-Z]/.test(mt)) { agrega(x.index!, `go:${obj}.${mt}`, funcGo(a, obj, mt)); continue }
      if (a.ruta.endsWith('.py')) {
        // módulo importado: from app import crud → crud.create_user( · from . import views → views.home
        const imp = new RegExp(`from\\s+([\\w.]+)\\s+import\\s+(?:\\([^)]*\\b${obj}\\b|[^\\n(]*\\b${obj}\\b)|import\\s+([\\w.]+)\\s+as\\s+${obj}\\b`).exec(a.texto)
        const mod = imp ? (imp[1] ? moduloPy(a, `${imp[1]}${imp[1].endsWith('.') ? '' : '.'}${obj}`) ?? null : moduloPy(a, imp[2]!)) : null
        if (mod) {
          const d = new RegExp(`(?:^|\\n)(?:async\\s+)?def\\s+${mt}\\s*\\(`).exec(mod.texto)
          if (d) { const ini = d.index + (d[0].startsWith('\n') ? 1 : 0); agrega(x.index!, `py:${mod.ruta}#${mt}`, { a: mod, ini, fin: finPy(mod.texto, ini) }) }
          continue
        }
      }
      // import * as api from '$lib/api' → api.post( es la función post de ese módulo
      const ns = new RegExp(`import\\s+\\*\\s+as\\s+${obj}\\s+from\\s+['"]([^'"]+)['"]`).exec(a.texto)
      if (ns) {
        const r = resolver(ctx, a.ruta, ns[1]!)
        const b = r ? ctx.porRuta.get(r) : undefined
        if (b) agrega(x.index!, `ns:${b.ruta}#${mt}`, funcionDe(b, mt))
        continue
      }
      const tipo = /^[A-Z]/.test(obj) && clases.has(obj) ? obj : tipoDe(a, obj)
      if (!tipo) continue
      agrega(x.index!, `m:${tipo}#${mt}`, metodo(tipo, mt))
    }
    destinos.sort((x, y) => x.p - y.p)
    const out: Efecto[] = [...propios]
    for (const { p, k, d } of destinos.slice(0, 14)) {
      vistos.add(k)
      let es = cacheFuncion.get(k)
      if (!es) { es = efectos(d.a, d.ini, d.fin, hondo + 1, vistos); cacheFuncion.set(k, es) }
      // los efectos de una llamada van donde está la llamada
      const base = ini + p
      es.forEach((e, i) => out.push({ ...e, pos: base + i / 1000 }))
    }
    return out.sort((x, y) => x.pos - y.pos)
  }
  /** Go: pkg.Func( → la carpeta del import (módulo de go.mod) → «func Func(» */
  const modGo = /^module\s+(\S+)/m.exec(ctx.archivos.find((x) => x.ruta === 'go.mod')?.texto ?? '')?.[1]
  const funcGo = (a: Archivo, pkg: string, f: string): { a: Archivo; ini: number; fin: number } | null => {
    if (!modGo) return null
    const imp = new RegExp(`(?:^|\\n)\\s*(?:(\\w+)\\s+)?"${escapar(modGo)}/([^"]+)"`, 'g')
    for (const x of a.texto.matchAll(imp)) {
      const dir = x[2]!
      if ((x[1] ?? dir.split('/').pop()) !== pkg) continue
      for (const b of ctx.codigo) {
        if (!b.ruta.endsWith('.go') || !b.ruta.startsWith(`${dir}/`) || b.ruta.slice(dir.length + 1).includes('/')) continue
        const d = new RegExp(`\\bfunc\\s+(?:\\([^)]*\\)\\s*)?${f}\\s*[(\\[]`).exec(b.texto)
        if (d) return { a: b, ini: d.index, fin: finBloque(b.texto, d.index) }
      }
    }
    return null
  }
  const nombreClase = (h: { a: Archivo; ini: number }) => /class\s+(\w+)/.exec(h.a.texto.slice(h.ini, h.ini + 200))?.[1] ?? ''
  /** Laravel: ¿es un modelo de Eloquent? (app/Models/X.php o app/X.php que extiende Model) */
  const modeloPhp = (x: string) => ctx.porRuta.has(`app/Models/${x}.php`) || /extends\s+(?:Model|Authenticatable)\b/.test(ctx.porRuta.get(`app/${x}.php`)?.texto ?? '')
  /** PHP: el archivo de una clase usada desde a (use App\Http\…\X; → app/Http/…/X.php, PSR-4) y el cuerpo de su método */
  function clasePhp(a: Archivo, clase: string, met: string | undefined): { a: Archivo; ini: number; fin: number } | null {
    const uso = new RegExp(`^\\s*use\\s+([\\w\\\\]+\\\\${clase})\\s*;`, 'm').exec(a.texto)?.[1]
    const ns = /^\s*namespace\s+([\w\\]+)\s*;/m.exec(a.texto)?.[1]
    const fq = uso ?? (ns ? `${ns}\\${clase}` : null)
    const b = fq ? ctx.porRuta.get(`${fq.replace(/^App\\/, 'app\\').replace(/\\/g, '/')}.php`) : undefined
    if (!b) return null
    for (const n of met ? [met] : ['__invoke', 'handle']) {
      const d = new RegExp(`function\\s+${n}\\s*\\(`).exec(b.texto)
      if (d) return { a: b, ini: d.index, fin: finBloque(b.texto, d.index) }
    }
    return null
  }
  /** Python: el archivo de un módulo importado (from app import crud → …/app/crud.py; from . import views → ./views.py) */
  function moduloPy(a: Archivo, mod: string): Archivo | null {
    const dir = a.ruta.includes('/') ? a.ruta.slice(0, a.ruta.lastIndexOf('/') + 1) : ''
    const rel = mod.startsWith('.') ? `${dir}${'../'.repeat(Math.max(0, /^\.+/.exec(mod)![0].length - 1))}${mod.replace(/^\.+/, '').replace(/\./g, '/')}` : mod.replace(/\./g, '/')
    const norm = posix.normalize(rel).replace(/^\.\//, '')
    const cands = ctx.codigo.filter((b) => b.ruta.endsWith('.py') && (b.ruta === `${norm}.py` || b.ruta === `${norm}/__init__.py` || (!mod.startsWith('.') && (b.ruta.endsWith(`/${norm}.py`) || b.ruta.endsWith(`/${norm}/__init__.py`)))))
    // el más cercano al archivo que importa
    const comun = (x: string) => { let i = 0; while (i < x.length && x[i] === a.ruta[i]) i++; return i }
    return cands.sort((x, y) => comun(y.ruta) - comun(x.ruta))[0] ?? null
  }
  /** dónde está definida la función f vista desde el archivo a (import o local) */
  function funcionDe(a: Archivo, f: string): { a: Archivo; ini: number; fin: number } | null {
    const imp = new RegExp(`import\\s+(?:type\\s+)?(?:\\w+\\s*,\\s*)?(?:\\{[^}]*\\b${f}\\b[^}]*\\}|${f}|\\*\\s+as\\s+\\w+)\\s+from\\s+['"]([^'"]+)['"]|from\\s+([\\w.]+)\\s+import\\s+(?:\\([^)]*\\b${f}\\b|[^\\n(]*\\b${f}\\b)`).exec(a.texto)
    let destino: Archivo | undefined
    if (imp) {
      const spec = imp[1] ?? (imp[2] ? `./${imp[2].replace(/^\.+/, (p) => (p.length > 1 ? '../'.repeat(p.length - 1) : '')).replace(/\./g, '/')}` : '')
      const r = spec ? resolver(ctx, a.ruta, spec) : null
      destino = r ? ctx.porRuta.get(r) : imp[2] && !imp[2].startsWith('.') ? moduloPy(a, imp[2]) ?? undefined : undefined
    } else if (a.ruta.endsWith('.go') && !new RegExp(`\\bfunc\\s+(?:\\([^)]*\\)\\s*)?${f}\\s*[(\\[]`).test(a.texto)) {
      // Go: la función puede estar en otro archivo del mismo paquete (misma carpeta)
      const dir = a.ruta.includes('/') ? a.ruta.slice(0, a.ruta.lastIndexOf('/') + 1) : ''
      destino = ctx.codigo.find((b) => b !== a && b.ruta.endsWith('.go') && b.ruta.startsWith(dir) && !b.ruta.slice(dir.length).includes('/') && !b.ruta.endsWith('_test.go') && new RegExp(`\\bfunc\\s+(?:\\([^)]*\\)\\s*)?${f}\\s*[(\\[]`).test(b.texto))
    } else if (new RegExp(`(?:function\\s*\\*?\\s*${f}\\b|(?:const|let)\\s+${f}\\s*(?::[^=\\n]+)?=|def\\s+${f}\\b|\\bfunc\\s+(?:\\([^)]*\\)\\s*)?${f}\\s*[(\\[])`).test(a.texto)) destino = a
    if (!destino) return null
    const def = new RegExp(`(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?(?:function\\s*\\*?\\s*${f}\\b|(?:const|let)\\s+${f}\\s*(?::[^=\\n]+)?=|def\\s+${f}\\s*\\(|\\bfunc\\s+(?:\\([^)]*\\)\\s*)?${f}\\s*[(\\[]|\\n\\s*(?:async\\s+)?${f}\\s*\\([^)]*\\)\\s*\\{)`).exec(destino.texto)
    if (def) {
      // «const x = …» solo si es una función (o, importada, un envoltorio o un objeto de configuración)
      const rhs = /^(?:const|let)\s/.test(def[0].replace(/^(?:export\s+)?(?:default\s+)?/, '')) ? destino.texto.slice(def.index + def[0].length, def.index + def[0].length + 80).trimStart() : null
      if (rhs !== null && !/^(?:async\b|\(|function\b|\w+\s*=>)/.test(rhs) && (destino === a || !/^(?:[\w.]+\s*(?:<[^>]*>)?\(|\{)/.test(rhs))) return null
      return { a: destino, ini: def.index, fin: destino.ruta.endsWith('.py') ? finPy(destino.texto, def.index) : finBloque(destino.texto, def.index) }
    }
    // export default sin nombre en el archivo importado
    const dflt = /export\s+default\s+(?:async\s+)?(?:function\b|\()/.exec(destino.texto)
    if (dflt && imp && new RegExp(`import\\s+${f}\\s+from`).test(a.texto)) return { a: destino, ini: dflt.index, fin: finBloque(destino.texto, dflt.index) }
    return null
  }

  /** limpia repetidos (mismo destino y misma frase) y deja los más útiles */
  const unicos = (es: Efecto[], max: number) => {
    const v = new Set<string>()
    const xs = es.filter((e) => { const k = `${e.a}|${e.accion}`; if (v.has(k)) return false; v.add(k); return true }).filter((e) => !e.generico || !es.some((y) => !y.generico && ((y.a === e.a && y.clase === e.clase) || (y.pos !== e.pos && Math.floor(y.pos) === Math.floor(e.pos)))))
    if (xs.length <= max) return xs
    // primero lo que no es lectura de la base ni revisión de sesión; sin perder el orden
    const peso = (e: Efecto) => (e.clase === 'pago-crea' || e.clase === 'encola' || e.clase === 'publica' ? 5 : e.clase === 'db' && !e.escribe ? 1 : e.clase === 'auth' && !e.escribe ? 2 : e.clase === 'cache' ? 1 : 3)
    const elegidos = new Set([...xs].map((e, i) => ({ e, i })).sort((x, y) => peso(y.e) - peso(x.e) || x.i - y.i).slice(0, max).map((x) => x.e))
    return xs.filter((e) => elegidos.has(e))
  }

  // ---------- quién consume una cola (worker) y qué hace
  const compDe = (ruta: string, pref: string[]): string | null => {
    for (const id of pref) if (m.get(id)?.evidencia.some((e) => e.archivo === ruta)) return id
    const dueño = comps.find((c) => c.capa === 'servidor' && c.evidencia.some((e) => e.archivo === ruta))
    if (dueño && !pref.length) return dueño.id
    for (const id of pref) if (m.hay(id)) return id
    if (dueño) return dueño.id
    const raiz = ruta.includes('/') ? ruta.split('/')[0]! + '/' : null
    const vecino = raiz ? comps.find((c) => c.capa === 'servidor' && c.evidencia.some((e) => e.archivo.startsWith(raiz))) : undefined
    return vecino?.id ?? s.servidor
  }
  const WORKER = ['servidor:worker', 'servidor:cron']
  interface Consumo { de: string; disparo: PasoSin; es: Efecto[]; nombre: string }
  const consumidor = (e: Efecto): Consumo | null => {
    const todos = ctx.archivos
    if (e.clase !== 'encola') return null
    // lista de Redis: el que hace LPOP/BLPOP de la misma clave (en cualquier lenguaje: Python, Node, .NET, Go…)
    if (e.protocolo === 'redis' && e.cola) {
      const re = new RegExp(`(?:[bB]?[lLrR][pP][oO][pP]|List(?:Left|Right)Pop\\w*)\\s*\\(\\s*\\[?\\s*["']${escapar(e.cola)}["']`)
      for (const a of [...todos, ...otrosLenguajes(ctx.dir)]) {
        if (a.ruta === e.archivo) continue
        const x = re.exec(a.texto)
        if (!x) continue
        const de = compDe(a.ruta, ['servidor:worker'])
        if (!de) continue
        const es = efectosEn(a, x.index, Math.min(a.texto.length, x.index + 6000)).filter((y) => y.clase !== 'toma')
        return { de, nombre: e.cola, disparo: { de: e.a, a: de, accion: con(A('toma'), `LPOP ${e.cola}`), protocolo: 'redis', evidencia: evidencia(a, x.index) }, es }
      }
      return null
    }
    // la cola de la plantilla: alTrabajar('tipo', async (…) => {…})
    if (e.cola && ctx.deApp) {
      for (const a of ctx.codigo) {
        const x = new RegExp(`alTrabajar\\(\\s*['"\`]${escapar(e.cola)}['"\`]`).exec(a.texto)
        if (!x) continue
        const de = compDe(a.ruta, WORKER)
        if (!de) continue
        return { de, nombre: e.cola, disparo: { de: e.a, a: de, accion: con(A('toma'), `alTrabajar('${e.cola}')`), protocolo: 'cola', evidencia: evidencia(a, x.index) }, es: efectos(a, x.index, finBloque(a.texto, x.index)) }
      }
    }
    // BullMQ: la variable de la cola → new Queue('nombre') → new Worker('nombre', procesador) o Queue('nombre', procesador) propio
    if (e.colaVar) {
      const def = buscarDef(e.colaVar, e.archivo)
      if (!def) return null
      const arg = /(?:new\s+)?(?:Bull)?Queue(?:<[^>(]*>)?\(\s*([^,)]+)/.exec(def.a.texto.slice(def.ini, def.ini + 300))
      const clave = arg?.[1]?.trim()
      if (!clave) return null
      const nombre = clave.replace(/^['"`]|['"`]$/g, '')
      // procesador en la misma definición: Queue('nombre', async (job) => { … })
      const enLinea = /^\s*(?:new\s+)?\w*Queue(?:<[^>(]*>)?\(\s*[^,]+,\s*(?:async\s*)?(?:\(|function|\w+\s*=>)/.exec(def.a.texto.slice(def.ini, def.ini + 400).replace(/^[^=]*=\s*/, ''))
      if (enLinea) {
        const p0 = def.a.texto.indexOf(',', def.a.texto.indexOf('(', def.ini)) + 1
        const de = compDe(def.a.ruta, WORKER)
        if (de) return { de, nombre, disparo: { de: e.a, a: de, accion: con(A('toma'), `Worker ${nombre}`), protocolo: 'cola', evidencia: evidencia(def.a, def.ini) }, es: efectos(def.a, p0, finBloque(def.a.texto, p0)) }
      }
      const reW = new RegExp(`new\\s+Worker(?:<[^>(]*>)?\\(\\s*${escapar(clave)}\\s*,\\s*([\\w.]+|async|\\()`)
      for (const a of ctx.codigo) {
        const x = reW.exec(a.texto)
        if (!x) continue
        const de = compDe(a.ruta, WORKER)
        if (!de) continue
        let es: Efecto[] = []
        const proc = x[1]!
        if (/^(async|\()$/.test(proc)) es = efectos(a, x.index, finBloque(a.texto, x.index))
        else {
          const nom = proc.replace(/^this\./, '')
          const cls = [...clases.entries()].find(([, c]) => c.a === a && c.ini < x.index && c.fin > x.index)?.[0]
          const d = (cls ? metodo(cls, nom) : null) ?? funcionDe(a, nom)
          if (d) es = efectos(d.a, d.ini, d.fin)
        }
        return { de, nombre, disparo: { de: e.a, a: de, accion: con(A('toma'), `BullMQ Worker ${nombre}`), protocolo: 'cola', evidencia: evidencia(a, x.index) }, es }
      }
    }
    return null
  }
  /** definición de una variable vista desde un archivo (local o importada) */
  const buscarDef = (nombre: string, desde: string): { a: Archivo; ini: number } | null => {
    const a = ctx.porRuta.get(desde)
    if (!a) return null
    const re = new RegExp(`(?:const|let|var)\\s+${escapar(nombre)}\\s*(?::[^=\\n]+)?=`)
    const local = re.exec(a.texto)
    if (local) return { a, ini: local.index }
    const imp = new RegExp(`import\\s+(?:\\{[^}]*\\b${escapar(nombre)}\\b[^}]*\\}|${escapar(nombre)})\\s+from\\s+['"]([^'"]+)['"]`).exec(a.texto)
    const r = imp ? resolver(ctx, a.ruta, imp[1]!) : null
    const b = r ? ctx.porRuta.get(r) : undefined
    const x = b ? re.exec(b.texto) : null
    return b && x ? { a: b, ini: x.index } : null
  }
  /** bandeja de salida (outbox): quién lee la tabla y publica los eventos */
  const outbox = (e: Efecto): Consumo | null => {
    if (!(e.clase === 'db' && e.escribe && e.tabla && /outbox|bandeja_?salida/i.test(e.tabla))) return null
    const ent = e.tabla
    for (const a of ctx.codigo) {
      if (a.ruta === e.archivo || !new RegExp(`\\b${escapar(ent)}(Entity)?\\b`).test(a.texto)) continue
      const todo = efectosEn(a, 0, a.texto.length)
      const pub0 = todo.find((y) => y.clase === 'publica' || (y.clase === 'encola' && y.a !== base))
      if (!pub0) continue
      const fn = funcionQueContiene(a, pub0.p0)
      const es = fn ? todo.filter((y) => y.p0 >= fn.ini && y.p0 < fn.fin) : todo
      const pub = pub0
      const lee = es.find((y) => y.clase === 'db' && !y.escribe)
      const de = compDe(a.ruta, WORKER)
      if (!de) continue
      const horario = /@(Cron|Interval)\(([^)]*)\)\s*$/.exec(a.texto.slice(Math.max(0, (fn?.ini ?? 0) - 200), (fn?.ini ?? 0) + 1).trimEnd()) ?? /@(Cron|Interval)\(([^)]*)\)/.exec(a.texto)
      const disparo: PasoSin = { de, a: base!, accion: con(A('outbox_lee'), horario ? `@${horario[1]}(${horario[2]!.replace(/CronExpression\./, '')})` : 'outbox'), protocolo: protoBase, evidencia: (lee ?? pub).ev }
      return { de, nombre: ent, disparo, es: es.filter((y) => y !== lee && (y.clase === 'publica' || y.clase === 'encola' || (y.clase === 'db' && y.escribe))).slice(0, 3) }
    }
    return null
  }

  // ---------- pasos de un flujo a partir de sus efectos (con la continuación asíncrona)
  const pasosDe = (de: string, es: Efecto[], max: number): PasoSin[] => {
    const out: PasoSin[] = []
    for (const e of es) {
      if (out.length >= max) break
      out.push({ de, a: e.a, accion: e.accion, protocolo: e.protocolo, evidencia: e.ev })
      const sig = consumidor(e) ?? outbox(e)
      if (sig && out.length < max) {
        out.push(sig.disparo)
        for (const y of unicos(sig.es, Math.max(1, max - out.length))) if (out.length < max) out.push({ de: sig.de, a: y.a, accion: y.accion, protocolo: y.protocolo, evidencia: y.ev })
        break // el resto ya pasó en el worker
      }
    }
    return out
  }
  const asincrono = (es: Efecto[]) => es.some((e) => e.clase === 'encola' || (e.clase === 'db' && e.escribe && /outbox/i.test(e.tabla ?? '')))

  // ---------- candidatos por ruta
  const cand: { tipo: TipoFlujo; cuerpo: Cuerpo; es: Efecto[]; peso: number }[] = []
  const efectosRuta = new Map<Cuerpo, Efecto[]>()
  const esDe = (c: Cuerpo) => { let es = efectosRuta.get(c); if (!es) { es = efectos(c.a, c.ini, c.fin); efectosRuta.set(c, es) } return es }
  for (const c of cuerpos.slice(0, 400)) {
    const es = esDe(c)
    const t = (pred: (e: Efecto) => boolean) => es.some(pred)
    const comp = (id: string) => m.get(id)
    const escribe = c.ruta.metodo !== 'GET' && c.ruta.metodo !== 'PAGE'
    const tipos: TipoFlujo[] = []
    const esWebhook = webhooks.some((w) => w.archivo === c.a.ruta && w.ruta === `${c.ruta.metodo} ${c.ruta.ruta}`)
    if (esWebhook) tipos.push('webhook')
    else if (t((e) => e.clase === 'pago-crea')) tipos.push('pagar')
    else if (t((e) => pagos(e.a) && e.escribe && e.clase !== 'firma') && escribe) tipos.push('pagar')
    // POST /users que crea el usuario (no «accounts»: suelen ser cuentas de negocio, p. ej. bancarias)
    const creaUsuario = c.ruta.metodo === 'POST' && /^\/?(?:[\w-]+\/){0,3}(users?|usuarios?)\/?$/i.test(c.ruta.ruta) && /^(users?|usuarios?)$/i.test(c.ruta.recurso) && t((e) => e.clase === 'db' && e.escribe)
    if (!esWebhook && (creaUsuario || /(^|\/|:)(auth|login|signin|sign-in|signup|sign-up|register|registro|entrar|cuenta|cuentas|session|sesion|nextauth|\.\.\.nextauth|callback)(\/|$)/i.test(c.ruta.ruta) || (c.ruta.metodo === 'ACTION' && /sign_?(in|up)|log_?in|register|registro|entrar|crearCuenta/i.test(c.ruta.handler ?? '')) || t((e) => comp(e.a)?.tipo === 'auth' && e.escribe))) tipos.push('cuenta')
    if (t((e) => comp(e.a)?.tipo === 'ia')) tipos.push('ia')
    // servir un archivo guardado (GET /resources/images → URL firmada del bucket)
    const sirveArchivo = c.ruta.metodo === 'GET' && /image|imagen|file|archivo|avatar|foto|download|descarga/i.test(c.ruta.ruta) && t((e) => e.clase === 'archivo' && e.a !== 'datos:disco')
    if (sirveArchivo || escribe && c.ruta.metodo !== 'DELETE' && t((e) => e.clase === 'archivo' && e.escribe && !/remove|delete|destroy|unlink/i.test(e.accion) && (e.a !== 'datos:disco' || /multer|store|upload|move|put/i.test(e.accion)))) tipos.push('archivo')
    if (escribe && t((e) => (e.clase === 'db' && e.escribe) || e.clase === 'encola')) tipos.push('guardar')
    // la portada de una app que arma el HTML en el servidor (Django, Rails, Laravel: rutas ANY/GET a una vista)
    const portadaSsr = s.ssr && (c.ruta.metodo === 'ANY' || c.ruta.metodo === 'GET') && (c.ruta.ruta === '/' || c.ruta.recurso === 'inicio') && c.comp !== 'servidor:supabase-functions'
    if (c.ruta.metodo === 'PAGE' || (c.ruta.metodo === 'GET' && t((e) => e.clase === 'db')) || portadaSsr) tipos.push('pagina')
    const peso = Math.min(es.length, 8) + (c.ruta.recurso === 'inicio' || c.ruta.ruta === '/' ? 3 : 0) + (asincrono(es) ? 4 : 0) - (c.ruta.ruta.includes(':') && c.ruta.metodo === 'PAGE' ? 1 : 0)
    for (const tipo of tipos) cand.push({ tipo, cuerpo: c, es, peso })
  }
  const salida: Flujo[] = []
  const usado = new Set<string>()
  const cliente = m.hay('cliente:navegador') ? 'cliente:navegador' : m.hay('cliente:movil') ? 'cliente:movil' : null
  const llave = (c: Cuerpo) => `${c.a.ruta}:${c.ruta.linea}`
  const pedido = (c: Cuerpo, tipo?: TipoFlujo): PasoSin[] => {
    // la portada de Django/Rails/Laravel (ruta ANY) se pide como página
    const r = tipo === 'pagina' && c.ruta.metodo === 'ANY' ? { ...c.ruta, metodo: 'PAGE' } : c.ruta
    const evR = evPedido.get(c) ?? evidencia(c.a, c.ini)
    const out: PasoSin[] = []
    if (!cliente) return out
    const tecnico = r.metodo === 'PAGE' ? `GET ${r.ruta}` : r.metodo === 'ACTION' ? `server action ${r.handler}` : `${r.metodo} ${r.ruta}`
    const frase = A(r.metodo === 'PAGE' ? 'pide_pagina' : r.metodo === 'ACTION' ? 'envia_form' : r.metodo === 'GET' ? 'pide_datos' : 'envia_datos')
    if (m.hay('borde:middleware') && c.comp === 'servidor:web') out.push({ de: cliente, a: 'borde:middleware', accion: con(A('pasa_borde'), tecnico), protocolo: 'https', evidencia: m.get('borde:middleware')!.evidencia[0]! })
    out.push({ de: out.length ? 'borde:middleware' : cliente, a: c.comp, accion: con(frase, r.metodo === 'PAGE' ? `${tecnico} · SSR` : tecnico), protocolo: r.metodo === 'ACTION' ? 'rsc' : r.ruta.startsWith('/trpc/') ? 'trpc' : r.ruta.startsWith('/graphql') ? 'graphql' : 'https', evidencia: evR })
    return out
  }
  const empuja = (f: Omit<Flujo, 'id' | 'pasos'> & { idBase: string; pasos: PasoSin[] }) => {
    const { idBase, pasos, ...resto } = f
    salida.push({ id: `${idBase}:${salida.length}`, ...resto, pasos: pasos.slice(0, 10).map((p, i) => ({ n: i + 1, ...p })) })
  }
  /** vuelve del proveedor de pagos a la app: success_url / back_urls → la ruta que confirma el pago */
  const retorno = (es: Efecto[], de: string): PasoSin[] => {
    const crea = es.find((e) => e.clase === 'pago-crea')
    const a = crea ? ctx.porRuta.get(crea.archivo) : undefined
    if (!crea || !a) return []
    const zona = a.texto.slice(crea.p0, crea.p0 + 1500)
    const x = /(success_url|return_url|returnUrl|successUrl)\s*:\s*[^,\n]*?(\/[\w-]+(?:\/[\w\-[\]]+)*)/.exec(zona)
    if (!x) return []
    const cu = cuerpos.find((c) => c.ruta.ruta === x[2] && c.ruta.metodo === 'GET' && !usado.has(llave(c)))
    if (!cu) return []
    usado.add(llave(cu))
    const out: PasoSin[] = [{ de: crea.a, a: cu.comp, accion: con(A('vuelve'), `GET ${x[2]}?session_id`), protocolo: 'https', evidencia: evidencia(a, crea.p0 + x.index) }]
    for (const e of unicos(esDe(cu), 4)) out.push({ de: cu.comp ?? de, a: e.a, accion: e.accion, protocolo: e.protocolo, evidencia: e.ev })
    return out
  }
  const deRuta = (tipo: TipoFlujo, nombre0: string) => {
    let nombre = nombre0
    const TEMA: Partial<Record<TipoFlujo, [RegExp, RegExp?]>> = { pagar: [/checkout|pay|pag[oa]r?|subscri|suscri|cobr|billing|compra|buy|plan/i, /sign|log_?in|auth|regist/i], cuenta: [/sign_?up|register|registro|crear/i], archivo: [/upload|sub(e|ir)|avatar|archivo|file|foto|imagen|image/i] }
    // guardar: crear (POST, server action) antes que borrar
    // cuenta: el envío (POST, server action) antes que la página del formulario
    const verbo = (c: Cuerpo) => (tipo === 'cuenta' ? (c.ruta.metodo === 'PAGE' || c.ruta.metodo === 'GET' ? -3 : 0) : tipo !== 'guardar' ? 0 : c.ruta.metodo === 'DELETE' ? -4 : c.ruta.metodo === 'POST' || c.ruta.metodo === 'ACTION' ? (c.ruta.ruta.includes(':') ? 2 : 3) : 0)
    const tema = (x: { cuerpo: Cuerpo; peso: number }) => { const t = TEMA[tipo]; const n = `${x.cuerpo.ruta.ruta} ${x.cuerpo.ruta.handler ?? ''}`; return x.peso + verbo(x.cuerpo) + (t?.[0].test(n) ? 6 : 0) - (t?.[1]?.test(n) ? 6 : 0) }
    const xs = cand.filter((x) => x.tipo === tipo && !usado.has(llave(x.cuerpo))).sort((a, b) => tema(b) - tema(a) || llave(a.cuerpo).localeCompare(llave(b.cuerpo)))
    const x = xs.find((y) => y.es.length > 0) ?? (tipo === 'pagina' ? xs[0] : undefined)
    if (!x) return false
    usado.add(llave(x.cuerpo))
    const r = x.cuerpo.ruta
    const evR: Evidencia = evidencia(x.cuerpo.a, x.cuerpo.ini)
    let pasos: PasoSin[] = []
    const w = tipo === 'webhook' ? webhooks.find((y) => y.archivo === x.cuerpo.a.ruta && y.ruta === `${r.metodo} ${r.ruta}`) : undefined
    if (w && w.proveedor && m.hay(`terceros:${w.proveedor}`)) pasos.push({ de: `terceros:${w.proveedor}`, a: x.cuerpo.comp, accion: con(A(pagos(`terceros:${w.proveedor}`) ? 'aviso_pago' : 'aviso'), `${r.metodo} ${r.ruta}`), protocolo: 'webhook', evidencia: evR })
    else pasos.push(...pedido(x.cuerpo, tipo))
    let es = x.es
    if (w?.verifica) {
      pasos.push({ de: x.cuerpo.comp, a: x.cuerpo.comp, accion: con(tr('arquitectura.motor.flujo.verifica_firma'), w.verifica.extracto.match(/constructEvent\w*|verify\w*|createHmac|timingSafeEqual|hmac\.\w+|svix/i)?.[0] ?? 'HMAC'), protocolo: 'interno', evidencia: w.verifica })
      es = es.filter((e) => e.clase !== 'firma')
    }
    const vuelta = tipo === 'pagar' ? retorno(es, x.cuerpo.comp) : []
    pasos.push(...pasosDe(x.cuerpo.comp, unicos(es, asincrono(es) ? 4 : vuelta.length ? 3 : 6), 10 - pasos.length - vuelta.length))
    pasos = [...pasos, ...vuelta]
    if (pasos.length < (cliente || w ? 2 : 1) && tipo !== 'pagina') return false
    const conf = x.es.length >= 2 ? 'alta' : 'media'
    // un aviso que no es de pagos (correo entrante de Postmark, GitHub…): «Llega un evento de X»
    if (w?.proveedor && m.hay(`terceros:${w.proveedor}`) && !pagos(`terceros:${w.proveedor}`)) nombre = tr('arquitectura.flujo.nombre.evento', { servicio: m.get(`terceros:${w.proveedor}`)!.nombre })
    // las dos puertas de la cuenta se llaman por lo que hacen, si la ruta lo dice
    if (tipo === 'cuenta') {
      const que = `${r.ruta} ${r.handler ?? ''}`
      if (/sign-?_?up|regist(er|r[ao])|crear|create|join\b|onboard/i.test(que) || (r.metodo === 'POST' && /\/users\/?$/i.test(r.ruta))) nombre = tr('arquitectura.motor.flujo.cuenta_crear')
      else if (/sign-?_?in|log-?_?in|entrar|iniciar|session|sesion/i.test(que)) nombre = tr('arquitectura.motor.flujo.cuenta_entrar')
    }
    empuja({ idBase: `${tipo}:${r.recurso}`, tipo, nombre: nombre.replace('{recurso}', r.recurso), disparador: w ? `webhook ${w.proveedor ?? ''} ${r.metodo} ${r.ruta}`.replace(/\s+/g, ' ').trim() : r.metodo === 'ACTION' ? `server action ${r.handler}` : `${r.metodo === 'PAGE' || (r.metodo === 'ANY' && tipo === 'pagina') ? 'GET' : r.metodo} ${r.ruta}`, pasos, confianza: conf })
    return true
  }

  // ---------- pagar sin ruta a la vista: desde la llamada al proveedor, hacia atrás hasta quien la dispara
  const haciaAtras = (tipo: 'pagar' | 'archivo', pred: (e: Efecto) => boolean) => {
    for (const a of ctx.codigo) {
      const es = efectosEn(a, 0, a.texto.length).filter(pred)
      if (!es.length) continue
      const sitio = es[0]!
      const fn = funcionQueContiene(a, sitio.pos)
      if (!fn) continue
      const quien = disparadorDe(a, fn.nombre, 0, tipo === 'pagar' ? /checkout|pay|pag[oa]r?|subscri|suscri|cobr|billing|compra|buy|plan/i : /upload|sub(e|ir)|avatar|archivo|file|foto|imagen|image/i)
      if (!quien) continue
      const es2 = efectos(quien.a, quien.ini, quien.fin)
      if (!es2.some(pred)) continue
      const comp = quien.cuerpo?.comp ?? s.servidor
      if (!comp) continue
      const pasos: PasoSin[] = quien.cuerpo ? pedido(quien.cuerpo) : cliente ? [{ de: cliente, a: comp, accion: con(A(quien.accion ? 'envia_form' : 'envia_datos'), quien.disparador), protocolo: quien.accion ? 'rsc' : 'https', evidencia: quien.ev ?? evidencia(quien.a, quien.ini) }] : []
      if (quien.cuerpo) usado.add(llave(quien.cuerpo))
      const vuelta = tipo === 'pagar' ? retorno(es2, comp) : []
      pasos.push(...pasosDe(comp, unicos(es2, vuelta.length ? 3 : 5), 10 - pasos.length - vuelta.length), ...vuelta)
      empuja({ idBase: `${tipo}:${fn.nombre}`, tipo, nombre: tr(tipo === 'pagar' ? 'arquitectura.motor.flujo.pagar' : 'arquitectura.motor.flujo.archivo'), disparador: quien.disparador, pasos, confianza: 'media' })
      return true
    }
    return false
  }
  /** quién llama a la función f del archivo a: una ruta, una server action o un router.post('/x', …, f) */
  type Quien = { a: Archivo; ini: number; fin: number; disparador: string; cuerpo?: Cuerpo; accion?: boolean; ev?: Evidencia }
  /** quién dispara la función f: se prefiere el que se llama como lo que hace (checkout, pagar, subir…) */
  const disparadorDe = (a: Archivo, f: string, hondo: number, tema: RegExp): Quien | null => {
    const out: Quien[] = []
    juntar(a, f, hondo, out)
    const visto = new Set<string>()
    const xs = out.filter((q) => { const k = q.disparador; if (visto.has(k)) return false; visto.add(k); return true })
    return xs.find((q) => tema.test(q.disparador)) ?? xs[0] ?? null
  }
  const juntar = (a: Archivo, f: string, hondo: number, out: Quien[]): void => {
    if (hondo > 2 || out.length >= 12) return
    for (const b of ctx.codigo) {
      const usa = b === a ? new RegExp(`\\b${f}\\s*\\(`, 'g') : new RegExp(`\\b${f}\\b`, 'g')
      if (b !== a && !new RegExp(`import[^;]*\\b${f}\\b[^;]*from|from\\s+[\\w.]+\\s+import[^\\n]*\\b${f}\\b`).test(b.texto)) continue
      for (const x of b.texto.matchAll(usa)) {
        if (/import|export/.test(b.texto.slice(b.texto.lastIndexOf('\n', x.index!) + 1, x.index!))) continue
        const cu = cuerpos.find((c) => c.a === b && c.ini <= x.index! && c.fin > x.index!)
        if (cu) { out.push({ a: b, ini: cu.ini, fin: cu.fin, disparador: cu.ruta.metodo === 'ACTION' ? `server action ${cu.ruta.handler}` : `${cu.ruta.metodo === 'PAGE' ? 'GET' : cu.ruta.metodo} ${cu.ruta.ruta}`, cuerpo: cu }); continue }
        // router.post('/perfil', …, f)
        const linea = b.texto.slice(Math.max(0, x.index! - 600), x.index! + f.length + 2)
        const rt = /\.(get|post|put|patch|delete)\(\s*['"`]([^'"`]*)['"`][^;]*$/i.exec(linea)
        if (rt && /[,(]\s*$/.test(b.texto.slice(Math.max(0, x.index! - 30), x.index!))) {
          const prefijo = /new\s+\w*Router\(\s*(\w+|['"`][^'"`]*['"`])/.exec(b.texto)?.[1]
          const pre = !prefijo ? '' : /^['"`]/.test(prefijo) ? prefijo.slice(1, -1) : (new RegExp(`${prefijo}\\s*=\\s*['"\`]([^'"\`]*)['"\`]`).exec(b.texto)?.[1] ?? '')
          const d = funcionDe(b, f) ?? { a: b, ini: x.index!, fin: x.index! + 1 }
          out.push({ ...d, ini: d.ini, ev: evidencia(b, x.index! - linea.length + (rt.index ?? 0) + f.length + 2), disparador: `${rt[1]!.toUpperCase()} ${`${pre}${rt[2]}`.replace(/\/+$/, '') || '/'}`, a: d.a })
          continue
        }
        const fn = funcionQueContiene(b, x.index!)
        if (!fn) continue
        // server action: archivo con 'use server' y la función exportada
        if (/^\s*['"]use server['"]/m.test(b.texto) && new RegExp(`export\\s+(?:async\\s+)?(?:const|function)\\s+${fn.nombre}\\b`).test(b.texto)) { out.push({ a: b, ini: fn.ini, fin: fn.fin, disparador: `server action ${fn.nombre}`, accion: true }); continue }
        juntar(b, fn.nombre, hondo + 1, out)
      }
    }
  }

  // ---------- orden: lo que más importa en una entrevista primero
  if (!deRuta('pagar', tr('arquitectura.motor.flujo.pagar'))) haciaAtras('pagar', (e) => e.clase === 'pago-crea')
  deRuta('webhook', tr('arquitectura.motor.flujo.webhook'))
  // registrarse y entrar suelen ser rutas distintas: hasta dos puertas de la cuenta
  if (deRuta('cuenta', tr('arquitectura.motor.flujo.cuenta'))) deRuta('cuenta', tr('arquitectura.motor.flujo.cuenta'))
  // subir un archivo es más específico que «guardar»: elige su ruta primero
  if (!deRuta('archivo', tr('arquitectura.motor.flujo.archivo'))) haciaAtras('archivo', (e) => e.clase === 'archivo' && e.escribe && e.a.startsWith('aws:'))
  deRuta('guardar', tr('arquitectura.motor.flujo.guardar'))
  // SPA sin servidor propio (Supabase/Firebase directo): el navegador sube el archivo al almacenamiento
  if (!s.servidor && cliente && !salida.some((f) => f.tipo === 'archivo')) {
    for (const a of ctx.codigo) {
      if (/(^|\/)(supabase\/functions|functions|server|servidor|api)\//.test(a.ruta) || /\.(test|spec)\.|(^|\/)(fakerest|mocks?|__tests__)\//.test(a.ruta)) continue
      const sube = efectosEn(a, 0, a.texto.length).find((e) => e.clase === 'archivo' && e.escribe && !/remove|delete|destroy/i.test(e.accion))
      if (!sube) continue
      const fn = funcionQueContiene(a, sube.p0)
      const es = fn ? efectos(a, fn.ini, fn.fin) : [sube]
      empuja({ idBase: 'archivo:directo', tipo: 'archivo', nombre: tr('arquitectura.motor.flujo.archivo'), disparador: tr('motor-arquitectura.disparador.navegador'), pasos: pasosDe(cliente, unicos(es.length ? es : [sube], 4), 6), confianza: 'media' })
      break
    }
  }
  deRuta('ia', tr('arquitectura.motor.flujo.ia'))
  deRuta('pagina', tr('arquitectura.motor.flujo.pagina'))
  if (salida.filter((f) => f.tipo === 'guardar').length < 2 && salida.length < 5) deRuta('guardar', tr('arquitectura.motor.flujo.guardar'))


  // ---------- plantilla de Puzel: cobros por conectar(PAGO_URL) y avisos por recibirCon()
  if (ctx.deApp) plantilla()
  function plantilla() {
    for (const a of ctx.codigo) {
      const cx = /conectar\(\s*process\.env\.(\w+)!?\s*,/.exec(a.texto)
      if (cx && !salida.some((f) => f.tipo === 'pagar')) {
        const es = efectos(a, cx.index, finBloque(a.texto, cx.index))
        const crea = es.filter((e) => e.clase === 'pago-crea')
        if (crea.length) {
          const comp = compDe(a.ruta, s.servidor ? [s.servidor] : []) ?? s.servidor
          const ruta = /que\s*===\s*['"](\w+)['"]/.exec(a.texto.slice(cx.index, cx.index + 600))?.[1] ?? 'cobros'
          const pasos: PasoSin[] = comp ? [...crea.slice(0, 2).map((e) => ({ de: comp, a: e.a, accion: e.accion, protocolo: e.protocolo, evidencia: e.ev }))] : []
          // conciliación: cada N s revisa los pagos pendientes
          const cada = /cada\(\s*(\d+)\s*,\s*['"`]([\w-]+)['"`]/.exec(a.texto)
          if (cada) {
            const de = compDe(a.ruta, WORKER)
            const es2 = efectos(a, cada.index, finBloque(a.texto, cada.index)).filter((e) => pagos(e.a))
            if (de) pasos.push({ de, a: es2[0]?.a ?? crea[0]!.a, accion: con(A('revisa_pagos', { s: cada[1]! }), `cada(${cada[1]}, '${cada[2]}')`), protocolo: 'https', evidencia: evidencia(a, cada.index) })
          }
          if (pasos.length) empuja({ idBase: 'pagar:cobros', tipo: 'pagar', nombre: tr('arquitectura.motor.flujo.pagar'), disparador: `${tr('motor-arquitectura.disparador.conectar')} ${cx[1]} /${ruta}`, pasos, confianza: 'alta' })
        }
      }
      const rc = /recibirCon\(\s*(\w+)\s*\)/.exec(a.texto)
      if (rc && !salida.some((f) => f.tipo === 'webhook')) {
        const d = funcionDe(a, rc[1]!)
        const prov = TERCEROS.find((y) => y.dominios && m.hay(`terceros:${y.id}`) && y.tipo === 'pagos' && y.dominios.test(a.texto))
        const comp = s.servidor
        if (d && prov && comp) {
          const ruta = /notification_url\s*:\s*`[^`]*?(\/api\/[\w/-]+)/.exec(a.texto)?.[1] ?? ''
          const pasos: PasoSin[] = [{ de: `terceros:${prov.id}`, a: comp, accion: con(A('aviso_pago'), `POST ${ruta}`.trim()), protocolo: 'webhook', evidencia: evidencia(d.a, d.ini) }]
          const firma = /firma\w*\(|x-signature|createHmac|timingSafeEqual/.exec(d.a.texto.slice(d.ini, d.fin))
          if (firma) pasos.push({ de: comp, a: comp, accion: con(tr('arquitectura.motor.flujo.verifica_firma'), 'x-signature · HMAC'), protocolo: 'interno', evidencia: evidencia(d.a, d.ini + firma.index) })
          pasos.push(...pasosDe(comp, unicos(efectos(d.a, d.ini, d.fin), 3), 10 - pasos.length))
          empuja({ idBase: `webhook:${prov.id}`, tipo: 'webhook', nombre: tr('arquitectura.motor.flujo.webhook'), disparador: `webhook ${prov.id} POST ${ruta}`.trim(), pasos, confianza: 'alta' })
        }
      }
    }
  }

  // ---------- funciones Lambda (Go/Node/Python): quién las invoca según el IaC (permiso de SES, API Gateway, S3…)
  if (comps.some((c) => c.id.startsWith('aws:lambda'))) lambdas()
  function lambdas() {
    const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '')
    const tfs = ctx.archivos.filter((b) => /\.tf$/.test(b.ruta))
    const permisos: { principal: string; recurso: string; ev: Evidencia }[] = []
    for (const b of tfs) for (const x of b.texto.matchAll(/resource\s+"aws_lambda_permission"\s+"\w+"\s*\{([\s\S]*?)\n\}/g)) {
      const pr = /principal\s*=\s*"([\w.-]+)\.amazonaws\.com"/.exec(x[1]!)
      const fnm = /function_name\s*=\s*aws_lambda_function\.(\w+)/.exec(x[1]!)
      if (pr && fnm) permisos.push({ principal: pr[1]!, recurso: fnm[1]!, ev: evidencia(b, x.index! + x[0].indexOf('principal')) })
    }
    const handlers: { a: Archivo; ini: number; fin: number; dir: string }[] = []
    for (const a of ctx.codigo) {
      const x = /\blambda\.Start\(\s*(\w+)/.exec(a.texto)
      if (x) { const d = funcionDe(a, x[1]!); if (d) handlers.push({ ...d, dir: a.ruta.replace(/\/[^/]+$/, '') }) }
    }
    if (!handlers.length) return
    const hechos = new Set<string>()
    const intentos: { tipo: TipoFlujo; pasos: PasoSin[]; peso: number; nombre: string; disparador: string }[] = []
    for (const h of handlers) {
      const seg = norm(h.dir.split('/').pop() ?? '')
      // el recurso de Terraform que corresponde a esta carpeta (email_receive ↔ functions/emailReceive), si no el de for_each
      const p = permisos.find((x) => norm(x.recurso) === seg) ?? permisos.find((x) => !handlers.some((y) => norm(y.dir.split('/').pop() ?? '') === norm(x.recurso)) && x.principal === 'apigateway')
      const lam = p && m.hay(`aws:lambda:${p.recurso.replace(/_/g, '-')}`) ? `aws:lambda:${p.recurso.replace(/_/g, '-')}` : comps.find((c) => c.id.startsWith('aws:lambda:') && norm(c.id.slice(11)) === seg)?.id ?? (m.hay('aws:lambda') ? 'aws:lambda' : null)
      if (!lam) continue
      const es = unicos(efectos(h.a, h.ini, h.fin), 6)
      if (!es.length) continue
      const pasos: PasoSin[] = []
      let tipo: TipoFlujo = es.some((e) => e.escribe) ? 'guardar' : 'pagina'
      const quien = p?.principal === 'ses' ? awsDe('ses') : p?.principal === 's3' ? awsDe('s3') : p?.principal === 'sns' ? awsDe('sns') : p?.principal === 'apigateway' ? comps.find((c) => c.id.startsWith('aws:apigateway'))?.id : undefined
      if (quien && p && p.principal !== 'apigateway') { tipo = 'webhook'; pasos.push({ de: quien, a: lam, accion: con(A('invoca'), `${p.principal}.amazonaws.com → Lambda`), protocolo: 'webhook', evidencia: p.ev }) }
      else if (quien && p) {
        if (cliente) pasos.push({ de: cliente, a: quien, accion: con(A(tipo === 'guardar' ? 'envia_datos' : 'pide_datos'), `HTTP API · ${h.dir}`), protocolo: 'https', evidencia: m.get(quien)!.evidencia[0] ?? p.ev })
        pasos.push({ de: quien, a: lam, accion: con(A('invoca'), 'API Gateway → Lambda'), protocolo: 'https', evidencia: p.ev })
      }
      pasos.push(...pasosDe(lam, es, 10 - pasos.length))
      const peso = es.length + (/send|create|save|receive|upload|pag|cobr/i.test(h.dir) ? 3 : 0) + (tipo === 'webhook' ? 5 : 0)
      intentos.push({ tipo, pasos, peso, nombre: tipo === 'webhook' ? tr('arquitectura.flujo.nombre.evento', { servicio: p!.principal.toUpperCase() }) : tipo === 'guardar' ? tr('arquitectura.motor.flujo.guardar', { recurso: h.dir.split('/').slice(-2).join('/') }) : tr('arquitectura.motor.flujo.pagina'), disparador: p ? `${p.principal} → ${h.dir}` : h.dir })
    }
    intentos.sort((x, y) => y.peso - x.peso || x.disparador.localeCompare(y.disparador))
    for (const x of intentos) {
      if (hechos.has(x.tipo) || salida.some((f) => f.tipo === x.tipo)) continue
      hechos.add(x.tipo)
      empuja({ idBase: `${x.tipo}:lambda`, tipo: x.tipo, nombre: x.nombre.replace('{recurso}', ''), disparador: x.disparador, pasos: x.pasos, confianza: 'media' })
    }
  }

  // ---------- tareas en segundo plano: workers de colas, consumidores de SQS, cron
  const tareas: Flujo[] = []
  const conTarea = new Set<string>()
  const yaConsumido = (ruta: string) => salida.some((f) => f.pasos.some((p) => p.evidencia.archivo === ruta && (p.protocolo === 'cola' || /redis/.test(p.protocolo))))
  // trabajos repetidos de BullMQ: cola.add('x', …, { repeat: { pattern } })
  for (const a of ctx.codigo) {
    for (const x of a.texto.matchAll(/\b(\w*[qQ]ueue\w*)\s*\.\s*add\s*\([\s\S]{0,300}?repeat\s*:\s*\{[\s\S]{0,120}?(?:pattern|cron|every)\s*:\s*([^,}\n]+)/g)) {
      const de = compDe(a.ruta, s.servidor ? [s.servidor] : [])
      const cola = colaDe('bull')
      if (!de || !cola) continue
      const e: Efecto = { a: cola, accion: con(A('agenda'), `${x[1]}.add · repeat ${x[2]!.trim()}`), protocolo: 'cola', escribe: true, clase: 'encola', colaVar: x[1]!, pos: x.index!, p0: x.index!, ev: evidencia(a, x.index!), archivo: a.ruta }
      const c = consumidor(e)
      if (!c) continue
      const pasos: PasoSin[] = [{ de, a: cola, accion: e.accion, protocolo: 'cola', evidencia: e.ev }, c.disparo, ...unicos(c.es, 5).map((y) => ({ de: c.de, a: y.a, accion: y.accion, protocolo: y.protocolo, evidencia: y.ev }))]
      tareas.push({ id: `tarea:repetida:${c.nombre}`, tipo: 'tarea', nombre: tr('arquitectura.flujo.nombre.repetida', { nombre: c.nombre }), disparador: `cron ${x[2]!.trim()}`, pasos: pasos.slice(0, 10).map((p, i) => ({ n: i + 1, ...p })), confianza: 'media' })
      conTarea.add(c.de)
    }
  }
  // consumidores de SQS (ReceiveMessage) y los manejadores a los que despachan (métodos con @MessageHandler,
  // @EventPattern, @OnEvent, @HandleIntegrationEvent…: el despacho es dinámico, así que se siguen los decorados)
  const sqs = awsDe('sqs')
  if (sqs) {
    const decorados: Efecto[][] = []
    const RE_DEC = /@(\w*(?:MessageHandler|EventPattern|MessagePattern|OnEvent|SqsMessageHandler|Handle\w*Event|Subscribe\w*|Consume\w*))\(/g
    for (const b of ctx.codigo) {
      if (!/\.(m?[jt]s)$/.test(b.ruta)) continue
      for (const y of b.texto.matchAll(RE_DEC)) {
        if (enImport(b.texto, y.index!) || /export\s+(const|function)\s*$/.test(b.texto.slice(Math.max(0, y.index! - 40), y.index!))) continue
        const ini = b.texto.indexOf('\n', y.index!) + 1
        const es = efectos(b, ini, finBloque(b.texto, ini))
        if (es.length) decorados.push(es)
        if (decorados.length >= 6) break
      }
    }
    let mejor: { pasos: PasoSin[]; de: string; ruta: string; horario: RegExpExecArray | null } | null = null
    for (const a of ctx.codigo) {
      const x = [...a.texto.matchAll(/ReceiveMessageCommand\b|\.receive_message\(|Consumer\.create\(/g)].find((y) => !enImport(a.texto, y.index!))
      if (!x) continue
      const de = compDe(a.ruta, WORKER)
      if (!de) continue
      const horario = /@(Interval|Cron)\(([^)]*)\)/.exec(a.texto)
      const pasos: PasoSin[] = [{ de, a: sqs, accion: con(A('cola_recibe'), `SQS ReceiveMessage${horario ? ` · @${horario[1]}(${horario[2]!.replace(/CronExpression\./, '')})` : ''}`), protocolo: 'cola', evidencia: evidencia(a, x.index!) }]
      const fx = funcionQueContiene(a, x.index!)
      const propios = efectos(a, x.index!, fx ? fx.fin : Math.min(a.texto.length, x.index! + 3000)).filter((e) => e.a !== sqs)
      const es = [...propios, ...decorados.flat()].filter((e) => e.a !== sqs)
      pasos.push(...unicos(es, 6).map((e) => ({ de, a: e.a, accion: e.accion, protocolo: e.protocolo, evidencia: e.ev })))
      if (pasos.length >= 2 && (!mejor || pasos.length > mejor.pasos.length)) mejor = { pasos, de, ruta: a.ruta, horario }
    }
    if (mejor) {
      const { pasos, de, horario } = mejor
      tareas.push({ id: `tarea:sqs:${mejor.ruta}`, tipo: 'tarea', nombre: tr('arquitectura.flujo.nombre.consumir', { servicio: 'SQS' }), disparador: `${tr('motor-arquitectura.cola_sola')} SQS${horario ? ` · @${horario[1]}(${horario[2]})` : ''}`, pasos: pasos.slice(0, 10).map((p, i) => ({ n: i + 1, ...p })), confianza: 'media' })
      conTarea.add(de)
    }
  }
  // Workers de BullMQ que nadie siguió todavía (la cola la llena algo que no es una ruta)
  for (const a of ctx.codigo) {
    if (yaConsumido(a.ruta)) continue
    const x = /new\s+Worker(?:<[^>(]*>)?\(\s*([^,]+),\s*([\w.]+|async|\()/.exec(a.texto)
    if (!x || !/bullmq/.test(a.texto)) continue
    if (tareas.some((f) => f.pasos.some((p) => p.evidencia.archivo === a.ruta))) continue
    const de = compDe(a.ruta, WORKER)
    const cola = colaDe('bull')
    if (!de || !cola) continue
    const c = consumidor({ a: cola, accion: '', protocolo: 'cola', escribe: true, clase: 'encola', colaVar: '__', pos: 0, p0: 0, ev: evidencia(a, x.index), archivo: a.ruta })
    const proc = x[2]!.replace(/^this\./, '')
    const cls = [...clases.entries()].find(([, k]) => k.a === a && k.ini < x.index && k.fin > x.index)?.[0]
    const d = c ? null : /^(async|\()$/.test(proc) ? { a, ini: x.index, fin: finBloque(a.texto, x.index) } : (cls ? metodo(cls, proc) : null) ?? funcionDe(a, proc)
    const es = c?.es ?? (d ? efectos(d.a, d.ini, d.fin) : [])
    const nombre = x[1]!.trim().replace(/^['"`]|['"`]$/g, '')
    const pasos: PasoSin[] = [{ de: cola, a: de, accion: con(A('toma'), `BullMQ Worker ${nombre}`), protocolo: 'cola', evidencia: evidencia(a, x.index) }, ...unicos(es, 6).map((e) => ({ de, a: e.a, accion: e.accion, protocolo: e.protocolo, evidencia: e.ev }))]
    if (pasos.length >= 2) { tareas.push({ id: `tarea:worker:${a.ruta}`, tipo: 'tarea', nombre: tr('arquitectura.flujo.nombre.trabajo', { nombre }), disparador: `${tr('motor-arquitectura.cola_sola')} ${nombre}`, pasos: pasos.slice(0, 10).map((p, i) => ({ n: i + 1, ...p })), confianza: 'media' }); conTarea.add(de) }
  }
  // cron de Cloudflare Workers: export default { async scheduled(event, env, ctx) { … } }
  for (const a of ctx.codigo) {
    const x = /\basync\s+scheduled\s*\(|\bscheduled\s*\(\s*(?:event|controller|_?\w*)\s*[:,)]|addEventListener\(\s*['"]scheduled['"]/.exec(a.texto)
    if (!x || !/ScheduledEvent|ScheduledController|scheduled/.test(a.texto)) continue
    const de = m.hay('servidor:cron') ? 'servidor:cron' : compDe(a.ruta, [])
    if (!de) continue
    const crons = ctx.archivos.map((b) => /(?:^|\n)\s*crons\s*=\s*\[([^\]]*)\]|cron\s*=\s*"([^"]+)"/.exec(b.texto)).find(Boolean)
    const cada = crons ? (crons[1] ?? crons[2] ?? '').replace(/["'\s]+/g, ' ').trim() : ''
    const es = efectos(a, x.index, finBloque(a.texto, x.index))
    const pasos: PasoSin[] = [{ de, a: de, accion: con(A('cron'), cada ? `cron ${cada}` : 'scheduled()'), protocolo: 'interno', evidencia: evidencia(a, x.index) }, ...unicos(es, 7).map((e) => ({ de, a: e.a, accion: e.accion, protocolo: e.protocolo, evidencia: e.ev }))]
    if (pasos.length >= 2) { tareas.push({ id: `tarea:scheduled:${a.ruta}`, tipo: 'tarea', nombre: tr('arquitectura.motor.flujo.tarea'), disparador: cada ? `cron ${cada}` : 'scheduled()', pasos: pasos.slice(0, 10).map((p, i) => ({ n: i + 1, ...p })), confianza: 'media' }); conTarea.add(de) }
    break
  }
  // lo genérico: el cron o el worker que el modelo ya conoce (si ningún flujo lo mostró ya)
  for (const f of salida) for (const p of f.pasos) if (p.protocolo === 'cola' && WORKER.includes(p.a)) conTarea.add(p.a)
  for (const id of ['servidor:cron', 'servidor:worker']) {
    const c = m.get(id)
    if (!c || conTarea.has(id)) continue
    const ev = c.evidencia.find((e) => e.linea > 0 && ctx.porRuta.has(e.archivo) && /\.(m?[jt]s|py|rb|php|go)$/.test(e.archivo))
    const pasos: PasoSin[] = []
    const ent = conCola ? m.interacciones.get(`${conCola}->${id}:cola`) : undefined
    if (id === 'servidor:worker' && conCola && ent) pasos.push({ de: conCola, a: id, accion: A('toma'), protocolo: 'cola', evidencia: ent.evidencia[0] ?? c.evidencia[0]! })
    else if (id === 'servidor:cron') pasos.push({ de: id, a: id, accion: con(A('cron'), c.detalle?.tareas?.[0]?.cada ? `cron ${c.detalle.tareas[0].cada}` : 'cron'), protocolo: 'interno', evidencia: c.evidencia[0]! })
    if (ev) {
      const a = ctx.porRuta.get(ev.archivo)!
      const ini = (() => { let p = 0; for (let i = 1; i < ev.linea; i++) p = a.texto.indexOf('\n', p) + 1; return p })()
      const es = efectos(a, ini, Math.min(a.texto.length, ini + 5000))
      // Laravel: Schedule::command('koel:scan') / new RunCommandJob('koel:scan') → el comando con ese $signature
      if (!es.length && a.ruta.endsWith('.php')) {
        const nombre = /['"]([\w-]+:[\w:-]+)['"]/.exec(a.texto.slice(ini, ini + 400))?.[1]
        const b = nombre ? ctx.codigo.find((y) => y.ruta.endsWith('.php') && new RegExp(`\\$signature\\s*=\\s*['"]${escapar(nombre)}[\\s'"{]`).test(y.texto)) : undefined
        const h = b ? /function\s+handle\s*\(/.exec(b.texto) : null
        if (b && h) es.push(...efectos(b, h.index, finBloque(b.texto, h.index)))
      }
      for (const e of unicos(es, 7)) pasos.push({ de: id, a: e.a, accion: e.accion, protocolo: e.protocolo, evidencia: e.ev })
    }
    // vercel cron llama a una ruta
    const llamada = s.servidor ? m.interacciones.get(`servidor:cron->${s.servidor}:https`) : undefined
    if (id === 'servidor:cron' && llamada && s.servidor) {
      const ruta = /GET\s+(\S+)/.exec(llamada.nota ?? '')?.[1]
      const cu = cuerpos.find((x) => x.ruta.ruta === ruta?.replace(/,$/, ''))
      pasos.push({ de: id, a: s.servidor, accion: con(A('pide_datos'), llamada.nota ?? 'GET'), protocolo: 'https', evidencia: llamada.evidencia[0]! })
      if (cu) for (const e of unicos(esDe(cu), 6)) pasos.push({ de: s.servidor, a: e.a, accion: e.accion, protocolo: e.protocolo, evidencia: e.ev })
    }
    if (pasos.length >= 2 && pasos.every((p) => p.evidencia)) tareas.push({ id: `tarea:${id}`, tipo: 'tarea', nombre: id === 'servidor:cron' ? tr('arquitectura.motor.flujo.tarea') : tr('arquitectura.motor.flujo.trabajo'), disparador: id === 'servidor:cron' ? `cron ${c.detalle?.tareas?.map((t) => t.cada).filter(Boolean).slice(0, 2).join(', ') ?? ''}`.trim() : `cola ${c.detalle?.tareas?.[0]?.nombre ?? ''}`.trim(), pasos: pasos.slice(0, 10).map((p, i) => ({ n: i + 1, ...p })), confianza: 'media' })
  }
  salida.push(...tareas.slice(0, 3))

  // tiempo real
  if (m.hay('servidor:ws') && cliente) {
    const ws = m.get('servidor:ws')!
    const ev = ws.evidencia[0]!
    const a = ctx.porRuta.get(ev.archivo)
    const sse = /SSE|event/i.test(ws.tecnologia ?? '')
    const pasos: PasoSin[] = [{ de: cliente, a: 'servidor:ws', accion: con(A('conecta_vivo'), ws.tecnologia ?? 'WebSocket'), protocolo: sse ? 'sse' : 'websocket', evidencia: ev }]
    if (a) {
      for (const e of unicos(efectos(a, 0, a.texto.length), 4)) pasos.push({ de: 'servidor:ws', a: e.a, accion: e.accion, protocolo: e.protocolo, evidencia: e.ev })
      const emite = /\b(?:io|socket|ws|server)\s*\.\s*(?:sockets\s*\.\s*)?emit\(\s*['"`]([\w:.-]+)/.exec(a.texto)
      if (emite) pasos.push({ de: 'servidor:ws', a: cliente, accion: con(A('empuja_vivo'), `emit('${emite[1]}')`), protocolo: sse ? 'sse' : 'websocket', evidencia: evidencia(a, emite.index) })
    }
    salida.push({ id: 'tiempo-real', tipo: 'tiempo-real', nombre: tr('arquitectura.motor.flujo.tiempo_real'), disparador: ws.tecnologia ?? 'WebSocket', pasos: pasos.map((p, i) => ({ n: i + 1, ...p })), confianza: pasos.length > 1 ? 'media' : 'baja' })
  }
  // app sin servidor (SPA + BaaS): el navegador habla directo con Supabase/Firebase
  if (!s.servidor && cliente) {
    const directos = [...m.interacciones.values()].filter((i) => i.de === cliente && i.evidencia[0])
    if (directos.length) salida.push({ id: 'pagina:directo', tipo: 'pagina', nombre: tr('arquitectura.motor.flujo.pagina'), disparador: tr('motor-arquitectura.disparador.navegador'), pasos: directos.slice(0, 6).map((i, n) => ({ n: n + 1, de: i.de, a: i.a, accion: con(A(i.acceso === 'lectura' ? 'pide_datos' : 'envia_datos'), i.nota ?? i.protocolo), protocolo: i.protocolo, evidencia: i.evidencia[0]! })), confianza: 'media' })
  }
  // tope: uno de cada tipo primero (en este orden), después los repetidos
  const ORDEN: TipoFlujo[] = ['pagina', 'cuenta', 'pagar', 'webhook', 'guardar', 'archivo', 'ia', 'tarea', 'tiempo-real', 'otro']
  const primeros = new Set<Flujo>()
  for (const tipo of ORDEN) { const f = salida.find((x) => x.tipo === tipo); if (f) primeros.add(f) }
  for (const f of salida) if (primeros.size < 8) primeros.add(f)
  return salida.filter((f) => primeros.has(f) && f.pasos.every((p) => p.evidencia)).sort((x, y) => ORDEN.indexOf(x.tipo) - ORDEN.indexOf(y.tipo))

  // ---------- acciones legibles
  function accionTercero(d: DefTercero, crudo: string): Omit<Efecto, 'ev' | 'pos' | 'p0' | 'archivo'> {
    const tecnico = crudo.replace(/\s+/g, '').replace(/\($/, '')
    const id = `terceros:${d.id}`
    const proto: Protocolo = d.protocolo ?? 'sdk'
    if (d.tipo === 'pagos') {
      const k = /webhooks\.constructEvent/.test(tecnico) ? 'firma' : /checkout\.sessions\.create/.test(tecnico) ? 'pago_sesion' : /paymentIntents\.create|Transaction\.create|WebpayPlus.*create/i.test(tecnico) ? 'pago_cobro' : /[pP]reference\.create/.test(tecnico) ? 'pago_preferencia' : /checkout\.sessions\.retrieve/.test(tecnico) ? 'pago_consulta_sesion' : /subscriptions\.(retrieve|list)/.test(tecnico) ? 'pago_suscripcion' : /subscriptions\.(update|cancel|del)/.test(tecnico) ? 'pago_cambia_suscripcion' : /customers\.create/.test(tecnico) ? 'pago_cliente' : /customers\./.test(tecnico) ? 'pago_busca_cliente' : /billingPortal/.test(tecnico) ? 'pago_portal' : /refunds?\./.test(tecnico) ? 'pago_reembolso' : /prices|products/.test(tecnico) ? 'pago_precios' : /invoices/.test(tecnico) ? 'pago_facturas' : /[pP]ayment\.(get|search)|commit|status/.test(tecnico) ? 'pago_consulta' : null
      if (k === 'firma') return { a: id, accion: con(tr('arquitectura.motor.flujo.verifica_firma'), tecnico), protocolo: 'interno', escribe: false, clase: 'firma' }
      const crea = k === 'pago_sesion' || k === 'pago_cobro' || k === 'pago_preferencia'
      return { a: id, accion: con(k ? A(k) : A('api', { servicio: d.nombre }), tecnico), protocolo: proto, escribe: !/retrieve|list|get|search|prices|products|invoices/.test(tecnico) || crea, clase: crea ? 'pago-crea' : 'pago' }
    }
    if (d.tipo === 'correo') return { a: id, accion: con(A('correo'), tecnico), protocolo: proto, escribe: true, clase: 'correo' }
    if (d.tipo === 'ia') return { a: id, accion: con(A('ia'), tecnico), protocolo: proto, escribe: false, clase: 'ia' }
    return { a: id, accion: con(A('api', { servicio: d.nombre }), tecnico), protocolo: proto, escribe: !!d.escribe, clase: 'api' }
  }
  function accionUrl(d: DefTercero, id: string, url: string, crudo: string): Omit<Efecto, 'ev' | 'pos' | 'p0' | 'archivo'> {
    const camino = url.replace(/^https?:\/\/[^/]+/, '').replace(/\$\{[^}]*\}/g, ':id').split('?')[0] || '/'
    const metodoPost = /method\s*:\s*['"]POST|cuerpo\s*:|body\s*:/.test(crudo)
    if (d.tipo === 'pagos') {
      const k = /checkout\/preferences|checkout\/sessions|payment_intents|transactions$/.test(camino) ? 'pago_preferencia' : /refunds/.test(camino) ? 'pago_reembolso' : /payments/.test(camino) ? 'pago_consulta' : null
      if (k === 'pago_preferencia') return { a: id, accion: con(A(/mercadopago/.test(d.id) ? 'pago_preferencia' : 'pago_sesion'), `POST ${camino}`), protocolo: 'https', escribe: true, clase: 'pago-crea' }
      return { a: id, accion: con(k ? A(k) : A('api', { servicio: d.nombre }), `${k === 'pago_reembolso' || metodoPost ? 'POST' : 'GET'} ${camino}`), protocolo: 'https', escribe: k === 'pago_reembolso', clase: 'pago' }
    }
    if (d.tipo === 'correo') return { a: id, accion: con(A('correo'), `POST ${camino}`), protocolo: 'https', escribe: true, clase: 'correo' }
    return { a: id, accion: con(A('api', { servicio: d.nombre }), `${metodoPost ? 'POST' : 'GET'} ${camino}`), protocolo: 'https', escribe: metodoPost, clase: 'api' }
  }
  function accionAws(svc: string, id: string, crudo: string, zona: string): Omit<Efecto, 'ev' | 'pos' | 'p0' | 'archivo'> {
    const cmd = crudo.replace(/\($/, '').replace(/^\./, '').replace(/Command$/, '').replace(/^sesv2\./, '')
    const SVC: Record<string, string> = { s3: 'S3', sqs: 'SQS', lambda: 'Lambda', dynamodb: 'DynamoDB', ses: 'SES', sns: 'SNS', eventbridge: 'EventBridge', bedrock: 'Bedrock' }
    const tecnico = `${SVC[svc] ?? svc} ${cmd}`
    if (svc === 's3') { const k = /Put|upload/i.test(cmd) ? 'archivo_sube' : /Delete/i.test(cmd) ? 'archivo_borra' : /Signed|presigned/i.test(cmd) ? 'archivo_enlace' : 'archivo_baja'; return { a: id, accion: con(A(k), tecnico), protocolo: 'sdk', escribe: k === 'archivo_sube' || k === 'archivo_borra', clase: 'archivo' } }
    if (svc === 'sqs' && /GetQueue|ListQueues/.test(cmd)) return { a: id, accion: con(A('cola_busca'), tecnico), protocolo: 'sdk', escribe: false, clase: 'api' }
    if (svc === 'sqs') { const recibe = /Receive|receive|Delete/.test(cmd); return { a: id, accion: con(A(recibe ? 'cola_recibe' : 'cola_manda'), tecnico), protocolo: 'cola', escribe: !recibe, clase: recibe ? 'toma' : 'publica' } }
    if (svc === 'sns' || svc === 'eventbridge') return { a: id, accion: con(A('publica'), tecnico), protocolo: 'cola', escribe: true, clase: 'publica' }
    if (svc === 'ses') return { a: id, accion: con(A('correo'), tecnico), protocolo: 'sdk', escribe: true, clase: 'correo' }
    if (svc === 'lambda') return { a: id, accion: con(A('funcion'), tecnico), protocolo: 'sdk', escribe: true, clase: 'funcion' }
    if (svc === 'bedrock') return { a: id, accion: con(A('ia'), tecnico), protocolo: 'sdk', escribe: false, clase: 'ia' }
    const tabla = /TableName\s*:\s*['"`]([\w.-]+)['"`]/.exec(zona)?.[1]
    return { ...accionDb(cmd, tabla && !/process|env|config/i.test(tabla) ? tabla : null, tecnico), a: id, protocolo: 'sdk' }
  }
}

/** frase de una operación en la base: «crea post (db.post.create)» */
function accionDb(crudo: string, tabla: string | null, tecnico: string): Omit<Efecto, 'ev' | 'pos' | 'p0' | 'archivo' | 'a' | 'protocolo'> {
  const c = crudo.replace(/\s+/g, ' ')
  const k = /upsert|update_or_create|get_or_create|ON CONFLICT|findOneAndUpdate/i.test(c) ? 'db_crea_o_actualiza' : /insert|create|\badd\b|bulk_create|PutItem|BatchWrite|TransactWrite|\bPut\b/i.test(c) ? 'db_crea' : /update|\bset\b|UpdateItem/i.test(c) ? 'db_actualiza' : /delete|destroy|remove|DeleteItem/i.test(c) ? 'db_borra' : /save|commit/i.test(c) ? 'db_guarda' : /count|aggregate/i.test(c) ? 'db_cuenta' : 'db_lee'
  const t = tabla ?? tablaOrm(c)
  const cosa = t ?? tr('arquitectura.flujo.cosa.registros')
  const tec = tecnico.replace(/\s+/g, ' ').replace(/\($/, '').trim()
  const sql = /\b(INSERT|UPDATE|DELETE|SELECT)\b/i.exec(tec)
  return { accion: con(tr(`arquitectura.flujo.accion.${k}`, { cosa }), sql ? `SQL ${sql[1]!.toUpperCase()}${t ? ` ${t}` : ''}` : tec.replace(/\s*\.\s*/g, '.')), escribe: k !== 'db_lee' && k !== 'db_cuenta', clase: 'db', ...(t ? { tabla: t } : {}) }
}
/** tabla de un ORM: db.post.create → post · this.accountRepository.save → account · User.findOne → User · db.insert(users) → users */
function tablaOrm(c: string): string | null {
  const par = /\.(?:insert|update|delete|from)\(\s*(\w+)\s*\)/.exec(c)
  if (par && !NO_TABLA.test(par[1]!)) return par[1]!
  const partes = c.replace(/\(.*$/, '').split('.').map((x) => x.trim()).filter(Boolean)
  if (partes.length >= 3) { const x = partes[partes.length - 2]!.replace(/(Repository|Repo|Model)$/, ''); if (x && !NO_TABLA.test(x)) return x }
  if (partes.length === 2) {
    const x = partes[0]!.replace(/(Repository|Repo|Model)$/, '')
    if (x && !NO_TABLA.test(x) && (/^[A-Z]/.test(partes[0]!) || /(Repository|Repo|Model)$/.test(partes[0]!))) return x
  }
  return null
}
/** tabla de una consulta SQL escrita a mano, mirando lo que sigue a la coincidencia */
function tablaSql(texto: string, pos: number, crudo: string): string | null {
  const tras = texto.slice(pos + crudo.length, pos + crudo.length + 250)
  // Drizzle: db.insert(users) · db.update(users) · db.select().from(users)
  if (/\.\s*(insert|update|delete)\s*\($/.test(crudo)) { const x = /^\s*(\w+)\s*\)/.exec(tras); return x && !NO_TABLA.test(x[1]!) ? x[1]! : null }
  if (/\.\s*select\s*\(\)?$|\.\s*(findMany|findFirst)\s*\($/.test(crudo) && !/^(prisma|db)\.\w+\./.test(crudo)) { const x = /^[^;]{0,200}?\.from\(\s*(\w+)\s*\)/.exec(tras); if (x && !NO_TABLA.test(x[1]!)) return x[1]! }
  if (!/INSERT|UPDATE|DELETE|SELECT|insert|update|delete|select/.test(crudo) || /\.\s*(insert|update|delete|select)\s*\(/.test(crudo)) return null
  const x = /(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM|\bFROM)\s+[`"'[]?(\w+)/i.exec(texto.slice(pos, pos + 400))
  return x && !/^(set|where|select|values)$/i.test(x[1]!) ? x[1]! : null
}
/** GORM: el modelo de la operación (db.Model(&ArticleModel{}) · db.Save(&articleModel) → la función de quien recibe) */
function tablaGo(texto: string, pos: number): string | null {
  const zona = texto.slice(pos, pos + 200)
  const x = /Model\(\s*&?(\w+?)(?:Model)?\s*\{/.exec(zona) ?? /\(\s*&(\w+?)(?:Model)?\s*\{/.exec(zona)
  return x ? x[1]!.replace(/Model$/, '') : null
}
function accionAuth(x: string): string {
  if (/signOut|logout|log_out/i.test(x)) return 'auth_sale'
  if (/signUp|signup|createUser|register/i.test(x)) return 'auth_crea'
  if (/signIn|login|log_in|verifyOtp|exchangeCode/i.test(x)) return 'auth_entra'
  if (/updateUser|update/i.test(x)) return 'auth_actualiza'
  if (/reset|recover/i.test(x)) return 'auth_clave'
  return 'auth_sesion'
}
/** ¿la posición cae dentro de un import (o using / from … import)? */
function enImport(t: string, p: number): boolean {
  const ini = t.lastIndexOf('\n', p - 1) + 1
  const linea = t.slice(ini, p)
  if (/^\s*(import\b|from\s+[\w.]+\s+import\b|using\s+[\w.]+\s*;|require\s|#include)/.test(linea)) return true
  // import { a,\n  b } from '…' en varias líneas
  const imp = t.lastIndexOf('import', p)
  if (imp < 0 || p - imp > 600 || !/^import\s*(type\s*)?\{/.test(t.slice(imp, imp + 20)) || (imp > 0 && t[imp - 1] !== '\n')) return false
  const cierra = t.indexOf('}', imp)
  return cierra > p
}
const lineaDesde = (t: string, p: number) => { const f = t.indexOf('\n', p); return t.slice(p, f < 0 ? t.length : f) }
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** la función que contiene una posición: nombre y alcance */
function funcionQueContiene(a: Archivo, pos: number): { nombre: string; ini: number; fin: number } | null {
  const re = /(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*(\w+)|(?:export\s+)?(?:const|let)\s+(\w+)\s*(?::[^=\n]+)?=\s*(?:async\b|\((?=[^\n]*=>)|\w+\((?=[^\n]*(?:=>|function|async))|function)|\bdef\s+(\w+)\s*\(|\n\s*(?:public\s+|private\s+|static\s+)*(?:async\s+)?(\w+)\s*\([^)\n]*\)\s*(?::\s*[^{\n]+)?\{/g
  let mejor: { nombre: string; ini: number; fin: number } | null = null
  for (const x of a.texto.matchAll(re)) {
    if (x.index! > pos) break
    const nombre = x[1] ?? x[2] ?? x[3] ?? x[4]
    if (!nombre || /^(if|for|while|switch|catch|function|return)$/.test(nombre)) continue
    const fin = a.ruta.endsWith('.py') ? finPy(a.texto, x.index!) : finBloque(a.texto, x.index!)
    if (fin > pos) mejor = { nombre, ini: x.index!, fin }
  }
  return mejor
}

/** fin de un bloque { … } que empieza después de `desde` (salta textos y comentarios) */
function finBloque(t: string, desde: number, tope = 12000): number {
  // la primera llave después de los parámetros: «(a, b) => {», «function f(x) {», «= {»
  let abre = -1
  let par = 0
  let ang = 0
  for (let i = desde; i < Math.min(t.length, desde + 600); i++) {
    const ch = t[i]
    if (ch === '(') par++
    else if (ch === ')') par--
    // tipo de retorno: «): Promise<{ a: T }> {» y «): { a: T } {» no son el cuerpo
    else if (ch === '<' && par <= 0) ang++
    else if (ch === '>' && par <= 0 && t[i - 1] !== '=' && ang > 0) ang--
    else if (ch === '{' && par <= 0 && ang > 0) continue
    else if (ch === '{' && par <= 0 && /\)\s*:\s*$/.test(t.slice(Math.max(desde, i - 40), i))) {
      let n = 0
      for (; i < Math.min(t.length, desde + 600); i++) { if (t[i] === '{') n++; else if (t[i] === '}' && --n === 0) break }
    } else if (ch === '{' && par <= 0) { abre = i; break }
    else if (ch === '{' && par > 0 && /=>\s*$|\)\s*$/.test(t.slice(Math.max(desde, i - 8), i))) { abre = i; break }
    else if (ch === '\n' && par <= 0 && i > desde + 1 && /=>\s*[^\s{]/.test(t.slice(desde, i))) return i
  }
  if (abre < 0) return Math.min(t.length, desde + 1500)
  let n = 0
  const fin = Math.min(t.length, abre + tope)
  for (let i = abre; i < fin; i++) {
    const ch = t[i]
    if (ch === '"' || ch === "'" || ch === '`') {
      const q = ch
      for (i++; i < fin && t[i] !== q; i++) { if (t[i] === '\\') i++; else if (q !== '`' && t[i] === '\n') break }
      continue
    }
    if (ch === '/' && t[i + 1] === '/') { const j = t.indexOf('\n', i); if (j < 0) return t.length; i = j; continue }
    if (ch === '/' && t[i + 1] === '*') { const j = t.indexOf('*/', i + 2); if (j < 0) return t.length; i = j + 1; continue }
    if (ch === '{') n++
    else if (ch === '}') { n--; if (n === 0) return i + 1 }
  }
  return fin
}
/** fin de un bloque de Python: la siguiente línea con la misma sangría o menos */
function finPy(t: string, desde: number): number {
  const ini = t.lastIndexOf('\n', desde) + 1
  const sangria = /^[ \t]*/.exec(t.slice(ini))![0].length
  const r = /\n([ \t]*)(\S)/g
  r.lastIndex = t.indexOf('\n', desde)
  if (r.lastIndex < 0) return t.length
  let x: RegExpExecArray | null
  while ((x = r.exec(t))) if (x[1]!.length <= sangria && x[2] !== ')' && x[2] !== '#') return x.index
  return t.length
}

/**
 * Código en lenguajes que la lectura general no trae (.NET, Java, Kotlin, Rust, Elixir, Scala): solo para encontrar al
 * worker que consume una cola (p. ej. un worker .NET que hace LPOP de la lista que llena una API en Python).
 */
const OTROS = /\.(cs|java|kt|rs|ex|exs|scala)$/
const SALTAR = /^(node_modules|\.git|vendor|dist|build|bin|obj|target|\.next|out|coverage|deps|_build)$/
const cacheOtros = new Map<string, Archivo[]>()
export function otrosLenguajes(dir: string): Archivo[] {
  const ya = cacheOtros.get(dir)
  if (ya) return ya
  const out: Archivo[] = []
  const andar = (rel: string, hondo: number) => {
    if (hondo > 5 || out.length >= 300) return
    let xs: string[] = []
    try { xs = readdirSync(join(dir, rel)).sort() } catch { return }
    for (const n of xs) {
      if (out.length >= 300) return
      const r = rel ? `${rel}/${n}` : n
      let st
      try { st = lstatSync(join(dir, r)) } catch { continue } // un enlace no se sigue: puede salir de la carpeta
      if (st.isDirectory()) { if (!SALTAR.test(n) && !n.startsWith('.')) andar(r, hondo + 1) } else if (st.isFile() && OTROS.test(n) && st.size < 256_000) {
        try { out.push({ ruta: r, texto: readFileSync(join(dir, r), 'utf8') }) } catch {}
      }
    }
  }
  andar('', 0)
  if (cacheOtros.size > 20) cacheOtros.clear()
  cacheOtros.set(dir, out)
  return out
}
