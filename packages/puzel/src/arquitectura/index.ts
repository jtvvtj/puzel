/**
 * «Diseño del sistema» e «Infraestructura» de una app, sacados de SU código (contrato: docs/arquitectura/contrato.md).
 * Sin IA, sin red y sin ejecutar nada de la app. Capas de origen: código, configuración, cuenta (inventario de solo
 * lectura, con permiso), persona (agregado a mano) y recomendado (plan de Puzel cuando el repo no declara nada).
 */
import { createHash } from 'node:crypto'
import { t as tr, idiomaActual } from '../idioma'
import { contexto } from './contexto'
import { datos, RE_DB_ESCRIBE, RE_DB_LEE } from './datos'
import { despliegue } from './despliegue'
import { flujos } from './flujos'
import { FUENTES, guardarInventario, leerInventarios, type Conexion, type Inventario } from './fuentes'
import { buscar, leerCarpeta, uno } from './leer'
import { Modelo } from './modelo'
import { leerPersona, nombreProveedor } from './persona'
import { limites, notas, secretos } from './senior'
import { servir } from './servidor'
import { compDeArchivo, logo, servicios } from './servicios'
import type { Arquitectura, Capa, EstadoFuente, ProveedorCuenta, TipoComponente } from './tipos'

export type * from './tipos'
export { agregarPersona, quitarPersona, leerPersona } from './persona'
export { FUENTES, conexionDeMentira, type Conexion, type FuenteDescubrimiento, type Inventario, type RecursoCuenta } from './fuentes'

export interface Opciones {
  id?: string
  nombre?: string
  abierta?: boolean
  /** ignora la caché */
  fresco?: boolean
  /** servicios con cuenta conectada en Puzel (ids de data/infra/mcp.yml) */
  conectadas?: string[]
}

const CACHE = new Map<string, { huella: string; arq: Arquitectura }>()
const NOMBRE_PROV: Record<ProveedorCuenta, string> = { aws: 'AWS', vercel: 'Vercel', railway: 'Railway', render: 'Render', supabase: 'Supabase', firebase: 'Firebase', cloudflare: 'Cloudflare', netlify: 'Netlify' }
const CAPA_DE: Record<TipoComponente, Capa> = { navegador: 'cliente', movil: 'cliente', admin: 'cliente', cdn: 'borde', middleware: 'borde', proxy: 'borde', dns: 'borde', web: 'servidor', api: 'servidor', worker: 'servidor', cron: 'servidor', funcion: 'servidor', 'tiempo-real': 'servidor', base: 'datos', cache: 'datos', archivos: 'datos', cola: 'datos', busqueda: 'datos', pagos: 'terceros', correo: 'terceros', sms: 'terceros', ia: 'terceros', auth: 'terceros', mapas: 'terceros', analitica: 'observabilidad', tercero: 'terceros', nube: 'terceros', errores: 'observabilidad', logs: 'observabilidad', metricas: 'observabilidad' }
const AWS_SVC: Record<string, string> = { Lambda: 'lambda', S3: 's3', SQS: 'sqs', SNS: 'sns', DynamoDB: 'dynamodb', RDS: 'rds', 'API Gateway': 'apigateway', CloudFront: 'cloudfront', ECS: 'ecs', Cognito: 'cognito', EventBridge: 'eventbridge', ElastiCache: 'elasticache' }
const slug = (x: string) => x.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

