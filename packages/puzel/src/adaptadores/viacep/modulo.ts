/**
 * ViaCEP: completar la dirección a partir del CEP (el código postal de Brasil), gratis y sin cuenta. Sirve para que la
 * persona escriba solo el CEP y el formulario llene calle, barrio, ciudad y estado. Lo agregó Puzel desde la Tienda de
 * conexiones. Documentación: https://viacep.com.br/
 *
 *   import { buscarCep, buscarPorDireccion } from './conexiones/viacep.ts'
 *   const d = await buscarCep('01001-000')   // { cep: '01001-000', calle: 'Praça da Sé', barrio: 'Sé', ciudad: 'São Paulo', uf: 'SP', … } o null
 *   const lista = await buscarPorDireccion('RS', 'Porto Alegre', 'Domingos')   // hasta 50 direcciones con su CEP
 *
 * Claves en .env: ninguna obligatoria. VIACEP_CACHE_MINUTOS (opcional, 60 si no está): cuánto tiempo se recuerda cada
 * CEP ya buscado, para no preguntar lo mismo muchas veces.
 * Límites (viacep.com.br, revisado 2026-12-21): gratis; ViaCEP avisa que puede bloquear «por tiempo indeterminado» a
 * quien lo use masivamente para validar bases de datos locales. Úsalo solo cuando una persona escribe su CEP. No publica
 * un número de llamadas por minuto.
 */

type Env = Record<string, string | undefined>
const VIACEP = 'https://viacep.com.br'

/** Para probar con un servidor de mentira se acepta VIACEP_URL, pero solo en este computador. */
export function direccionViacep(env: Env = process.env): string {
  const u = env.VIACEP_URL?.trim()
  return u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : VIACEP
}

export interface Direccion {
  /** Con guion, como lo entrega ViaCEP: 01001-000. */
  cep: string
  calle: string
  complemento: string
  barrio: string
  ciudad: string
  /** Sigla del estado: SP, RJ… */
  uf: string
  /** Nombre del estado (São Paulo). */
  estado: string
  /** Código IBGE del municipio (lo piden las notas fiscales). */
  ibge: string
  ddd: string
}

/** Deja solo los 8 números del CEP («01001-000» → «01001000»). Si no son 8, error (ViaCEP pide 8 dígitos). */
export function limpiarCep(cep: string): string {
  const c = String(cep ?? '').trim().replace(/[\s.-]/g, '')
  if (!/^\d{8}$/.test(c)) throw new Error('ViaCEP: el CEP tiene 8 números, por ejemplo 01001-000.')
  return c
}

const memoria = new Map<string, { vence: number; valor: unknown }>()
function minutos(env: Env): number {
  const v = env.VIACEP_CACHE_MINUTOS?.trim()
  if (!v) return 60
  const n = Number(v)
  if (!Number.isInteger(n) || n < 0 || n > 10_080) throw new Error('ViaCEP: VIACEP_CACHE_MINUTOS va como un número entero de minutos (0 = no recordar; hasta 10080, una semana).')
  return n
}

async function pedir(ruta: string, env: Env): Promise<unknown> {
  const ms = minutos(env) * 60_000
  const guardado = memoria.get(ruta)
  if (guardado && guardado.vence > Date.now()) return guardado.valor
  const r = await fetch(`${direccionViacep(env)}${ruta}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(15_000) })
  if (r.status === 429 || r.status === 403) throw new Error(`ViaCEP no respondió (${r.status}): puede que haya bloqueado este servidor por hacer muchas consultas. Espera y consulta solo cuando una persona escriba su CEP.`)
  if (r.status === 400) throw new Error('ViaCEP: el formato del pedido no es válido (400). Revisa el CEP o la dirección.')
  const j = (await r.json().catch(() => undefined)) as unknown
  if (!r.ok || j === undefined) throw new Error(`ViaCEP no respondió bien (${r.status}). Intenta de nuevo en un rato.`)
  if (ms > 0) {
    memoria.set(ruta, { vence: Date.now() + ms, valor: j })
    if (memoria.size > 5_000) memoria.delete(memoria.keys().next().value as string)
  }
  return j
}

const texto = (v: unknown) => (typeof v === 'string' ? v : '')
function convertir(x: Record<string, unknown>): Direccion {
  return { cep: texto(x.cep), calle: texto(x.logradouro), complemento: texto(x.complemento), barrio: texto(x.bairro), ciudad: texto(x.localidade), uf: texto(x.uf), estado: texto(x.estado), ibge: texto(x.ibge), ddd: texto(x.ddd) }
}

/** Busca la dirección de un CEP. Devuelve null si el CEP tiene buen formato pero no existe. */
export async function buscarCep(cep: string, env: Env = process.env): Promise<Direccion | null> {
  const c = limpiarCep(cep)
  const j = await pedir(`/ws/${c}/json/`, env)
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('ViaCEP respondió algo inesperado.')
  const o = j as Record<string, unknown>
  // un CEP que no existe vuelve con «erro»: true (a veces como texto "true")
  if (o.erro === true || o.erro === 'true') return null
  return convertir(o)
}

const UFS = new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '))
/**
 * Busca CEP por dirección: estado (UF), ciudad y parte del nombre de la calle (ciudad y calle con al menos 3 letras).
 * ViaCEP devuelve hasta 50, ordenadas por parecido con el nombre de la calle.
 */
export async function buscarPorDireccion(uf: string, ciudad: string, calle: string, env: Env = process.env): Promise<Direccion[]> {
  const u = String(uf ?? '').trim().toUpperCase()
  if (!UFS.has(u)) throw new Error('ViaCEP: el estado va con su sigla de dos letras, como SP o RJ.')
  const limpio = (v: string, que: string) => {
    const t = String(v ?? '').trim()
    if (t.length < 3 || t.length > 100 || /[/?#\\\r\n]/.test(t)) throw new Error(`ViaCEP: ${que} va con al menos 3 letras (y sin / ? #).`)
    return t
  }
  const j = await pedir(`/ws/${u}/${encodeURIComponent(limpio(ciudad, 'la ciudad'))}/${encodeURIComponent(limpio(calle, 'la calle'))}/json/`, env)
  if (!Array.isArray(j)) throw new Error('ViaCEP respondió algo inesperado.')
  return j.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object').slice(0, 50).map(convertir)
}

/** Borra lo recordado (para pruebas). */
export function olvidarCeps() {
  memoria.clear()
}
