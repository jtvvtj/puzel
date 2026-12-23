/**
 * Catálogo de la futura «Tienda de conexiones» (data/conexiones/conexiones.yml).
 * Solo datos: qué servicio es, cómo se entra, si se puede probar gratis y qué dice su página de marca sobre el logo.
 * `validarConexiones` revisa el archivo y devuelve la lista de problemas (vacía = todo bien).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { z } from 'zod'
import { PUZEL_ROOT } from './paths'

export const CATEGORIAS = ['pagos', 'envios', 'mensajes', 'redes', 'ventas', 'facturacion', 'ia', 'nube', 'automatizacion', 'datos', 'gestion'] as const
export const ACCESOS = ['api_clave', 'oauth', 'mcp_remoto', 'mcp_local', 'programa_oficial', 'acuerdo_comercial'] as const
/** permitido = su página de marca deja usarlo para nombrar una integración; pedir = hace falta permiso escrito;
 *  no_usar = la página lo prohíbe; sin_confirmar = no se pudo leer o no lo dice (se usa ícono neutro). */
export const ESTADOS_LOGO = ['permitido', 'pedir', 'no_usar', 'sin_confirmar'] as const
const SI_NO = z.enum(['si', 'no', 'sin_confirmar'])
const url = z.string().regex(/^https:\/\/\S+$/, 'debe ser una dirección https')

const Logo = z.object({
  estado: z.enum(ESTADOS_LOGO),
  regla: z.string().min(3),
  fuente: url.nullable(),
  archivo: url.nullable(),
  correo: z.string().optional(),
}).strict()

export const Conexion = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'id en minúsculas con guiones'),
  nombre: z.string().min(2),
  categoria: z.enum(CATEGORIAS),
  paises: z.array(z.string().regex(/^(global|[A-Z]{2})$/, 'código ISO de 2 letras o «global»')).min(1),
  que_hace: z.string().min(10),
  acceso: z.array(z.enum(ACCESOS)).min(1),
  pruebas: z.object({ gratis: SI_NO, como: z.string().min(3) }).strict(),
  requisitos: z.string().min(3),
  docs: url.nullable(),
  condiciones: z.string().min(3),
  mcp: z.object({ tipo: z.enum(['remoto', 'local']), donde: z.string().min(3), fuente: url }).strict().optional(),
  estado: z.enum(['activo', 'retirado']).default('activo'),
  verificado: z.enum(['si', 'parcial', 'no']),
  fuentes: z.array(url).min(1),
  logo: Logo,
  /** Otras conexiones del catálogo (por id) que sirven mientras tanto: p. ej. agregadores de envíos que ya integran a un
   *  courier sin API pública, o la pasarela que ofrece un medio de pago. Solo las confirmadas en la fuente oficial del agregador. */
  alternativas: z.array(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'id en minúsculas con guiones')).min(1).optional(),
}).strict()
export type Conexion = z.infer<typeof Conexion>

export const Catalogo = z.object({
  revisado: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  aviso: z.string(),
  conexiones: z.array(Conexion).min(1),
}).strict()
export type Catalogo = z.infer<typeof Catalogo>

export const CONEXIONES_PATH = join(PUZEL_ROOT, 'data', 'conexiones', 'conexiones.yml')

/** Devuelve los problemas del catálogo; lista vacía si está bien. */
export function validarConexiones(datos: unknown): string[] {
  const r = Catalogo.safeParse(datos)
  if (!r.success) return r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
  const problemas: string[] = []
  const vistos = new Set<string>()
  for (const c of r.data.conexiones) {
    if (vistos.has(c.id)) problemas.push(`${c.id}: id repetido`)
    vistos.add(c.id)
    if (c.paises.includes('global') && c.paises.length > 1) problemas.push(`${c.id}: «global» no se mezcla con países`)
    if (new Set(c.paises).size !== c.paises.length) problemas.push(`${c.id}: país repetido`)
    if (c.logo.estado === 'permitido' && !c.logo.fuente) problemas.push(`${c.id}: un logo permitido necesita la página de marca (fuente)`)
    if (c.logo.estado === 'permitido' && !c.logo.archivo) problemas.push(`${c.id}: un logo permitido necesita la dirección del archivo oficial`)
    if (c.acceso.some((a) => a.startsWith('mcp')) && !c.mcp) problemas.push(`${c.id}: dice MCP pero no explica dónde (campo mcp)`)
    if (c.verificado === 'si' && /sin confirmar/i.test(`${c.pruebas.como} ${c.requisitos}`)) problemas.push(`${c.id}: marcado verificado pero tiene datos «sin confirmar»`)
  }
  const activas = new Set(r.data.conexiones.filter((c) => c.estado === 'activo').map((c) => c.id))
  for (const c of r.data.conexiones) {
    const alt = c.alternativas ?? []
    if (new Set(alt).size !== alt.length) problemas.push(`${c.id}: alternativa repetida`)
    for (const a of alt) {
      if (a === c.id) problemas.push(`${c.id}: no puede ser alternativa de sí misma`)
      else if (!vistos.has(a)) problemas.push(`${c.id}: la alternativa «${a}» no está en el catálogo`)
      else if (!activas.has(a)) problemas.push(`${c.id}: la alternativa «${a}» está retirada`)
    }
  }
  return problemas
}

/** Además del archivo principal, uno por región en data/conexiones/regiones/*.yml (cada uno con su lista «conexiones»), para que varias personas o agentes agreguen a la vez sin pisarse. */
export const REGIONES_DIR = join(PUZEL_ROOT, 'data', 'conexiones', 'regiones')
export function cargarConexiones(ruta = CONEXIONES_PATH, regiones = ruta === CONEXIONES_PATH ? REGIONES_DIR : null): Catalogo {
  const datos = parse(readFileSync(ruta, 'utf8')) as { conexiones?: unknown[] }
  if (regiones && existsSync(regiones)) {
    for (const f of readdirSync(regiones).filter((x) => x.endsWith('.yml')).sort()) {
      const extra = parse(readFileSync(join(regiones, f), 'utf8')) as { conexiones?: unknown[] } | null
      if (extra?.conexiones?.length) datos.conexiones = [...(datos.conexiones ?? []), ...extra.conexiones]
    }
  }
  const problemas = validarConexiones(datos)
  if (problemas.length) throw new Error(`El catálogo de conexiones tiene problemas:\n- ${problemas.join('\n- ')}`)
  return Catalogo.parse(datos)
}

/** Números para el resumen: cuántas, con pruebas gratis y estado de logos. */
export function resumenConexiones(c: Catalogo) {
  const activas = c.conexiones.filter((x) => x.estado === 'activo')
  const logos = Object.fromEntries(ESTADOS_LOGO.map((e) => [e, activas.filter((x) => x.logo.estado === e).length])) as Record<(typeof ESTADOS_LOGO)[number], number>
  return {
    total: c.conexiones.length,
    activas: activas.length,
    con_pruebas_gratis: activas.filter((x) => x.pruebas.gratis === 'si').length,
    por_categoria: Object.fromEntries(CATEGORIAS.map((k) => [k, activas.filter((x) => x.categoria === k).length])),
    logos,
  }
}