export function arquitectura(dir: string, o: Opciones = {}): Arquitectura {
  const lectura = leerCarpeta(dir)
  const extra = `${uno(dir, '.puzel/arquitectura.json') ?? ''}\0${uno(dir, '.puzel/arquitectura-cuentas.json') ?? ''}\0${(o.conectadas ?? []).join(',')}\0${idiomaActual()}`
  const huella = createHash('sha1').update(lectura.huella).update(extra).digest('hex').slice(0, 16)
  const ya = CACHE.get(dir)
  if (!o.fresco && ya?.huella === huella) return { ...ya.arq, app: { id: o.id ?? ya.arq.app.id, nombre: o.nombre ?? ya.arq.app.nombre, abierta: !!o.abierta } }

  const ctx = contexto(dir, lectura)
  const m = new Modelo()
  if (lectura.enlaces.length) m.noSupe.push(tr('arquitectura.motor.nosupe.enlaces', { n: lectura.enlaces.length, lista: lectura.enlaces.slice(0, 3).join(', ') }))
  if (lectura.cortado) m.noSupe.push(tr('arquitectura.motor.nosupe.cortado'))

  const s = servir(ctx, m)
  const d = datos(ctx, m)
  // quién lee y escribe la base
  if (d.base) {
    for (const a of ctx.codigo) {
      const w = RE_DB_ESCRIBE.exec(a.texto)
      const r = RE_DB_LEE.exec(a.texto)
      const usaCliente = /prisma|drizzle|supabase|knex|sequelize|mongoose|typeorm|sqlalchemy|django\.db|models\.|\bdb\b|sqlite|pg\b|postgres|mysql|firestore|getDocs|\.query\(|\.prepare\(/i.test(a.texto)
      if ((!w && !r) || !usaCliente) continue
      const c = compDeArchivo(ctx, m, s, a)
      if (!c || c === d.base) continue
      const proto = d.base === 'datos:supabase' || d.base === 'datos:firestore' ? 'https' : d.motor === 'MongoDB' ? 'sdk' : 'sql'
      m.unir({ de: c, a: d.base, protocolo: proto, modo: 'sincrona', acceso: w && r ? 'ambas' : w ? 'escritura' : 'lectura', evidencia: [buscar(a, w ? RE_DB_ESCRIBE : RE_DB_LEE)!], confianza: 'alta', nota: d.orm ?? undefined })
    }
    if (!m.interacciones.size || ![...m.interacciones.values()].some((i) => i.a === d.base)) {
      const de = s.servidor ?? (m.hay('cliente:navegador') ? 'cliente:navegador' : null)
      if (de) m.unir({ de, a: d.base, protocolo: d.base === 'datos:supabase' ? 'https' : 'sql', modo: 'sincrona', acceso: 'ambas', evidencia: m.get(d.base)!.evidencia.slice(0, 1), confianza: 'media', nota: d.orm ?? undefined })
    }
  }
  const sv = servicios(ctx, m, s, { deApp: ctx.deApp })
  const dep = despliegue(ctx, m, s)
  // las rutas de los workers/cron leen la base
  for (const id of ['servidor:worker', 'servidor:cron']) {
    const c = m.get(id)
    if (!c || !d.base) continue
    for (const e of c.evidencia) {
      const a = ctx.porRuta.get(e.archivo)
      const d1 = d.base === 'datos:d1' && a ? /\bD1Database\b|_D1\b|\.prepare\(|\.batch\(|\bgetFromStore\(|\bsetToStore\(|\.exec\(/.exec(a.texto) : null
      if (a && d1 && !RE_DB_ESCRIBE.test(a.texto) && !RE_DB_LEE.test(a.texto)) { m.unir({ de: id, a: d.base, protocolo: 'sql', modo: 'sincrona', acceso: 'ambas', evidencia: [buscar(a, new RegExp(d1[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))!], confianza: 'media' }); continue }
      if (a && (RE_DB_ESCRIBE.test(a.texto) || RE_DB_LEE.test(a.texto))) m.unir({ de: id, a: d.base, protocolo: d.base === 'datos:supabase' ? 'https' : 'sql', modo: 'sincrona', acceso: RE_DB_ESCRIBE.test(a.texto) ? 'escritura' : 'lectura', evidencia: [buscar(a, RE_DB_ESCRIBE.test(a.texto) ? RE_DB_ESCRIBE : RE_DB_LEE)!], confianza: 'alta' })
    }
  }

  // ---------- capa «cuenta»: inventarios guardados
  const inventarios = leerInventarios(dir)
  for (const inv of inventarios) fusionarCuenta(m, inv, s.servidor, dep)
  // ---------- capa «persona»
  for (const e of leerPersona(dir)) {
    const id = `persona:${e.id}`
    m.comp({ id, capa: CAPA_DE[e.tipo], tipo: e.tipo, nombre: e.nombre, ...(e.servicio ? { tecnologia: e.servicio } : {}), ...(e.proveedor ? { proveedor: { id: e.proveedor, nombre: nombreProveedor(e.proveedor), ...(e.servicio ? { servicio: e.servicio } : {}), logo: logo(e.proveedor) } } : {}), origen: 'persona', confianza: 'media', estado: 'desconocido', evidencia: [], ...(e.region ? { detalle: { region: e.region } } : {}) })
    for (const a of e.conectaCon ?? []) m.unir({ de: id, a, protocolo: 'https', modo: 'sincrona', acceso: 'ambas', origen: 'persona', confianza: 'media', evidencia: [], ...(e.nota ? { nota: e.nota } : {}) })
    if (e.costoMes !== undefined || e.proveedor) {
      dep.unidades.push({ componente: id, proveedor: e.proveedor ?? 'otro', servicio: e.servicio ?? e.nombre, ...(e.region ? { region: e.region } : {}), costo: { mes: e.costoMes ?? null, estimado: e.costoMes === undefined }, origen: 'persona', evidencia: [] })
      for (const esc of dep.escenarios) if (esc.id !== 'ahora' || dep.origen === 'config') { esc.unidades.push({ componente: id, costo: { mes: e.costoMes ?? null, estimado: e.costoMes === undefined } }); esc.total = { mes: Math.round(((esc.total.mes ?? 0) + (e.costoMes ?? 0)) * 100) / 100, estimado: esc.total.estimado || e.costoMes === undefined } }
    }
  }

  const fl = flujos(ctx, m, s, sv)
  const secs = secretos(ctx, m)
  const ns = notas(ctx, m, s, d, sv, dep, secs)
  // con inventario leído, la nota de «consola» de ese proveedor pasa a info
  for (const n of ns) if (n.tipo === 'consola' && inventarios.some((i) => `consola:${i.proveedor}` === n.id)) n.nivel = 'info'
  const fuentes = estadoFuentes(m, sv.senalesNube, dep, inventarios, o.conectadas ?? [])

  const arq: Arquitectura = {
    version: 1,
    app: { id: o.id ?? '', nombre: o.nombre ?? dir.split(/[\\/]/).filter(Boolean).pop() ?? '', abierta: !!o.abierta },
    huella,
    generado: new Date().toISOString(),
    stack: { lenguajes: [...ctx.lenguajes].sort(), frameworks: s.frameworks, monorepo: ctx.monorepo },
    componentes: orden([...m.componentes.values()]),
    interacciones: [...m.interacciones.values()],
    flujos: fl,
    limites: limites(m),
    secretos: secs,
    notas: [...m.notas, ...ns].sort((a, b) => ['riesgo', 'aviso', 'info'].indexOf(a.nivel) - ['riesgo', 'aviso', 'info'].indexOf(b.nivel)),
    despliegue: dep,
    fuentes,
    noSupe: [...new Set(m.noSupe)].slice(0, 20),
    cortado: lectura.cortado,
  }
  CACHE.set(dir, { huella, arq })
  if (CACHE.size > 20) CACHE.delete(CACHE.keys().next().value!)
  return arq
}

const CAPAS: Capa[] = ['cliente', 'borde', 'servidor', 'datos', 'terceros', 'observabilidad']
const orden = <T extends { capa: Capa; id: string }>(xs: T[]) => xs.sort((a, b) => CAPAS.indexOf(a.capa) - CAPAS.indexOf(b.capa))

function fusionarCuenta(m: Modelo, inv: Inventario, servidor: string | null, dep: ReturnType<typeof despliegue>) {
  for (const r of inv.recursos) {
    if (r.servicio === 'Tablas') {
      const b = [...m.componentes.values()].find((c) => c.capa === 'datos' && c.tipo === 'base' && (c.proveedor?.id === inv.proveedor || !c.proveedor))
      if (b) m.comp({ id: b.id, capa: b.capa, tipo: b.tipo, nombre: b.nombre, origen: 'cuenta', evidencia: [], cuenta: { proveedor: inv.proveedor, fecha: inv.fecha } })
      continue
    }
    const capa = CAPA_DE[r.tipo] ?? 'terceros'
    let id: string
    if (inv.proveedor === 'aws') {
      const svc = AWS_SVC[r.servicio] ?? slug(r.servicio)
      const exacto = `aws:${svc}:${slug(r.nombre)}`
      // el genérico del código (sin nombre de recurso) se queda; el recurso con nombre se agrega
      id = m.hay(exacto) ? exacto : [...m.componentes.values()].find((c) => c.id.startsWith(`aws:${svc}`) && c.detalle?.recursos?.some((x) => x.toLowerCase() === r.nombre.toLowerCase()))?.id ?? exacto
    } else {
      const mismo = [...m.componentes.values()].find((c) => c.capa === capa && c.tipo === r.tipo && (c.proveedor?.id === inv.proveedor || (!c.proveedor && (c.id === servidor || c.capa === 'datos')) || c.detalle?.recursos?.some((x) => x.toLowerCase().includes(r.nombre.toLowerCase()))))
      id = mismo?.id ?? `cuenta:${inv.proveedor}:${slug(r.nombre)}`
    }
    const c = m.comp({ id, capa, tipo: r.tipo, nombre: m.get(id)?.nombre ?? r.nombre, proveedor: { id: inv.proveedor, nombre: NOMBRE_PROV[inv.proveedor], servicio: r.servicio, logo: logo(inv.proveedor) }, origen: 'cuenta', confianza: 'alta', evidencia: [], estado: 'funciona', cuenta: { proveedor: inv.proveedor, fecha: inv.fecha, ...(r.region ? { region: r.region } : {}), recurso: r.nombre }, detalle: { recursos: [r.nombre], ...(r.region ? { region: r.region } : {}) } })
    if (c.estado === 'desconocido') c.estado = 'funciona'
    const u = dep.unidades.find((x) => x.componente === id)
    if (u) {
      u.region ??= r.region
      if (typeof r.detalle?.plan === 'string') u.plan ??= r.detalle.plan
    }
  }
}

function estadoFuentes(m: Modelo, senales: Map<string, import('./tipos').Evidencia[]>, dep: ReturnType<typeof despliegue>, inventarios: Inventario[], conectadas: string[]): EstadoFuente[] {
  const out: EstadoFuente[] = []
  for (const p of Object.keys(FUENTES) as ProveedorCuenta[]) {
    const ev = [...(senales.get(p) ?? []), ...dep.declarado.filter((x) => x.tipo === p || (p === 'aws' && ['terraform', 'cdk', 'serverless', 'amplify'].includes(x.tipo))).flatMap((x) => x.evidencia.slice(0, 1)), ...[...m.componentes.values()].filter((c) => c.proveedor?.id === p && c.origen !== 'cuenta').flatMap((c) => c.evidencia.slice(0, 1))].slice(0, 6)
    const inv = inventarios.find((i) => i.proveedor === p)
    const conectada = conectadas.includes(FUENTES[p].servicio)
    if (!ev.length && !inv && !conectada) continue
    out.push({ proveedor: p, nombre: NOMBRE_PROV[p], estado: inv ? (inv.errores.length && !inv.recursos.length ? 'error' : 'leida') : conectada ? 'conectada' : 'sin-conectar', ...(inv ? { fecha: inv.fecha, recursos: inv.recursos.length, ...(inv.errores.length ? { error: inv.errores.slice(0, 3).join(' · ') } : {}) } : {}), señales: ev })
  }
  return out
}

/** Regiones de AWS que nombra la app (para el inventario). */
export function regionesDe(dir: string): string[] {
  const l = leerCarpeta(dir)
  const xs = new Set<string>()
  for (const a of l.archivos) for (const x of a.texto.matchAll(/\b(us|eu|ap|sa|ca|me|af|il|mx)-(north|south|east|west|central|northeast|southeast|northwest|southwest)-\d\b/g)) xs.add(x[0])
  return [...xs].slice(0, 4)
}

/** Lee el inventario de una cuenta (con permiso, solo lectura) y lo guarda en la app. */
export async function descubrir(dir: string, proveedor: ProveedorCuenta, c: Conexion, o: { regiones?: string[] } = {}): Promise<Inventario> {
  const f = FUENTES[proveedor]
  if (!f) throw new Error(`Sin adaptador para ${proveedor}`)
  const inv = await f.leer(c, { regiones: o.regiones ?? regionesDe(dir) })
  guardarInventario(dir, inv)
  CACHE.delete(dir)
  return inv
}
export function olvidar(dir: string, proveedor: ProveedorCuenta) {
  guardarInventario(dir, { proveedor, borrar: true })
  CACHE.delete(dir)
}
