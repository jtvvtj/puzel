/**
 * La prueba de una regla es un dato de forma fija. Aquí se valida (al guardarla y otra vez antes de correrla), se le saca
 * la huella y se dice en palabras simples. Lo que no calza exacto se descarta: nunca se corrige ni se adivina.
 */
import { createHash } from 'node:crypto'
import { t as tr } from '../idioma'
import type { FormaPrueba } from './tipos'

const METODOS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
const SESIONES = ['sin', 'persona', 'admin'] as const
const esObjeto = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x) && [Object.prototype, null].includes(Object.getPrototypeOf(x))
const soloEstas = (x: object, claves: string[]) => Object.keys(x).every((k) => claves.includes(k))
/** Lo que se ve distinto de lo que es: controles, espacios de ancho cero y marcas que dan vuelta el texto. */
export const INVISIBLES = /[\p{Cc}\p{Cf}\p{Co}\p{Cn}\u2028\u2029]/u
const textoValido = (x: unknown): x is string => typeof x === 'string' && x.trim().length >= 2 && x.length <= 200 && x === x.trim() && !INVISIBLES.test(x)

/** Solo páginas y direcciones de la propia app: `/algo`, sin salirse por «//», «\», «..» ni sus formas codificadas. */
export function rutaValida(x: unknown): x is string {
  if (typeof x !== 'string' || !x.startsWith('/') || x.length > 300) return false
  let r = x
  for (let i = 0; ; i++) {
    // un espacio solo vale codificado (%20)
    if (/\/\/|\\|#/.test(r) || (i ? /[^\S ]/ : /\s/).test(r) || INVISIBLES.test(r) || r.normalize('NFKC') !== r.normalize('NFC')) return false
    if (/(^|[/?&=;])\.{1,2}($|[/?&;#])/.test(r)) return false
    let otra: string
    try {
      otra = decodeURIComponent(r)
    } catch {
      return false
    }
    if (otra === r) break
    // codificado sobre codificado varias veces: nadie escribe así una dirección de verdad
    if (i >= 3) return false
    r = otra
  }
  try {
    return new URL(x, 'http://app.invalid').origin === 'http://app.invalid'
  } catch {
    return false
  }
}

function cuerpoValido(x: unknown, hondo = 0): boolean {
  if (hondo > 5) return false
  if (x === null || typeof x === 'boolean') return true
  if (typeof x === 'number') return Number.isFinite(x)
  if (typeof x === 'string') return x.length <= 1000 && !INVISIBLES.test(x)
  if (Array.isArray(x)) return x.length <= 50 && x.every((y) => cuerpoValido(y, hondo + 1))
  return esObjeto(x) && Object.keys(x).length <= 50 && Object.entries(x).every(([k, y]) => k.length <= 80 && !INVISIBLES.test(k) && !/^(__proto__|constructor|prototype)$/.test(k) && cuerpoValido(y, hondo + 1))
}

/** Devuelve la prueba, copiada campo por campo, o null si no calza exacto. */
export function leerForma(x: unknown): FormaPrueba | null {
  if (!esObjeto(x)) return null
  if (x.forma === 'texto') {
    if (!soloEstas(x, ['forma', 'busca', 'debe']) || !textoValido(x.busca) || (x.debe !== 'aparecer' && x.debe !== 'no_aparecer')) return null
    return { forma: 'texto', busca: x.busca, debe: x.debe }
  }
  const sesion = SESIONES.find((s) => s === x.sesion)
  if (!sesion || !rutaValida(x.ruta)) return null
  if (x.forma === 'pantalla') {
    if (!soloEstas(x, ['forma', 'ruta', 'sesion', 'seVe', 'noSeVe'])) return null
    if ((x.seVe === undefined && x.noSeVe === undefined) || (x.seVe !== undefined && !textoValido(x.seVe)) || (x.noSeVe !== undefined && !textoValido(x.noSeVe))) return null
    return { forma: 'pantalla', ruta: x.ruta, sesion, ...(x.seVe !== undefined ? { seVe: x.seVe as string } : {}), ...(x.noSeVe !== undefined ? { noSeVe: x.noSeVe as string } : {}) }
  }
  if (x.forma !== 'pedido' || !soloEstas(x, ['forma', 'metodo', 'ruta', 'sesion', 'cuerpo', 'espera'])) return null
  const metodo = METODOS.find((m) => m === x.metodo)
  const e = x.espera
  if (!metodo || !esObjeto(e) || !soloEstas(e, ['estados', 'contiene', 'noContiene'])) return null
  const estados = e.estados
  // un error del servidor (5xx) nunca es la respuesta que se espera
  if (!Array.isArray(estados) || !estados.length || estados.length > 8 || new Set(estados).size !== estados.length || !estados.every((n) => Number.isInteger(n) && n >= 200 && n < 500)) return null
  if ((e.contiene !== undefined && !textoValido(e.contiene)) || (e.noContiene !== undefined && !textoValido(e.noContiene))) return null
  // «no trae X» en una respuesta de error no dice nada: solo vale con respuestas buenas
  if (e.noContiene !== undefined && !estados.every((n) => n < 300)) return null
  if (x.cuerpo !== undefined && (metodo === 'GET' || !esObjeto(x.cuerpo) || !cuerpoValido(x.cuerpo) || JSON.stringify(x.cuerpo).length > 4000)) return null
  return {
    forma: 'pedido', metodo, ruta: x.ruta, sesion,
    ...(x.cuerpo !== undefined ? { cuerpo: JSON.parse(JSON.stringify(x.cuerpo)) as Record<string, unknown> } : {}),
    espera: { estados: [...(estados as number[])], ...(e.contiene !== undefined ? { contiene: e.contiene as string } : {}), ...(e.noContiene !== undefined ? { noContiene: e.noContiene as string } : {}) },
  }
}

/** Con las claves ordenadas: el mismo dato da siempre la misma huella. */
const fijo = (x: unknown): unknown => (Array.isArray(x) ? x.map(fijo) : esObjeto(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, fijo(x[k])])) : x)
export const huellaPrueba = (que: FormaPrueba, texto: string): string => createHash('sha256').update(JSON.stringify([fijo(que), texto])).digest('hex').slice(0, 32)

/** La prueba en palabras simples. La arma Puzel desde el dato: lo que escriba la IA nunca llega aquí. */
export function enPalabras(q: FormaPrueba): string {
  const s = (k: string, v?: Record<string, string | number>) => tr(`mis-reglas.palabras.${k}`, v)
  if (q.forma === 'texto') return s(q.debe === 'aparecer' ? 'texto_aparece' : 'texto_no_aparece', { busca: q.busca })
  const quien = s(`sesion_${q.sesion}`)
  if (q.forma === 'pantalla') {
    return [s('pantalla', { quien, ruta: q.ruta }), q.seVe !== undefined && s('se_ve', { x: q.seVe }), q.noSeVe !== undefined && s('no_se_ve', { x: q.noSeVe })].filter(Boolean).join(' ')
  }
  const { estados, contiene, noContiene } = q.espera
  return [
    s('pedido', { quien, metodo: s(`metodo_${q.metodo}`), ruta: q.ruta }),
    q.cuerpo && s('cuerpo', { cuerpo: JSON.stringify(q.cuerpo) }),
    s('estados', { estados: estados.map((n) => s('estado', { n, que: s([200, 201, 204, 400, 401, 403, 404, 409, 422, 429].includes(n) ? `e${n}` : n < 300 ? 'e200' : n < 400 ? 'e300' : 'e400') })).join(s('o')) }),
    contiene !== undefined && s('contiene', { x: contiene }),
    noContiene !== undefined && s('no_contiene', { x: noContiene }),
  ].filter(Boolean).join(' ')
}
