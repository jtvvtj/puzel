/**
 * Lo que la persona agrega a mano («algo que configuré en la consola»): se guarda en la app, en
 * .puzel/arquitectura.json, y aparece con origen 'persona' («lo agregaste tú»).
 */
import { z } from 'zod'
import { escribirEnApp, uno } from './leer'
import type { ElementoPersona } from './tipos'

const TIPOS = ['navegador', 'movil', 'admin', 'cdn', 'middleware', 'proxy', 'dns', 'web', 'api', 'worker', 'cron', 'funcion', 'tiempo-real', 'base', 'cache', 'archivos', 'cola', 'busqueda', 'pagos', 'correo', 'sms', 'ia', 'auth', 'mapas', 'analitica', 'tercero', 'nube', 'errores', 'logs', 'metricas'] as const
const texto = (max: number) => z.string().trim().min(1).max(max).refine((x) => !/[<>]/.test(x), 'sin < ni >')
const slug = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'elemento'
/** Cómo se llama cada proveedor en pantalla, por su id. */
const NOMBRES: Record<string, string> = { aws: 'AWS', vercel: 'Vercel', railway: 'Railway', render: 'Render', supabase: 'Supabase', firebase: 'Firebase', cloudflare: 'Cloudflare', netlify: 'Netlify', gcp: 'Google Cloud', azure: 'Azure', digitalocean: 'DigitalOcean', fly: 'Fly.io', heroku: 'Heroku', neon: 'Neon' }
const OTROS_NOMBRES: Record<string, string> = { amazon: 'aws', 'amazon-web-services': 'aws', 'google-cloud': 'gcp', google: 'gcp', 'microsoft-azure': 'azure', 'fly-io': 'fly', 'digital-ocean': 'digitalocean' }
export const nombreProveedor = (id: string) => NOMBRES[id] ?? id.split('-').map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(' ')
// la persona escribe «AWS», «Google Cloud» o «Fly.io»: se guarda su id
const comoId = z.string().trim().min(1).max(80).refine((x) => !/[<>]/.test(x), 'sin < ni >').transform(slug)
export const Elemento = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
  nombre: texto(80),
  tipo: z.enum(TIPOS),
  proveedor: comoId.transform((x) => OTROS_NOMBRES[x] ?? x).optional(),
  servicio: texto(80).optional(),
  conectaCon: z.array(z.string().max(120)).max(12).optional(),
  region: comoId.optional(),
  costoMes: z.number().min(0).max(1_000_000).optional(),
  nota: texto(300).optional(),
})
const ARCHIVO = '.puzel/arquitectura.json'

export function leerPersona(dir: string): ElementoPersona[] {
  try {
    const x = JSON.parse(uno(dir, ARCHIVO) ?? '{}') as { elementos?: unknown[] }
    return (x.elementos ?? []).flatMap((e) => { const r = Elemento.safeParse(e); return r.success ? [r.data as ElementoPersona] : [] })
  } catch {
    return []
  }
}
function guardar(dir: string, xs: ElementoPersona[]) {
  escribirEnApp(dir, ARCHIVO, `${JSON.stringify({ aviso: 'Partes de tu app configuradas fuera del código (Puzel → Arquitectura). Sin claves.', elementos: xs }, null, 2)}\n`)
}
/** Agrega (o reemplaza por id). Devuelve el elemento guardado; lanza si no es válido. */
export function agregarPersona(dir: string, e: unknown): ElementoPersona {
  const x = Elemento.parse(e) as ElementoPersona
  const xs = leerPersona(dir)
  const id = x.id ?? slug(x.nombre)
  let final = id
  for (let i = 2; !x.id && xs.some((y) => y.id === final); i++) final = `${id}-${i}`
  const nuevo = { ...x, id: final }
  guardar(dir, [...xs.filter((y) => y.id !== final), nuevo])
  return nuevo
}
export function quitarPersona(dir: string, id: string): boolean {
  const xs = leerPersona(dir)
  const resto = xs.filter((y) => y.id !== id && `persona:${y.id}` !== id)
  if (resto.length === xs.length) return false
  guardar(dir, resto)
  return true
}
