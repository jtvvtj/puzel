/**
 * El destino «publicado» (contrato §6.4): SOLO lectura y solo si el dominio es de la persona. `verificarDominio`
 * genera un token y busca `puzel-verifica-<token>` en el DNS TXT de `_puzel.<dominio>` o en
 * `https://dominio/.well-known/puzel-<token>.txt`. `mirarPublicado` mira la portada y sus cabeceras (https,
 * frame-ancestors, claves a la vista, caché en una página privada): nada destructivo, máx. 14 pedidos.
 */
import { randomBytes } from 'node:crypto'
import { lookup, resolveTxt } from 'node:dns/promises'
import { t as tr } from '../idioma'
import { esPublica } from '../salida-red'
import type { Hallazgo } from './tipos'

const PLAZO = 10_000

/** ¿El dominio resuelve SOLO a direcciones públicas? Evita que apunte a algo interno de la red (SSRF). */
async function soloPublico(dominio: string): Promise<boolean> {
  try {
    const ips = await lookup(dominio, { all: true })
    return ips.length > 0 && ips.every((x) => esPublica(x.address))
  } catch {
    return false
  }
}

export function dominioSano(dominio: string): boolean {
  if (/^\d+\.\d+\.\d+\.\d+$/.test(dominio) || /^(localhost|127\.|0\.0\.0\.0|\[)/i.test(dominio)) return false
  return /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(dominio)
}

export interface Verificacion {
  ok: boolean
  /** dónde apareció el código, si apareció */
  como?: 'dns' | 'archivo'
  detalle: string
  token: string
}

/** ¿El dominio es de la persona? Token en el DNS (`_puzel.<dominio>` TXT) o en `/.well-known/puzel-<token>.txt`. */
export async function verificarDominio(dominio: string, token = `puzel-verifica-${randomBytes(8).toString('hex')}`): Promise<Verificacion> {
  if (!dominioSano(dominio)) return { ok: false, detalle: tr('ciber.dominio.no_sano', { dominio }), token }
  try {
    const txts = await resolveTxt(`_puzel.${dominio}`)
    if (txts.flat().some((x) => x.includes(token))) return { ok: true, como: 'dns', detalle: tr('ciber.dominio.dns', { dominio }), token }
  } catch {}
  try {
    if (await soloPublico(dominio)) {
      const r = await fetch(`https://${dominio}/.well-known/${token}.txt`, { redirect: 'manual', signal: AbortSignal.timeout(PLAZO) })
      if (r.ok && (await r.text()).trim() === token) return { ok: true, como: 'archivo', detalle: tr('ciber.dominio.bien_conocido', { dominio }), token }
    }
  } catch {}
  return {
    ok: false,
    detalle: tr('ciber.dominio.como', { dominio, token, url: `https://${dominio}/.well-known/${token}.txt` }),
    token,
  }
}

/** Patrones de claves a la vista en el HTML (las formas típicas de las pasarelas y nubes). */
const PATRON_CLAVE = /(sk_live_[0-9a-zA-Z]{10,}|sk_test_[0-9a-zA-Z]{10,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|ghp_[0-9A-Za-z]{36}|gho_[0-9A-Za-z]{36}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_-]?key|secret|token)["'\s:=]+[0-9a-zA-Z+/_-]{32,})/i
export const clavesALaVista = (html: string): string[] => [...new Set(html.match(new RegExp(PATRON_CLAVE, 'gi')) ?? [])].slice(0, 5)

/** Las páginas privadas típicas donde se mira si la caché puede guardar lo que devuelven. */
const PRIVADAS = ['/api/cuentas/yo', '/api/yo', '/api/perfil', '/api/pedidos/mios']

export interface Mirada {
  hallazgos: Hallazgo[]
  visitas: number
}

/** Mira el sitio publicado: solo lectura, máx. 14 pedidos. Devuelve hallazgos con severidad. */
export async function mirarPublicado(dominio: string): Promise<Mirada> {
  const hs: Hallazgo[] = []
  let visitas = 0
  let n = 0
  // el dominio ya se verificó como de la persona; aun así, solo se mira si resuelve a una dirección pública
  if (!(await soloPublico(dominio))) return { hallazgos: hs, visitas }
  const agregar = (severidad: 'alta' | 'media', titulo: string, que: string, evidencia: string) => hs.push({ n: ++n, severidad, titulo, que, evidencia, estado: 'nuevo' })
  const abre = async (ruta: string): Promise<Response | null> => {
    if (visitas >= 14) return null
    visitas++
    try {
      return await fetch(`https://${dominio}${ruta}`, { signal: AbortSignal.timeout(PLAZO), redirect: 'manual' })
    } catch {
      return null
    }
  }

  const portada = await abre('/')
  if (!portada) {
    agregar('media', tr('ciber.publicado.no_abre.titulo'), tr('ciber.publicado.no_abre.que', { dominio }), `https://${dominio}/`)
    return { hallazgos: hs, visitas }
  }
  const csp = portada.headers.get('content-security-policy') ?? ''
  const xfo = portada.headers.get('x-frame-options') ?? ''
  if (!/frame-ancestors/i.test(csp) && !xfo) agregar('media', tr('ciber.publicado.sin_frame.titulo'), tr('ciber.publicado.sin_frame.que'), tr('ciber.publicado.sin_frame.cabecera', { dominio }))

  const html = await portada.text().catch(() => '')
  const claves = clavesALaVista(html)
  if (claves.length) agregar('alta', tr('ciber.publicado.claves.titulo'), tr('ciber.publicado.claves.que'), claves[0]!.slice(0, 60))

  // la caché de una página privada: si la respuesta privada se puede guardar en el camino, otra persona la puede ver
  for (const ruta of PRIVADAS) {
    if (visitas >= 14) break
    const r = await abre(ruta)
    if (!r || r.status < 200 || r.status >= 300) continue
    const cache = (r.headers.get('cache-control') ?? '').toLowerCase()
    if (cache && !/private|no-store|max-age=0\b/.test(cache)) {
      agregar('alta', tr('ciber.publicado.cache.titulo'), tr('ciber.publicado.cache.que'), `GET ${ruta} · cache-control: ${cache.slice(0, 60)}`)
      break
    }
  }
  return { hallazgos: hs, visitas }
}
